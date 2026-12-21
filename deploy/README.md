# Deploying

Two scripts, run from your own machine. Each one stops at the first failure and prints how to roll back.

| Command | What it does |
|---|---|
| `deploy/deploy-backend.sh` | Deploys the backend's `origin/main` on the server: database dump, build, a migration dry run when migrations changed, restart, smoke tests. |
| `deploy/deploy-site.sh` | Builds this repo's `mgl_web` from `main` (npm ci, tests, build), publishes it as a new release, smoke-tests it, and switches back automatically if that fails. |

Add `--check` to either one to see what would happen without changing anything. `deploy-backend.sh --no-backup` skips the dump, except when migrations changed. `deploy-site.sh --skip-tests` skips vitest.

Deploy the backend first when a website change depends on it.

## Setup

1. `cp deploy/deploy.env.example deploy/deploy.env` and fill in the server details (ask the project owner). The file is gitignored, so they stay out of this public repo.
2. An AWS login that may call `ec2-instance-connect:SendSSHPublicKey` and `ec2-instance-connect:OpenTunnel` for the server, the AWS CLI v2, and an SSH key at `~/.ssh/id_ed25519` (or set `MGL_SSH_KEY`).
3. For the website: nvm with Node 22.23.4.

## On the server

- Backend: `~/be/mgl_backend`, Docker Compose. The 3 newest rollback images are kept as `mgl-backend:rollback-<commit>`. Dumps go to `~/backups`; the script keeps the 10 newest it made (`mgl-<UTC time>-pre-<commit>.dump`) and never touches other files there.
- Website: releases in `/var/www/releases/<UTC time>-site`, and `/var/www/mgl-site` points to the live one. The 3 newest are kept, plus the live and previous ones. The backend reads the live release for the job pages, so it is never deleted.
- nginx configs: `deploy/nginx/` mirrors the live ones. The scripts don't change nginx.

## How the scripts reach the server

SSH (port 22) isn't open to the internet. The scripts go through an EC2 Instance Connect Endpoint in the server's network: AWS checks your login, then passes the connection on. It works from any internet connection, and one connection can last up to an hour.

If the endpoint ever breaks, let in only your own address, deploy, then close it again:

```bash
me=$(curl -s https://checkip.amazonaws.com)/32
aws ec2 authorize-security-group-ingress --group-id <server's group> --protocol tcp --port 22 --cidr "$me"
MGL_SSH_DIRECT=1 deploy/deploy-backend.sh
aws ec2 revoke-security-group-ingress --group-id <server's group> --protocol tcp --port 22 --cidr "$me"
```

After changing something on the server by hand:

- Don't leave copies of `.env` behind. They hold live secrets.
- Keep test files and exports out of the backend checkout.
- Name a dump made by hand differently from the ones above if it must be kept.
