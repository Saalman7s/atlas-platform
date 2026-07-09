#!/bin/sh
# Runs inside the `mizban-backup` service container — used both by the
# `mizban` profile in docker-compose.prod.yml and by the standalone on-prem
# deploy-kit (docs/mizban/deployment/deploy-kit/docker-compose.mizban.yml).
# Dumps mizban_db to a timestamped file on the host-mounted ./backups volume
# and prunes old dumps beyond MIZBAN_BACKUP_KEEP.
set -e

PGHOST="${PGHOST:-db}"
PGUSER="${PGUSER:-atlas}"
PGDATABASE="${PGDATABASE:-mizban_db}"
BACKUP_DIR="${BACKUP_DIR:-/backups}"
KEEP="${MIZBAN_BACKUP_KEEP:-14}"

TIMESTAMP=$(date +%Y%m%d_%H%M%S)
FILE="$BACKUP_DIR/mizban_db_${TIMESTAMP}.sql.gz"

mkdir -p "$BACKUP_DIR"

echo "⏳ [$(date)] Backing up ${PGDATABASE} → ${FILE}"
pg_dump -h "$PGHOST" -U "$PGUSER" -d "$PGDATABASE" | gzip > "$FILE"
echo "✅ Backup complete: $FILE"

# Keep only the newest $KEEP dumps
COUNT=$(ls -1 "$BACKUP_DIR"/mizban_db_*.sql.gz 2>/dev/null | wc -l)
if [ "$COUNT" -gt "$KEEP" ]; then
  ls -1t "$BACKUP_DIR"/mizban_db_*.sql.gz | tail -n +$((KEEP + 1)) | while read -r OLD; do
    echo "🗑️  Removing old backup: $OLD"
    rm -f "$OLD"
  done
fi
