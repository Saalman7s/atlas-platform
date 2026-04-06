#!/bin/bash
set -e

BACKUP_DIR="${BACKUP_DIR:-./backups}"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
BACKUP_PATH="$BACKUP_DIR/$TIMESTAMP"

mkdir -p "$BACKUP_PATH"

echo "🗄️  Atlas Platform Backup — $TIMESTAMP"
echo "📁 Backup directory: $BACKUP_PATH"

# ── PostgreSQL databases ──────────────────────────────────
echo "⏳ Backing up PostgreSQL databases..."
docker exec atlas-postgres pg_dump -U atlas -d etebar_db > "$BACKUP_PATH/etebar_db.sql"
docker exec atlas-postgres pg_dump -U atlas -d payroll_db > "$BACKUP_PATH/payroll_db.sql"
docker exec atlas-postgres pg_dump -U atlas -d aip_db > "$BACKUP_PATH/aip_db.sql"
echo "✅ PostgreSQL backups complete"

# ── MariaDB (WordPress) ───────────────────────────────────
echo "⏳ Backing up WordPress database..."
docker exec atlas-wordpress-db mariadb-dump -u root -p"${WORDPRESS_DB_ROOT_PASSWORD}" wordpress > "$BACKUP_PATH/wordpress.sql"
echo "✅ WordPress DB backup complete"

# ── MinIO data ────────────────────────────────────────────
echo "⏳ Backing up MinIO data..."
docker run --rm --volumes-from atlas-minio -v "$BACKUP_PATH":/backup alpine tar czf /backup/minio_data.tar.gz -C /data .
echo "✅ MinIO backup complete"

# ── WordPress files ───────────────────────────────────────
echo "⏳ Backing up WordPress files..."
docker run --rm --volumes-from atlas-wordpress -v "$BACKUP_PATH":/backup alpine tar czf /backup/wordpress_files.tar.gz -C /var/www/html .
echo "✅ WordPress files backup complete"

# ── Redis snapshot ────────────────────────────────────────
echo "⏳ Backing up Redis..."
docker exec atlas-redis redis-cli --no-auth-warning -a "${REDIS_PASSWORD}" SAVE
docker cp atlas-redis:/data/dump.rdb "$BACKUP_PATH/redis_dump.rdb"
echo "✅ Redis backup complete"

# ── Metadata ──────────────────────────────────────────────
cat > "$BACKUP_PATH/backup_info.txt" << EOMETA
Backup Date: $(date)
Hostname: $(hostname)
Databases: etebar_db, payroll_db, aip_db, wordpress
EOMETA

echo ""
echo "✅ Backup complete: $BACKUP_PATH"
echo "📦 Files:"
ls -lh "$BACKUP_PATH"
