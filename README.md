# MyGrandLabour website

The MyGrandLabour website at https://mygrandlabour.com, served from the backend's AWS EC2 server and
talking to the FastAPI backend ([sajinaa-pk/mgl_backend](https://github.com/sajinaa-pk/mgl_backend)).

| Path | What |
| --- | --- |
| [`mgl_web/`](mgl_web/) | The web app: worker and employer pages and sign-in (plus admin and preview pages), React + TypeScript + Vite. See its README. |
| [`mgl_web/public/home.html`](mgl_web/public/home.html) | The public home page, served at `/`. Its script is in `home.js` (no inline scripts: the site's Content-Security-Policy blocks them). |
| [`deploy/nginx/`](deploy/nginx/) | The server's nginx site and security headers. |

## One number, one role

A phone number belongs to either a worker or an employer. Each sees only their own pages: workers get
Jobs / My applications / Profile, employers get My jobs / Post a job / Company profile. Signing in
on the other side's page shows "This number is registered as a…". The backend enforces the same
rule (sajinaa-pk/mgl_backend#25).

## Deploying

Everything runs on one host: nginx serves the home page at `/`, the React app for every other page,
and proxies `/api`, `/files` and `/health` to the API on `127.0.0.1:8000`. `www.` and `app.`
redirect to `mygrandlabour.com`.

The server is the backend's EC2 instance (`ubuntu@3.24.49.241`). To log in, see "Getting a shell
on the server" in the backend README (sajinaa-pk/mgl_backend): you need the `mgn-key` key pair or
EC2 Instance Connect, which lets you `ssh`/`scp` with your own key for about 60 seconds at a time.

```bash
cd mgl_web
npm ci && npm run build            # uses .env.production
tar czf /tmp/site.tgz -C dist .
scp /tmp/site.tgz ubuntu@3.24.49.241:/tmp/site.tgz
# then on the server:
R=/var/www/releases/$(date +%Y%m%d-%H%M%S)-site
sudo mkdir "$R" && sudo tar xzf /tmp/site.tgz -C "$R" && rm /tmp/site.tgz
sudo ln -sfn "$R" /var/www/mgl-site   # switch over; the previous release stays for rollback
```

To roll back, point `/var/www/mgl-site` at an earlier folder in `/var/www/releases`.

If the release calls API endpoints that are new, deploy the backend first and check that they
answer 401 rather than 404 before switching the site over.

The server's disk is small and every release stays in `/var/www/releases`. Delete old ones from
time to time, keeping the last few for rollback.

Merging a pull request doesn't deploy anything: the steps above are the deploy. The Vercel check
on pull requests is left over from the old setup (see History) and fails on every PR; ignore it.

The nginx config in `deploy/nginx/` is the whole of what runs on the server, HTTPS included:
`mygrandlabour.conf` and `mgl-app.conf` go to `/etc/nginx/sites-available/mygrandlabour` and
`/etc/nginx/sites-available/mgl-app`; `mgl-web-headers.conf` and `mgl-job-pages.conf` go to
`/etc/nginx/snippets/`. Back up the live files, copy the new ones over, then run
`sudo nginx -t && sudo systemctl reload nginx` (if the test fails, put the backups back).

`/jobs`, `/jobs/<id>` and `/sitemap.xml` come from the backend (mgl_backend `app/seo_pages.py` and
`app/routers/seo.py`), which reads this site's `index.html` through a read-only mount of `/var/www`
(`WEB_ROOT=/var/www` in the backend's `.env`). Deploy the backend and the website before an nginx
change that sends pages there.

## History

This repo used to hold a proof of concept served by Vercel at `mygrandlabour.com/app`, which read
and wrote a Supabase database directly from the browser. It was replaced by `mgl_web` (originally
sajinaa-pk/my-grand-web), built for the FastAPI backend. Supabase and Vercel are no longer used. The
proof of concept is still in the git history.
