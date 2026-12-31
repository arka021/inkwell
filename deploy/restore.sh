#!/usr/bin/env bash
# Replaces the live data with a backup. Usage: bash deploy/restore.sh backups/<date>
. "$(dirname "$0")/common.sh"
DIR=${1:?Usage: bash deploy/restore.sh backups/<date>}
for f in mysql.sql.gz postgres.sql.gz mongo.archive.gz uploads.tar.gz; do
  gzip -t "$DIR/$f"
done
read -r -p "This replaces ALL current data with $DIR. Type yes to continue: " answer
[ "$answer" = yes ] || exit 1

gunzip -c "$DIR/mysql.sql.gz" | compose exec -T mysql sh -c 'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" exec mysql -uroot blog_app'
gunzip -c "$DIR/postgres.sql.gz" | compose exec -T postgres psql -q -U postgres -v ON_ERROR_STOP=1 --single-transaction messenger > /dev/null
compose exec -T mongo sh -c 'exec mongorestore --quiet -u "$MONGO_INITDB_ROOT_USERNAME" -p "$MONGO_INITDB_ROOT_PASSWORD" --authenticationDatabase admin --drop --archive --gzip' < "$DIR/mongo.archive.gz"
compose exec -T server tar -xz < "$DIR/uploads.tar.gz"
compose restart server
echo "Restored $DIR"
