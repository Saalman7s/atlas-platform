#!/bin/sh
# Restores a mizban_db backup produced by mizban-backup.sh.
# Usage (from host, with the mizban stack running):
#   ./scripts/backup/mizban-restore.sh ./backups/mizban_db_20260701_030000.sql.gz
#
# ⚠️ Destructive: drops and recreates the target database before restoring.
set -e

FILE="$1"
if [ -z "$FILE" ]; then
  echo "Usage: $0 <path-to-backup.sql.gz>"
  exit 1
fi
if [ ! -f "$FILE" ]; then
  echo "❌ File not found: $FILE"
  exit 1
fi

PGUSER="${PGUSER:-atlas}"
PGDATABASE="${PGDATABASE:-mizban_db}"
CONTAINER="${MIZBAN_DB_CONTAINER:-mizban-postgres}"

echo "⚠️  This will DROP and recreate database '${PGDATABASE}' in container '${CONTAINER}'."
printf "Type 'yes' to continue: "
read -r CONFIRM
if [ "$CONFIRM" != "yes" ]; then
  echo "Aborted."
  exit 1
fi

echo "⏳ Dropping and recreating ${PGDATABASE}..."
docker exec -i "$CONTAINER" psql -U "$PGUSER" -d postgres -c "DROP DATABASE IF EXISTS \"${PGDATABASE}\";"
docker exec -i "$CONTAINER" psql -U "$PGUSER" -d postgres -c "CREATE DATABASE \"${PGDATABASE}\";"

echo "⏳ Restoring from ${FILE}..."
gunzip -c "$FILE" | docker exec -i "$CONTAINER" psql -U "$PGUSER" -d "$PGDATABASE"

echo "✅ Restore complete. Restart the mizban app container to reconnect:"
echo "   docker restart mizban-app"
