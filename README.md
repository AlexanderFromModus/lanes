<p align="center">
<img src="docs/logo.svg" width="88" height="88" alt="Lanes logo">
</p>

<h1 align="center">Lanes</h1>

<p align="center">
A self-hosted kanban board for small teams.<br>
Boards, lists and cards that update live for everyone, with passkeys, a REST API and an MCP server for AI assistants.
</p>

<p align="center">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/board-dark.webp">
  <img alt="A Lanes board with four lists of cards" src="docs/screenshots/board-light.webp">
</picture>
</p>

If you have used Trello, Lanes will feel familiar: drag cards between lists,
add labels, due dates, checklists and comments, and invite your team. The
difference is that it runs on your own server and your data stays there.

## Features

- **Boards, lists and cards** with drag and drop, labels, assignees, due
  dates, checklists, comments and file attachments.
- **Realtime.** Changes show up for everyone on the board right away, over
  WebSockets.
- **Overview.** See every board at a glance, search all your cards, and see
  what is overdue or due soon.
- **Invitations.** Invite people to a board by email, whether or not they have
  an account yet.
- **Secure sign-in.** Passkeys, two-factor authentication, and optional closed
  registration.
- **REST API** with personal access tokens, for scripts and integrations.
- **MCP server**, so AI assistants can read and update your boards: list
  boards, search cards, create and move cards, comment, tick off checklist
  items and more.
- **Light and dark mode** that follows your system.

<table>
  <tr>
    <td><img alt="Card details with a checklist, labels and comments" src="docs/screenshots/card.webp"></td>
    <td><img alt="The boards overview with upcoming due dates" src="docs/screenshots/dashboard.webp"></td>
  </tr>
  <tr>
    <td><img alt="Creating an API token, with a ready-to-paste MCP config" src="docs/screenshots/api-tokens.webp"></td>
    <td><img alt="The sign-in screen" src="docs/screenshots/login.webp"></td>
  </tr>
</table>

## Self-hosting with Docker

You need a server with [Docker](https://docs.docker.com/engine/install/) and
Docker Compose. Lanes runs as three containers: the web app, the realtime
server and MySQL. The image is published for both x86 and ARM (for example a
Raspberry Pi 4 or 5).

**1. Get the code and create your settings file**

```sh
git clone https://github.com/AlexanderFromModus/lanes.git
cd lanes
cp .env.docker.example .env
```

**2. Generate the secrets**

```sh
sed -i \
  -e "s|^APP_KEY=.*|APP_KEY=base64:$(openssl rand -base64 32)|" \
  -e "s|^DB_PASSWORD=.*|DB_PASSWORD=$(openssl rand -hex 24)|" \
  -e "s|^REVERB_APP_KEY=.*|REVERB_APP_KEY=$(openssl rand -hex 16)|" \
  -e "s|^REVERB_APP_SECRET=.*|REVERB_APP_SECRET=$(openssl rand -hex 32)|" \
  .env
```

**3. Set your domain** in `.env`:

```dotenv
APP_URL=https://lanes.example.com
SERVER_NAME=lanes.example.com
```

With a domain as `SERVER_NAME`, Lanes gets a free HTTPS certificate
automatically. Point the domain's DNS at your server and make sure ports 80
and 443 are open. Also fill in the `MAIL_*` settings so invitations and
password resets can be sent.

**4. Start it**

```sh
docker compose up -d
```

This downloads the image and sets up the database automatically.

**5. Create your account**

Open your domain and sign up, or create an account from the command line:

```sh
docker compose exec app php artisan lanes:user you@example.com
```

This prints a one-time password. Once everyone has an account, set
`LANES_REGISTRATION=false` in `.env` and run `docker compose up -d` to close
sign-up. People you invite to a board can still join through their
invitation link.

### Behind your own reverse proxy

If something like Nginx, Traefik or Caddy already handles TLS on your server,
let it forward to Lanes over plain HTTP:

```dotenv
SERVER_NAME=:80
HTTP_PORT=8080          # the port your proxy forwards to
TRUSTED_PROXIES=*       # or your proxy's IP address
APP_URL=https://lanes.example.com
```

Your proxy must forward WebSocket connections too. Lanes uses them on the
`/app/` path for realtime updates.

### Updating

```sh
git pull
docker compose pull
docker compose up -d
```

Database changes are applied automatically when the app starts. To stay on a
release series instead of always running the newest version, set
`LANES_VERSION` in `.env` (for example `0.1`).

### Building the image yourself

To run your own changes, build the image from your checkout instead of
pulling it:

```sh
docker compose -f compose.yaml -f compose.build.yaml up -d --build
```

### Backups

Your data lives in two Docker volumes: the database and uploaded files.

```sh
# Database
docker compose exec mysql sh -c 'mysqldump -u lanes -p"$MYSQL_PASSWORD" lanes' > lanes.sql

# Attachments and avatars
docker compose run --rm --no-deps --user root -v "$PWD:/backup" app tar czf /backup/storage.tar.gz -C /app storage
```

## Development

You need PHP 8.3 or newer, Composer, Node.js 24 and MySQL 8.4 or newer.

```sh
composer setup   # installs dependencies, creates .env, migrates, builds assets
```

Then fill in the `DB_*` and `REVERB_*` settings in `.env` and run:

```sh
composer dev        # Vite, the realtime server and the queue worker
php artisan serve   # or use Laravel Herd / Valet
```

Browsers only allow passkeys on HTTPS or `localhost`. With Herd or Valet, run
`herd secure lanes` (or `valet secure lanes`), then use the secure address
everywhere, including for the realtime server, which picks up the same
certificate:

```dotenv
APP_URL=https://lanes.test
REVERB_HOST="lanes.test"
REVERB_SCHEME=https
```

Before opening a pull request, run the checks:

```sh
composer test       # PHP tests
composer ci:check   # linting, formatting, type checks and tests
```

Lanes is built with [Laravel](https://laravel.com),
[Inertia](https://inertiajs.com), [React](https://react.dev),
[Tailwind CSS](https://tailwindcss.com) and
[Laravel Reverb](https://reverb.laravel.com).

## Security

Please report security issues privately. See [SECURITY.md](SECURITY.md).

## License

Lanes is free software, licensed under the
[GNU Affero General Public License v3.0](LICENSE). You can use, change and
self-host it freely. If you run a modified version as a service for others,
you must make your changes available under the same license.
