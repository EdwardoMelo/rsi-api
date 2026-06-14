#!/usr/bin/env python3
"""Clone/pull repo on VPS, upload .env, npm install, build, PM2 restart."""
import os
import sys
from pathlib import Path

try:
    from dotenv import load_dotenv
    import paramiko
except ImportError:
    print("pip install paramiko python-dotenv")
    sys.exit(1)

ROOT = Path(__file__).resolve().parent.parent
load_dotenv(ROOT / ".env")

REPO_URL = os.getenv("VPS_GIT_REPO", "")
PROJECT_PATH = os.getenv("VPS_PROJECT_PATH", "/rsi-eng-backend")
PM2_NAME = os.getenv("VPS_PM2_PROCESS_NAME", "rsi-eng-api")
BRANCH = os.getenv("VPS_GIT_BRANCH", "main")

if not REPO_URL:
    print("Set VPS_GIT_REPO in .env before deploying.")
    sys.exit(1)

host = os.getenv("VPS_HOST")
user = os.getenv("VPS_USER")
pwd = os.getenv("VPS_PASSWORD")
port = int(os.getenv("VPS_PORT", "22"))

env_local = ROOT / ".env"
if not env_local.exists():
    print(f"Missing {env_local}")
    sys.exit(1)

remote_setup = f"""
set -e
if [ -d "{PROJECT_PATH}/.git" ]; then
  echo "Repo exists — pulling {BRANCH}..."
  cd "{PROJECT_PATH}"
  git fetch origin {BRANCH}
  git checkout {BRANCH}
  git pull origin {BRANCH}
else
  echo "Cloning into {PROJECT_PATH}..."
  git clone -b {BRANCH} {REPO_URL} "{PROJECT_PATH}"
  cd "{PROJECT_PATH}"
fi
npm install
npx prisma generate
npm run build
if pm2 describe "{PM2_NAME}" >/dev/null 2>&1; then
  pm2 restart "{PM2_NAME}"
else
  pm2 start ecosystem.config.js --only "{PM2_NAME}"
fi
pm2 save
echo "--- PM2 status ---"
pm2 list
echo "--- Health check ---"
sleep 2
curl -s http://127.0.0.1:5000/api/health || true
"""

client = paramiko.SSHClient()
client.set_missing_host_key_policy(paramiko.AutoAddPolicy())
client.connect(
    hostname=host,
    port=port,
    username=user,
    password=pwd,
    timeout=30,
    allow_agent=False,
    look_for_keys=False,
)

sftp = client.open_sftp()
_, stdout, stderr = client.exec_command(
    f'test -d "{PROJECT_PATH}/.git" || git clone -b {BRANCH} {REPO_URL} "{PROJECT_PATH}"',
    get_pty=True,
)
while True:
    line = stdout.readline()
    if not line:
        break
    sys.stdout.buffer.write(line.encode("utf-8", errors="replace"))
    sys.stdout.buffer.flush()
if stdout.channel.recv_exit_status() != 0:
    err = stderr.read().decode("utf-8", errors="replace")
    if err:
        print(err, file=sys.stderr)
    client.close()
    sys.exit(1)

with sftp.file(f"{PROJECT_PATH}/.env", "w") as remote:
    remote.write(env_local.read_text(encoding="utf-8"))
sftp.close()
print(f"Uploaded {PROJECT_PATH}/.env")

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
