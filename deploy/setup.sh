#!/usr/bin/env bash
# Creates .env.production with random secrets. Usage: bash deploy/setup.sh example.com
. "$(dirname "$0")/common.sh"

DOMAIN=${1:?Usage: bash deploy/setup.sh example.com}
if [ -e "$ENV_FILE" ]; then
  echo "$ENV_FILE already exists. Its passwords belong to your databases, so it was not changed."
  exit 1
fi
random() { od -An -N32 -tx1 /dev/urandom | tr -d ' \n'; }

umask 077
cat > "$ENV_FILE" <<EOF
DOMAIN=$DOMAIN

# Created at random. The databases remember these passwords, so do not change them here later.
JWT_SECRET=$(random)
MONGO_PASSWORD=$(random)
MYSQL_PASSWORD=$(random)
PG_PASSWORD=$(random)

# Email for "forgot password" (see server/.env.example)
SMTP_HOST=
SMTP_PORT=465
SMTP_USER=
SMTP_PASS=
MAIL_FROM=

# Cloud storage for images; leave S3_BUCKET empty to keep them on this server
S3_BUCKET=
S3_REGION=auto
S3_ENDPOINT=
S3_ACCESS_KEY=
S3_SECRET_KEY=
S3_PUBLIC_URL=
EOF
echo "Created $ENV_FILE. Fill in the email settings, then run: bash deploy/deploy.sh"
