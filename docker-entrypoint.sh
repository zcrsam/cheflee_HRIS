#!/bin/sh
set -e
cd /var/www/html

# SQLite database file is gitignored, so make sure it exists.
# SQLite also needs write access to the directory (journal files).
touch database/database.sqlite
chown -R www-data:www-data database storage bootstrap/cache

# APP_KEY is required for encryption/sessions. Generate a throwaway one per
# boot if the host didn't provide one (fine for a demo; set APP_KEY env var
# for a stable key).
if [ -z "$APP_KEY" ]; then
    export APP_KEY="base64:$(head -c 32 /dev/urandom | base64)"
fi

php artisan migrate --force --no-interaction

# Seeders are idempotent (firstOrCreate), so safe to run on every boot —
# this also backfills new tables (e.g. supplies) on existing databases.
php artisan db:seed --force --no-interaction || true

# Hosts like Render inject $PORT — make Apache listen on it
if [ -n "$PORT" ]; then
    sed -i "s/^Listen 80$/Listen $PORT/" /etc/apache2/ports.conf
    sed -i "s/<VirtualHost \*:80>/<VirtualHost *:$PORT>/" /etc/apache2/sites-enabled/000-default.conf
fi

exec "$@"
