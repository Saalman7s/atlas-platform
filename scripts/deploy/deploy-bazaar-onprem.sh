#!/bin/bash
# This script only builds + transfers the image; backup/migrate/health/rollback
# live behind scripts/deploy/deploy-app.sh (CORE-M95 card 06) — after transfer,
# continue with `./scripts/deploy/deploy-app.sh bazaar --no-pull`.
# Deploy bazaar to the on-prem tavonigas server — build, transfer, and bring
# up. Run this ON YOUR LAPTOP, not on the server.
#
# SSH alias: defaults to tavonigas-remote (works from any network, via the
# WireGuard tunnel). Override with SSH_HOST=tavonigas-local when on the
# cooperative's own LAN. The old `etebar-onprem` alias was removed/renamed
# on 1405/06/22 and no longer resolves.
#
# ⚠️ 1405/07/05: `tavonigas-local`/`tavonigas-remote` do NOT reach a standalone
# bare-metal box on the LAN any more. The cooperative's server was rebuilt on
# Proxmox (`pve1`, 192.168.100.10); both aliases now land on LXC 201 `tavoni`
# (192.168.100.70), which shares that node with Saeed's own personal VM
# (`forge`, 192.168.100.71 — kalapix's new home, see
# docs/kalapix/deployment/ONPREM.md). bazaar's cooperative-owned deploy target
# is unaffected by this — it's still this LXC — this note is only about the
# underlying host no longer being bare metal.
#
# Why this exists instead of scripts/deploy/turbo-deploy.sh or deploy.sh:
# those two assume a registry (registry.aatilis.ir) and a git checkout on
# the target server. Neither is true for this server — its registry is
# unreachable (502) and /home/atlas/projects/atlas-platform there is a
# plain copy of files, not a git clone. So the image has to be built here
# and shipped over with `docker save | ssh | docker load`, and changed
# files have to be rsynced in directly. See docs/bazaar/DEPLOY_ONPREM.md
# for the full narrative this script automates.
#
# Usage:
#   ./scripts/deploy/deploy-bazaar-onprem.sh            # build + transfer + deploy + verify
#   ./scripts/deploy/deploy-bazaar-onprem.sh --no-build  # reuse the local atlas/bazaar:local image
#   ./scripts/deploy/deploy-bazaar-onprem.sh --yes       # skip the confirmation prompt

set -euo pipefail

PROJECT_DIR="${ATLAS_DIR:-$HOME/projects/atlas-platform}"
SSH_HOST="${SSH_HOST:-tavonigas-remote}"
REMOTE_DIR="/home/atlas/projects/atlas-platform"
IMAGE="atlas/bazaar:local"
SERVICE="bazaar"
LAN_URL="http://192.168.100.70:3007/api/health"

DO_BUILD=1
ASSUME_YES=0
for arg in "$@"; do
  case "$arg" in
    --no-build) DO_BUILD=0 ;;
    --yes|-y)   ASSUME_YES=1 ;;
    -h|--help)  grep -E '^#( |$)' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
    *) echo "❌ Unknown option: $arg"; exit 1 ;;
  esac
done

cd "$PROJECT_DIR"

echo "🚀 Bazaar on-prem deploy — $SSH_HOST"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

build_image() {
  echo ""
  echo "📦 Building $IMAGE..."
  docker build -f docker/prod/Dockerfile --build-arg APP_NAME=bazaar -t "$IMAGE" .
}

transfer_image() {
  echo ""
  echo "📤 Transferring image to $SSH_HOST (docker save | ssh | docker load)..."
  docker save "$IMAGE" | gzip | ssh "$SSH_HOST" 'gunzip | docker load'

  local remote_id local_id
  remote_id=$(ssh "$SSH_HOST" "docker images -q $IMAGE")
  local_id=$(docker images -q "$IMAGE")
  if [ -z "$remote_id" ] || [ "$remote_id" != "$local_id" ]; then
    echo "❌ Image transfer verification failed (local=$local_id remote=$remote_id)"
    exit 1
  fi
  echo "✅ Confirmed on server: $IMAGE ($remote_id)"
}

