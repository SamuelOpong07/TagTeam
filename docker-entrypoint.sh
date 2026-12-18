#!/bin/sh
set -e

# Respect cloud PORT environment variable (Railway / Render)
PORT="${PORT:-80}"
sed -i "s/Listen 80/Listen ${PORT}/g" /etc/apache2/ports.conf
sed -i "s/:80/:${PORT}/g" /etc/apache2/sites-available/000-default.conf

# Initialize MySQL schema & seed data if database is configured
if [ -n "${MYSQL_URL}" ] || [ -n "${DATABASE_URL}" ] || [ -n "${MYSQLHOST}" ] || [ -n "${DB_HOST}" ]; then
  echo "Running TagTeam database setup..."
  php /var/www/app/database/setup.php || echo "Warning: DB setup skipped or will retry on next restart."
fi

exec apache2-foreground
