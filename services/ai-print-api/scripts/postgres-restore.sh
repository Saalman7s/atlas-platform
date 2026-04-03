#!/usr/bin/env bash
set -euo pipefail

if [[ $# -lt 1 ]]; then
  echo "Usage: $0 <backup-file.sql.gz>"
  exit 1
fi

BACKUP_FILE="$1"
POSTGRES_HOST="${POSTGRES_HOST:-localhost}"
POSTGRES_PORT="${POSTGRES_PORT:-5432}"
POSTGRES_USER="${POSTGRES_USER:-atlas}"
POSTGRES_DB="${POSTGRES_DB:-aip_db}"
COMPOSE_FILE="${COMPOSE_FILE:-docker-compose.prod.yml}"
DB_SERVICE="${DB_SERVICE:-db}"

if [[ ! -f "${BACKUP_FILE}" ]]; then
  echo "Backup file not found: ${BACKUP_FILE}"
  exit 1
fi

echo "Restoring backup: ${BACKUP_FILE}"
if command -v psql >/dev/null 2>&1; then
  gunzip -c "${BACKUP_FILE}" | \
    PGPASSWORD="${POSTGRES_PASSWORD:-atlas}" \
    psql \
      --host="${POSTGRES_HOST}" \
      --port="${POSTGRES_PORT}" \
      --username="${POSTGRES_USER}" \
      --dbname="${POSTGRES_DB}"
else
  echo "psql not found on host, using docker compose service ${DB_SERVICE}..."
  gunzip -c "${BACKUP_FILE}" | \
    docker compose --env-file .env.production -f "${COMPOSE_FILE}" exec -T "${DB_SERVICE}" \
      sh -lc "PGPASSWORD='${POSTGRES_PASSWORD:-atlas}' psql --host=localhost --port=5432 --username='${POSTGRES_USER}' --dbname='${POSTGRES_DB}'"
fi

echo "Restore completed."
