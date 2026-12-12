#!/bin/bash
# Nightly Postgres backup for the production stack — dumps etebar_db,
# payroll_db, aip_db, mizban_db, and bonyad_roshd_db, compresses each, and uploads them to the
# MinIO `atlas-backups` bucket (same MinIO instance as app storage — durable
# and already backed by the prod host). Keeps only the newest $KEEP dumps per
# database in the bucket; local temp dumps are always removed after upload.
#
# Usage (run on the production host, where docker-compose.prod.yml lives):
#   ./scripts/backup/backup-postgres.sh
#
# Env (read from .env.production if sourced, or already exported):
#   POSTGRES_USER, POSTGRES_PASSWORD, MINIO_ROOT_USER, MINIO_ROOT_PASSWORD
#
# Sample crontab (install manually on the server — nightly at 03:30):
#   30 3 * * * cd /path/to/atlas-platform && \
#     ATLAS_DIR=/path/to/atlas-platform ./scripts/backup/backup-postgres.sh >> /var/log/atlas-backup.log 2>&1

set -e

PROJECT_DIR="${ATLAS_DIR:-$HOME/projects/atlas-platform}"
ENV_FILE="$PROJECT_DIR/.env.production"

if [ -f "$ENV_FILE" ]; then
  set -a
  # shellcheck disable=SC1090
  source "$ENV_FILE"
  set +a
fi

POSTGRES_CONTAINER="${POSTGRES_CONTAINER:-atlas-postgres-prod}"
MINIO_CONTAINER="${MINIO_CONTAINER:-atlas-minio-prod}"
COMPOSE_NETWORK="${COMPOSE_NETWORK:-atlas-prod-network}"
MC_IMAGE="${MC_IMAGE:-docker.arvancloud.ir/minio/mc}"
BUCKET="${BACKUP_BUCKET:-atlas-backups}"
KEEP="${BACKUP_KEEP:-14}"
# Note: This script targets cloud/self-hosted environments backing up to MinIO.
# The cooperative's server (LXC 201 `tavoni`, 192.168.100.70, on Proxmox node
# `pve1` — rebuilt 1405/07/05, no longer the standalone box this comment used
# to call "tavonigas") runs a separate backup script at
# /www/backup/scripts/backup-daily.sh, which is not in this repo and uses a
# different retention/bucket strategy. kalapix_db is not part of that host any
# more either — kalapix now runs on Saeed's personal VM `forge`
# (192.168.100.71), backed up separately via nightly vzdump + ZFS snapshots.
# See docs/kalapix/deployment/ONPREM.md.
DATABASES="etebar_db payroll_db aip_db kalapix_db mizban_db bonyad_roshd_db"

TMP_DIR=$(mktemp -d)
trap 'rm -rf "$TMP_DIR"' EXIT

TIMESTAMP=$(date +%Y%m%d_%H%M%S)

echo "🗄️  Atlas Postgres Backup — $TIMESTAMP"

echo "⏳ Dumping databases: $DATABASES"
for db in $DATABASES; do
  FILE="$TMP_DIR/${db}_${TIMESTAMP}.sql.gz"
  docker exec "$POSTGRES_CONTAINER" pg_dump -U "${POSTGRES_USER:-atlas}" -d "$db" | gzip > "$FILE"
  echo "  ✅ $db → $(basename "$FILE") ($(du -h "$FILE" | cut -f1))"
done

echo "☁️  Uploading dumps to MinIO bucket '$BUCKET'..."
docker run --rm --network "$COMPOSE_NETWORK" \
  -e MC_HOST_backup="http://${MINIO_ROOT_USER}:${MINIO_ROOT_PASSWORD}@${MINIO_CONTAINER}:9000" \
  -v "$TMP_DIR":/dumps:ro \
  "$MC_IMAGE" sh -c "
    mc mb --ignore-existing backup/$BUCKET &&
    for f in /dumps/*.sql.gz; do
      mc cp \"\$f\" backup/$BUCKET/\$(basename \"\$f\")
    done
  "
echo "✅ Upload complete"

echo "🗑️  Pruning old backups (keeping newest $KEEP per database)..."
for db in $DATABASES; do
  docker run --rm --network "$COMPOSE_NETWORK" \
    -e MC_HOST_backup="http://${MINIO_ROOT_USER}:${MINIO_ROOT_PASSWORD}@${MINIO_CONTAINER}:9000" \
    "$MC_IMAGE" sh -c "
      mc ls backup/$BUCKET/ 2>/dev/null | awk '{print \$NF}' | grep '^${db}_' | sort -r | tail -n +$((KEEP + 1)) | while read -r old; do
        echo \"  removing \$old\"
        mc rm \"backup/$BUCKET/\$old\"
      done
    "
done

echo ""
echo "✅ Backup complete: $TIMESTAMP"