capture_etebar_baseline() {
  # Snapshot etebar's container start time before touching anything on the
  # server, so we can prove afterwards it was never restarted.
  ETEBAR_BASELINE=$(ssh "$SSH_HOST" 'docker inspect atlas-etebar-prod --format "{{.State.StartedAt}}"' 2>/dev/null || echo "")
}

sync_files() {
  local ts
  ts=$(date +%Y%m%d_%H%M%S)

  echo ""
  echo "💾 Backing up server's docker-compose.prod.yml and docker/ (label: bazaar-deploy-$ts)..."
  ssh "$SSH_HOST" "cd $REMOTE_DIR && \
    cp docker-compose.prod.yml docker-compose.prod.yml.bak-bazaar-deploy-${ts} && \
    tar -czf docker.dir.bak-bazaar-deploy-${ts}.tar.gz docker/"

  echo "📁 Copying docker-compose.etebar-onprem.yml → docker-compose.prod.yml..."
  scp docker-compose.etebar-onprem.yml "$SSH_HOST:$REMOTE_DIR/docker-compose.prod.yml"

  echo "📁 Syncing docker/ ..."
  rsync -az --delete docker/ "$SSH_HOST:$REMOTE_DIR/docker/"
}

bring_up() {
  echo ""
  echo "🐳 Starting $SERVICE (--no-build, no --remove-orphans, service scoped so etebar is untouched)..."
  ssh "$SSH_HOST" "cd $REMOTE_DIR && \
    docker compose -f docker-compose.prod.yml --env-file .env.production \
    up -d --no-build $SERVICE"
}

verify() {
  echo ""
  echo "🔍 Verifying..."

  echo "— logs (last 30 lines) —"
  ssh "$SSH_HOST" "docker logs atlas-${SERVICE}-prod --tail 30"

  echo ""
  echo "— tables in bazaar_db —"
  ssh "$SSH_HOST" "docker exec atlas-postgres-prod psql -U atlas -d bazaar_db -c '\dt'"

  echo ""
  local server_code lan_code
  server_code=$(ssh "$SSH_HOST" "curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:3007/api/health")
  echo "— health from server: $server_code —"

  lan_code=$(curl -s -o /dev/null -w '%{http_code}' --max-time 10 "$LAN_URL" || echo "000")
  echo "— health from laptop over LAN ($LAN_URL): $lan_code —"

  echo ""
  echo "— etebar unaffected? —"
  local etebar_now
  etebar_now=$(ssh "$SSH_HOST" 'docker inspect atlas-etebar-prod --format "{{.State.StartedAt}}"' 2>/dev/null || echo "")
  if [ -n "$ETEBAR_BASELINE" ] && [ "$etebar_now" = "$ETEBAR_BASELINE" ]; then
    echo "✅ atlas-etebar-prod StartedAt unchanged ($etebar_now) — not restarted"
  else
    echo "⚠️  atlas-etebar-prod StartedAt changed! before=$ETEBAR_BASELINE after=$etebar_now — investigate before assuming this deploy is clean"
  fi
  ssh "$SSH_HOST" 'curl -s -o /dev/null -w "etebar health: %{http_code}\n" http://127.0.0.1:3012/api/health'

  echo ""
  if [ "$server_code" = "200" ] && [ "$lan_code" = "200" ] && [ "$etebar_now" = "$ETEBAR_BASELINE" ]; then
    echo "🎉 Deploy verified clean."
  else
    echo "❌ Something above didn't check out — do not report this as done. Read the output."
    exit 1
  fi
}

[ "$DO_BUILD" -eq 1 ] && build_image
transfer_image
capture_etebar_baseline

echo ""
echo "⚠️  About to touch the production server: back up + overwrite docker-compose.prod.yml"
echo "   and docker/, then run 'docker compose up -d --no-build $SERVICE' there."
if [ "$ASSUME_YES" -ne 1 ]; then
  read -p "Continue? [y/N] " confirm
  [ "$confirm" = "y" ] || [ "$confirm" = "Y" ] || { echo "Aborted."; exit 1; }
fi

sync_files
bring_up
verify
