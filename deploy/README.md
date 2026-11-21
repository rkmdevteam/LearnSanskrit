# Deploying to the AWS server (3.24.213.89)

The app runs at https://3.24.213.89.sslip.io/sanskrit next to the OMR portal.

- `~/learnsanskrit/` on the server holds this `docker-compose.yml` and `app/` (the Next.js standalone build).
- `~/learnsanskrit/data/` holds the SQLite database and uploaded images/audio. Back it up; never delete it on deploy.
- `~/learnsanskrit/.env` (not in git) sets `ADMIN_USERNAME`, `ADMIN_PASSWORD` and `AUTH_SECRET` (random, signs login cookies). Change the password there and recreate the container.
- Container `learnsanskrit-web` (`node:20-slim`) joins the OMR `omr_default` network; it has no public port.
- The OMR Caddy (`~/omr/Caddyfile`) routes `/sanskrit*` to it:

```
handle /sanskrit* {
	reverse_proxy learnsanskrit-web:3000
}
```

The server has under 1 GB of RAM, so build on another machine and copy the output:

```bash
nvm use   # Node 20 (.nvmrc): must match node:20-slim, better-sqlite3 is native
npm rebuild better-sqlite3
BASE_PATH=/sanskrit npm run build
rm -rf /tmp/deploy && mkdir -p /tmp/deploy/app
cp -r .next/standalone/. /tmp/deploy/app/
cp -r .next/static /tmp/deploy/app/.next/static
cp -r public /tmp/deploy/app/public
cp deploy/docker-compose.yml /tmp/deploy/
rsync -az --delete --exclude data --exclude .env -e "ssh -i <key.pem>" /tmp/deploy/ ubuntu@3.24.213.89:/home/ubuntu/learnsanskrit/
ssh -i <key.pem> ubuntu@3.24.213.89 'cd ~/learnsanskrit && sudo docker compose up -d --force-recreate'
```
