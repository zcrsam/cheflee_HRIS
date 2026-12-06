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

# Seed on a fresh database, or when a seeded table is still empty
# (seeders are idempotent, so this is safe to run on every boot)
NEEDS_SEED=$(php artisan tinker --execute='echo App\Models\Employee::count() + App\Models\Birthday::count();' 2>/dev/null | tr -dc '0-9' || true)
if [ -z "$NEEDS_SEED" ] || [ "$NEEDS_SEED" -lt 35 ]; then
    php artisan db:seed --force --no-interaction || true
fi

# Hosts like Render inject $PORT — make Apache listen on it
if [ -n "$PORT" ]; then
    sed -i "s/^Listen 80$/Listen $PORT/" /etc/apache2/ports.conf
    sed -i "s/<VirtualHost \*:80>/<VirtualHost *:$PORT>/" /etc/apache2/sites-enabled/000-default.conf
fi

exec "$@"
