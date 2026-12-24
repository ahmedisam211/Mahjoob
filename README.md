# Mahjoob Sharif archive
web/ = Next.js (Vercel). api/ = Node 24 + SQLite, no dependencies (Hack Club Nest).

## Local
    cd api && ADMIN_TOKEN=$(openssl rand -hex 24) && echo $ADMIN_TOKEN && ADMIN_TOKEN=$ADMIN_TOKEN npm start
    cd web && npm install && npm run dev

## Nest
Install Node 24 and Caddy in your container, clone the repo to /opt/archive, then create /etc/archive.env:

    ADMIN_TOKEN=long-random-string
    WEB_ORIGIN=https://your-site.vercel.app
    PORT=3001

/etc/systemd/system/archive.service:

    [Service]
    WorkingDirectory=/opt/archive/api
    EnvironmentFile=/etc/archive.env
    ExecStart=/usr/bin/env node server.js
    Restart=always
    [Install]
    WantedBy=multi-user.target

`systemctl enable --now archive`. Add to /etc/caddy/Caddyfile:

    http://api-yourname.hackclub.app {
      reverse_proxy localhost:3001
    }

Register the domain with `nest caddy add` (see `nest caddy --help`; check whether Caddy should serve http or https), then `systemctl reload caddy`.
Back up api/archive.db regularly.

## Vercel
Import the GitHub repo, set Root Directory to `web`, set NEXT_PUBLIC_API_URL to your https API address.
