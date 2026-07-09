#!/bin/bash
# Setup daily backup cron job
# Run this once on the server after deployment

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
BACKUP_SCRIPT="$PROJECT_ROOT/scripts/backup/backup-postgres.sh"
LOG_FILE="/var/log/atlas-backup.log"

# Add cron job: daily at 2:00 AM
CRON_JOB="0 2 * * * cd $PROJECT_ROOT && bash $BACKUP_SCRIPT >> $LOG_FILE 2>&1"

# Check if already exists
if crontab -l 2>/dev/null | grep -q "backup-postgres.sh"; then
  echo "✅ Cron job already exists"
else
  (crontab -l 2>/dev/null; echo "$CRON_JOB") | crontab -
  echo "✅ Cron job added: daily at 2:00 AM"
fi

# Keep only last 7 backups
CLEANUP_JOB="0 3 * * * find $PROJECT_ROOT/backups -maxdepth 1 -type d -mtime +7 -exec rm -rf {} +"
if ! crontab -l 2>/dev/null | grep -q "backups.*mtime"; then
  (crontab -l 2>/dev/null; echo "$CLEANUP_JOB") | crontab -
  echo "✅ Cleanup cron added: remove backups older than 7 days"
fi

echo "Current crontab:"
crontab -l
