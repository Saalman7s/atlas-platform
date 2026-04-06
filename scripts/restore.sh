#!/bin/bash
set -e

BACKUP_PATH="${1}"

if [ -z "$BACKUP_PATH" ]; then
  echo "Usage: $0 <backup_path>"
  echo "Example: $0 ./backups/20260401_120000"
  exit 1
fi

if [ ! -d "$BACKUP_PATH" ]; then
  echo "❌ Backup directory not found: $BACKUP_PATH"
  exit 1
fi

echo "⚠️  WARNING: This will overwrite current data!"
echo "📁 Restoring from: $BACKUP_PATH"
read -p "Are you sure? (yes/no): " CONFIRM
if [ "$CONFIRM" != "yes" ]; then
  echo "Aborted."
  exit 0
fi

# ── PostgreSQL databases ──────────────────────────────────
echo "⏳ Restoring PostgreSQL databases..."
docker exec -i atlas-postgres psql -U atlas -d etebar_db < "$BACKUP_PATH/etebar_db.sql"
docker exec -i atlas-postgres psql -U atlas -d payroll_db < "$BACKUP_PATH/payroll_db.sql"
docker exec -i atlas-postgres psql -U atlas -d aip_db < "$BACKUP_PATH/aip_db.sql"
echo "✅ PostgreSQL restore complete"

# ── MariaDB (WordPress) ───────────────────────────────────
if [ -f "$BACKUP_PATH/wordpress.sql" ]; then
  echo "⏳ Restoring WordPress database..."
  docker exec -i atlas-wordpress-db mariadb -u root -p"${WORDPRESS_DB_ROOT_PASSWORD}" wordpress < "$BACKUP_PATH/wordpress.sql"
  echo "✅ WordPress DB restore complete"
fi

# ── MinIO data ────────────────────────────────────────────
if [ -f "$BACKUP_PATH/minio_data.tar.gz" ]; then
  echo "⏳ Restoring MinIO data..."
  docker run --rm --volumes-from atlas-minio -v "$BACKUP_PATH":/backup alpine sh -c "cd /data && tar xzf /backup/minio_data.tar.gz"
  echo "✅ MinIO restore complete"
fi

# ── Redis ─────────────────────────────────────────────────
if [ -f "$BACKUP_PATH/redis_dump.rdb" ]; then
  echo "⏳ Restoring Redis..."
  docker stop atlas-redis
  docker cp "$BACKUP_PATH/redis_dump.rdb" atlas-redis:/data/dump.rdb
  docker start atlas-redis
  echo "✅ Redis restore complete"
fi

echo ""
echo "✅ Restore complete from: $BACKUP_PATH"
