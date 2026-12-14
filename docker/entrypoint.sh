#!/bin/sh
set -e

cd /app

# The storage volume starts empty on a fresh install.
mkdir -p \
    storage/app/private \
    storage/app/public \
    storage/framework/cache/data \
    storage/framework/sessions \
    storage/framework/views \
    storage/logs

# Cache config, routes, views and events for this container's environment.
php artisan optimize --quiet

# Only the web container migrates; the Reverb container just starts.
if [ "$1" = "frankenphp" ]; then
    php artisan migrate --force
fi

exec "$@"
