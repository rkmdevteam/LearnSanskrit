# Deploying to the AWS server (3.24.213.89)

The app runs at https://3.24.213.89.sslip.io/sanskrit next to the OMR portal.

- `~/learnsanskrit/` on the server holds this `docker-compose.yml` and `app/` (the Next.js standalone build).
- Container `learnsanskrit-web` (`node:20-slim`) joins the OMR `omr_default` network; it has no public port.
- The OMR Caddy (`~/omr/Caddyfile`) routes `/sanskrit*` to it:

```
handle /sanskrit* {
	reverse_proxy learnsanskrit-web:3000
}
```

The server has under 1 GB of RAM, so build on another machine and copy the output:

```bash
BASE_PATH=/sanskrit npm run build
rm -rf /tmp/deploy && mkdir -p /tmp/deploy/app
cp -r .next/standalone/. /tmp/deploy/app/
cp -r .next/static /tmp/deploy/app/.next/static
cp -r public /tmp/deploy/app/public
cp deploy/docker-compose.yml /tmp/deploy/
rsync -az --delete -e "ssh -i <key.pem>" /tmp/deploy/ ubuntu@3.24.213.89:/home/ubuntu/learnsanskrit/
ssh -i <key.pem> ubuntu@3.24.213.89 'cd ~/learnsanskrit && sudo docker compose up -d --force-recreate'
```
