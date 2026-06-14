#!/usr/bin/env python3
"""Upload backend source to VPS, install deps, build, and start PM2."""
import os
import sys
import tarfile
import tempfile
from pathlib import Path

try:
    from dotenv import load_dotenv
    import paramiko
except ImportError:
    print("pip install paramiko python-dotenv")
    sys.exit(1)

ROOT = Path(__file__).resolve().parent.parent
load_dotenv(ROOT / ".env")

PROJECT_PATH = os.getenv("VPS_PROJECT_PATH", "/rsi-eng-backend")
PM2_NAME = os.getenv("VPS_PM2_PROCESS_NAME", "rsi-eng-api")
host = os.getenv("VPS_HOST")
user = os.getenv("VPS_USER")
pwd = os.getenv("VPS_PASSWORD")
port = int(os.getenv("VPS_PORT", "22"))

SKIP_DIRS = {"node_modules", "dist", ".git", "__pycache__"}
SKIP_FILES = {".DS_Store"}


def should_skip(path: Path) -> bool:
    parts = set(path.parts)
    if parts & SKIP_DIRS:
        return True
    return path.name in SKIP_FILES


def build_archive() -> Path:
    tmp = tempfile.NamedTemporaryFile(suffix=".tar.gz", delete=False)
    tmp.close()
    archive_path = Path(tmp.name)

    with tarfile.open(archive_path, "w:gz") as tar:
        for item in ROOT.rglob("*"):
            if item.is_file() and not should_skip(item.relative_to(ROOT)):
                tar.add(item, arcname=str(item.relative_to(ROOT)))

    return archive_path


remote_setup = f"""
set -e
mkdir -p "{PROJECT_PATH}"
cd "{PROJECT_PATH}"
tar -xzf /tmp/rsi-eng-backend.tar.gz
npm install
npx prisma generate
npm run build
if pm2 describe "{PM2_NAME}" >/dev/null 2>&1; then
  pm2 restart "{PM2_NAME}"
else
  pm2 start ecosystem.config.js --only "{PM2_NAME}"
fi
pm2 save
sleep 2
curl -s http://127.0.0.1:5000/api/health || true
"""

archive = build_archive()
print(f"Created archive ({archive.stat().st_size // 1024} KB)")

client = paramiko.SSHClient()
client.set_missing_host_key_policy(paramiko.AutoAddPolicy())
client.connect(
    hostname=host,
    port=port,
    username=user,
    password=pwd,
    timeout=60,
    allow_agent=False,
    look_for_keys=False,
)

sftp = client.open_sftp()
sftp.put(str(archive), "/tmp/rsi-eng-backend.tar.gz")
sftp.close()
archive.unlink()
print("Uploaded archive to VPS")

_, stdout, stderr = client.exec_command(remote_setup, get_pty=True)
while True:
    line = stdout.readline()
    if not line:
        break
    sys.stdout.buffer.write(line.encode("utf-8", errors="replace"))
    sys.stdout.buffer.flush()

exit_code = stdout.channel.recv_exit_status()
err = stderr.read().decode("utf-8", errors="replace")
if err:
    print(err, file=sys.stderr)

client.close()
sys.exit(exit_code)
