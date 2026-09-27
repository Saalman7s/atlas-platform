#!/bin/bash
# Generic nightly logical (pg_dump -Fc) backup for a single Postgres container.
#
# Written for کارت ۲۰ (docs/kalapix/tasks/closeout/PACK.md) — the co-op host
# (LXC 201, `atlas-postgres-prod`: etebar_db + bazaar_db) and the personal VM
# `forge` (`kalapix-postgres`: kalapix_db) each had no logical dump at all,
# only a crash-consistent nightly `vzdump` of the whole disk. This script
# produces a real `pg_dump -Fc` on local disk; the existing host-level
# `vzdump` then carries it off-host on its own schedule, so it must run
# *before* that job — see the crontab line installed alongside this script on
# each host for the exact timing relative to that host's vzdump job
# (`pvenode` / `/etc/pve/jobs.cfg` on `tavonigas-pve-remote`).
#
# Deliberately NOT `set -e` — playbook PITFALLS.md ت۱۴ (a backup script that
# used it) is why this file exists at all:
#   - one database's failed dump must not skip the others' dumps
#   - one database's failed dump must not skip retention cleanup
#   - a failure must be visible (non-zero exit, logged) rather than silent
# Each dump is written to a `.tmp` file and only `mv`'d to its final name on
# a verified-non-empty success, so a failed pg_dump can never sit on disk
# looking like a valid backup until retention quietly ages it out (ت۱۴'s
# "residual risk" note).
#
# Required env (no defaults — fail loudly if unset, this is an ops script
# meant to be invoked with explicit config per host, not guessed):
#   CONTAINER   docker container name running postgres (e.g. atlas-postgres-prod)
#   PGUSER      postgres role to dump as (e.g. atlas, kalapix)
#   DATABASES   space-separated list of database names to dump
#   DUMP_DIR    local directory to write dumps into (must be on a filesystem
#               with real headroom — check `df -h`, not just "some path",
#               before pointing this at a nearly-full root partition)
#
# Optional env:
#   KEEP_DAYS    retention in days (default 14)
#   MIN_FREE_MB  abort (no dump attempted) if DUMP_DIR's filesystem has less
#                than this many MB free, so a disk that has drifted toward
#                full fails loudly instead of being pushed over the edge
#                (default 2048)
#
# Usage (cron, one line per host, env vars inline):
#   CONTAINER=atlas-postgres-prod PGUSER=atlas DATABASES="etebar_db bazaar_db" \
#     DUMP_DIR=/opt/atlas-stack/backup/dumps KEEP_DAYS=14 \
#     /path/to/backup-postgres-logical.sh >> /opt/atlas-stack/backup/backup.log 2>&1

: "${KEEP_DAYS:=14}"
: "${MIN_FREE_MB:=2048}"

if [ -z "$CONTAINER" ] || [ -z "$PGUSER" ] || [ -z "$DATABASES" ] || [ -z "$DUMP_DIR" ]; then
  echo "FAIL: CONTAINER, PGUSER, DATABASES and DUMP_DIR must all be set" >&2
  exit 1
fi

TIMESTAMP=$(date +%Y%m%d_%H%M%S)
FAILED=0

echo "=== backup-postgres-logical.sh $TIMESTAMP  container=$CONTAINER databases=[$DATABASES] dir=$DUMP_DIR ==="

mkdir -p "$DUMP_DIR"

FREE_MB=$(df -Pm "$DUMP_DIR" | awk 'NR==2 {print $4}')
if [ -z "$FREE_MB" ] || [ "$FREE_MB" -lt "$MIN_FREE_MB" ]; then
  echo "ABORT: only ${FREE_MB:-unknown}MB free on the filesystem holding $DUMP_DIR (need >= ${MIN_FREE_MB}MB) — skipping all dumps rather than risk filling the disk"
  exit 1
fi

for db in $DATABASES; do
  FINAL="$DUMP_DIR/${db}_${TIMESTAMP}.dump"
  TMP="${FINAL}.tmp"
  ERR="${TMP}.err"

  if docker exec "$CONTAINER" pg_dump -U "$PGUSER" -Fc -d "$db" > "$TMP" 2>"$ERR"; then
    if [ -s "$TMP" ]; then
      mv "$TMP" "$FINAL"
      rm -f "$ERR"
      echo "OK   $db -> $(basename "$FINAL") ($(du -h "$FINAL" | cut -f1))"
    else
      echo "FAIL $db -> pg_dump exited 0 but wrote an empty file (treated as failure, not kept)"
      sed 's/^/       /' "$ERR" 2>/dev/null
      rm -f "$TMP" "$ERR"
      FAILED=$((FAILED + 1))
    fi
  else
    echo "FAIL $db -> pg_dump exited non-zero"
    sed 's/^/       /' "$ERR" 2>/dev/null
    rm -f "$TMP" "$ERR"
    FAILED=$((FAILED + 1))
  fi
done

echo "--- retention: removing dumps older than $KEEP_DAYS days from $DUMP_DIR ---"
find "$DUMP_DIR" -maxdepth 1 -name '*.dump' -mtime "+$KEEP_DAYS" -print -delete

echo "=== done: $TIMESTAMP  failures=$FAILED ==="
exit "$FAILED"
