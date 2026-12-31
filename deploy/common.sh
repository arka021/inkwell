# Shared by the other scripts
set -euo pipefail
cd "$(dirname "$0")/.."
ENV_FILE=.env.production
compose() { docker compose --env-file "$ENV_FILE" -f docker-compose.prod.yml "$@"; }
