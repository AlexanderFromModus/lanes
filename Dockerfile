# syntax=docker/dockerfile:1

# ---------------------------------------------------------------------------
# Base: FrankenPHP (Caddy + PHP) with the extensions Lanes needs.
# ---------------------------------------------------------------------------
FROM dunglas/frankenphp:1-php8.4 AS base

RUN install-php-extensions pdo_mysql pcntl intl zip bcmath gd exif opcache

WORKDIR /app

# ---------------------------------------------------------------------------
# Build: PHP dependencies, then the frontend. The Vite build runs
# `php artisan wayfinder:generate`, so this stage needs both PHP and Node.
# ---------------------------------------------------------------------------
FROM base AS build

COPY --from=composer:2 /usr/bin/composer /usr/bin/composer
COPY --from=node:24-bookworm-slim /usr/local/bin/node /usr/local/bin/node
COPY --from=node:24-bookworm-slim /usr/local/lib/node_modules /usr/local/lib/node_modules
RUN ln -s ../lib/node_modules/npm/bin/npm-cli.js /usr/local/bin/npm

COPY composer.json composer.lock ./
RUN composer install --no-dev --no-scripts --no-autoloader --prefer-dist --no-interaction --no-progress

COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

COPY . .
RUN composer dump-autoload --no-dev --optimize --classmap-authoritative \
    && npm run build \
    && rm -rf node_modules

# ---------------------------------------------------------------------------
# Runtime
# ---------------------------------------------------------------------------
FROM base

ENV APP_ENV=production \
    APP_DEBUG=false \
    LOG_CHANNEL=stderr \
    SERVER_NAME=:80

# Let the unprivileged user bind ports 80/443 and write Caddy's certificates.
RUN apt-get update \
    && apt-get install -y --no-install-recommends libcap2-bin \
    && rm -rf /var/lib/apt/lists/* \
    && setcap CAP_NET_BIND_SERVICE=+eip /usr/local/bin/frankenphp \
    && chown -R www-data:www-data /config/caddy /data/caddy

COPY docker/php.ini "$PHP_INI_DIR/conf.d/zz-lanes.ini"
COPY docker/Caddyfile /etc/frankenphp/Caddyfile
COPY --chmod=755 docker/entrypoint.sh /usr/local/bin/lanes-entrypoint

COPY --from=build --chown=www-data:www-data /app /app
RUN ln -sfn ../storage/app/public public/storage

USER www-data

EXPOSE 80 443 443/udp

ENTRYPOINT ["lanes-entrypoint"]
CMD ["frankenphp", "run", "--config", "/etc/frankenphp/Caddyfile"]
