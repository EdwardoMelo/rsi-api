# RSI Engenharia — Backend (NestJS)

API skeleton for the RSI website. Runs on **port 5000**, proxied by nginx at `https://apirsi.eduardomelodev.com`.

## Local development

```bash
cd backend
npm install
npm run start:dev
```

Health check: `http://localhost:5000/api/health`

## Environment

Copy `.env.example` to `.env` and fill in secrets. The `.env` file is gitignored.

| Variable | Description |
|----------|-------------|
| `PORT` | App port (default `5000`) |
| `API_KEY` | API key for protected routes |
| `SMTP_*` | Mail sender (Hostinger) |
| `VPS_*` | Deploy target on VPS |

## VPS — nginx reverse proxy

1. Ensure DNS `apirsi.eduardomelodev.com` → VPS IP (`31.97.255.147`)
2. Install Python deps: `pip install paramiko python-dotenv`
3. Enable nginx site (does **not** overwrite other sites):

```bash
python scripts/vps_setup_nginx.py
```

4. Issue SSL certificate:

```bash
python scripts/vps_certbot.py
```

5. Deploy app to VPS (without GitHub — uploads source via tar):

```bash
python scripts/vps_bootstrap.py
```

6. Verify:

```bash
python scripts/vps_run.py "curl -skI https://apirsi.eduardomelodev.com/api/health | head -8"
```

## Production (PM2)

After pushing to GitHub and cloning on VPS at `/rsi-eng-backend`:

```bash
npm install
npm run build
pm2 start ecosystem.config.js
pm2 save
```
