#!/usr/bin/env bash
# Saves all three databases and the uploaded images in backups/<date>, and deletes backups older than 14 days
. "$(dirname "$0")/common.sh"
umask 077

NAME=$(date +%Y-%m-%d_%H-%M-%S)
TMP="backups/.partial-$NAME"
mkdir -p "$TMP"
trap 'rm -rf "$TMP"' EXIT

compose exec -T mysql sh -c 'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" exec mysqldump -uroot --single-transaction blog_app' | gzip > "$TMP/mysql.sql.gz"
compose exec -T postgres pg_dump -U postgres --clean --if-exists messenger | gzip > "$TMP/postgres.sql.gz"
compose exec -T mongo sh -c 'exec mongodump --quiet -u "$MONGO_INITDB_ROOT_USERNAME" -p "$MONGO_INITDB_ROOT_PASSWORD" --authenticationDatabase admin --db blog_app --archive --gzip' > "$TMP/mongo.archive.gz"
compose exec -T server tar -cz uploads > "$TMP/uploads.tar.gz"

mv "$TMP" "backups/$NAME" # only complete backups get the final name
find backups -mindepth 1 -maxdepth 1 -type d -name '20*' -mtime +14 -exec rm -rf {} +
echo "Backup saved in backups/$NAME"
