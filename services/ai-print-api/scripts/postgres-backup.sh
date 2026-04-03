#!/usr/bin/env bash
set -euo pipefail

BACKUP_DIR="${BACKUP_DIR:-./backups/postgres}"
POSTGRES_HOST="${POSTGRES_HOST:-localhost}"
POSTGRES_PORT="${POSTGRES_PORT:-5432}"
POSTGRES_USER="${POSTGRES_USER:-atlas}"
POSTGRES_DB="${POSTGRES_DB:-aip_db}"
COMPOSE_FILE="${COMPOSE_FILE:-docker-compose.prod.yml}"
DB_SERVICE="${DB_SERVICE:-db}"

mkdir -p "${BACKUP_DIR}"
TIMESTAMP="$(date +%Y%m%d_%H%M%S)"
OUTPUT_FILE="${BACKUP_DIR}/${POSTGRES_DB}_${TIMESTAMP}.sql.gz"

echo "Creating backup: ${OUTPUT_FILE}"
if command -v pg_dump >/dev/null 2>&1; then
  PGPASSWORD="${POSTGRES_PASSWORD:-atlas}" \
    pg_dump \
    --host="${POSTGRES_HOST}" \
    --port="${POSTGRES_PORT}" \
    --username="${POSTGRES_USER}" \
    --dbname="${POSTGRES_DB}" \
    --clean \
    --if-exists \
    | gzip > "${OUTPUT_FILE}"
else
  echo "pg_dump not found on host, using docker compose service ${DB_SERVICE}..."
  docker compose --env-file .env.production -f "${COMPOSE_FILE}" exec -T "${DB_SERVICE}" \
    sh -lc "PGPASSWORD='${POSTGRES_PASSWORD:-atlas}' pg_dump --host=localhost --port=5432 --username='${POSTGRES_USER}' --dbname='${POSTGRES_DB}' --clean --if-exists" \
    | gzip > "${OUTPUT_FILE}"
fi

echo "Backup completed."
