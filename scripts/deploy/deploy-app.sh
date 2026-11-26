#!/bin/bash
# Generic deploy with rollback-tag, timestamped backup, migrate-on-boot, and a
# health-checked `up` that auto-reverts on failure.
#
# Usage:
#   ./scripts/deploy/deploy-app.sh <app> [--target <name>] [--dry-run] [--no-pull] [--auto] [--local]
#   ./scripts/deploy/deploy-app.sh --list
#
# --local: this script is already running ON the target host (or, for
# "pct:<node>:<ctid>", already running on <node> itself) — run every command
# directly instead of ssh-ing out to T_HOST. Added for CORE-M98 پیوست ۲ بند ۴
# (atlas-deploy-ci, the restricted CI deploy key: the installed copy of this
# script runs locally on cloud-server / server01, it does not have its own ssh
# path back to itself). Without --local, behaviour is unchanged — every
# existing caller keeps ssh-ing to T_HOST exactly as before.
#
# Targets are declared in deploy/targets.yaml (one real deploy destination per
# entry — an app can have more than one, e.g. an app deployed to both a cloud
# host and an on-prem one; use --target to disambiguate when `<app>` matches
# more than one entry).
#
# Per-target fields (see deploy/targets.yaml for the real ones and comments):
#   name, app, host (ssh alias, "local" to run on this machine with no ssh, or
#   "pct:<node>:<ctid>" for a Proxmox LXC with no ssh access of its own — e.g.
#   office LXC 101: every command is wrapped as `ssh <node> "pct exec <ctid>
#   -- bash -c '<cmd>'"` instead of a plain `ssh <host> "<cmd>"`. Added for
#   CORE-M95 card 06b/kalapix; <node> must itself be a working ssh alias with
#   root on the Proxmox host, same rule as this org's CT 103 access),
#   compose_dir, service, container_name, image, pull (true/false — false when
#   the target's compose uses `pull_policy: never` and images are loaded by a
#   separate build/transfer script, e.g. kalapix/etebar/bazaar on-prem — this
#   script then behaves as if --no-pull were always passed for that target),
#   migrate_cmd (optional — omit when the image's own entrypoint runs
#   `prisma migrate deploy` at boot, which is the case for every Next.js/Nest
#   app built from docker/prod/Dockerfile[.api] today; verified against
#   docker/prod/entrypoint.sh and entrypoint.api.sh — do not add a redundant
#   migrate step without checking that first), db.{container,user,name},
#   volumes (list of named volumes with user data worth backing up — most
#   apps keep uploads in MinIO, not a named volume, so this is usually empty),
#   health_url, auto_deploy (true/false — read by --auto below; a plain run
#   without --auto always deploys regardless of this field),
#   notify (optional shell command run on health-check failure, in addition
#   to the stdout message that always prints).
#
#   compose_file, env_file, project (all optional, CORE-M99 بند ۴ — every
#   field here defaults to today's behaviour, i.e. a bare `docker compose`
#   with no -f/--env-file/-p at all, which only works when compose_dir's
#   default docker-compose.yml + .env actually exist there, e.g.
#   kalapix/etebar/bazaar on-prem): compose_file is one filename, or several
#   space-separated for an override chain (each becomes its own `-f`); every
#   `docker compose` call in this script (pull, up, the rollback up) gets
#   the same -f/--env-file/-p, so they can never disagree. The four
#   cloud-server targets need all three set: compose_dir is a *checkout*
#   (/home/saeed/projects/atlas-platform) that has no docker-compose.yml at
#   all, only docker-compose.prod.yml + .env.production, and that file
#   declares `name: atlas-prod` — NOT the checkout's own directory name
#   ("atlas-platform"), which is what a bare `docker compose` would default
#   the project to if compose_file's own `name:` were ever missing or this
#   field omitted. Confirmed live against all four running containers via
#   `docker inspect <container> --format '{{index .Config.Labels
#   "com.docker.compose.project.config_files"}}'` /
#   `...project.working_dir` / `...project`} — do not assume, re-check if a
#   target moves. Declaring `project:` here pins that regardless of the
#   compose file's own `name:` line, so a future edit to that line can never
#   silently fork the running stack into a second project.
#
#   backup_dir (optional — default unchanged: compose_dir/backups/deploy-app/
#   <app>). The cloud-server targets run their backup/pg_dump step as the
#   restricted `deploy-ci` unix user (CORE-M98 پیوست ۲ بند ۴), which has no
#   write access anywhere under compose_dir (that's $HOME/projects/
#   atlas-platform, owned by saeed) — backup_dir points those targets at
#   /var/backups/atlas-deploy/<app> instead, created+chowned to deploy-ci by
#   scripts/deploy/install-deploy-ci.sh (idempotent, never touches a path
#   that already exists for another reason). Nothing else changes: the
#   timestamped subdir, pg_dump, volume backup and 7-generation rotation
#   below all key off backup_dir exactly as they did off compose_dir before.
#
# --auto is the flag a CI/cron wrapper passes for an unattended run (Saeed's
# decision 4, CORE-M94, 1405/09/02: a green CI run auto-deploys to every
# target, prod included — the healthcheck+auto-revert below is the safety
# net, not a human approval gate). Against a target with auto_deploy: false
# in targets.yaml (today: only the cooperative's etebar/bazaar, open-issue
# 11), --auto skips with a message and exits 0 — this is a deliberate skip,
# not a failure. --auto has no effect on a target with auto_deploy: true;
# combine with --dry-run to preview what a CI run would do without touching
# anything (deploy-app.sh <app> --target <name> --dry-run --auto once per
# target in targets.yaml is how this card's acceptance table was produced).
#
# Behaviour:
#   1. Tag the image currently backing the running container as
#      <image>:rollback (overwriting whatever the previous rollback tag was —
#      this script only ever keeps one generation back, like
#      scripts/deploy/turbo-rollback.sh's convention).
#   2. Timestamped backup: `pg_dump` (if db.* set) + any declared volumes,
#      under <compose_dir>/backups/deploy-app/<app>/<ts>/ on the target.
#      Rotates: keeps the 7 newest backup directories for that app, deletes
#      older ones (only inside that app's own backup dir — never touches
#      anything else).
#   3. Pull :latest (unless --no-pull or the target's pull: false) → `compose
#      up -d --no-build <service>` (migration runs in the entrypoint; see
#      migrate_cmd above for the rare exception).
#   4. Health-check with a timeout; on failure: re-point the service at
#      :rollback (IMAGE_TAG=rollback docker compose up -d --no-build), confirm
#      THAT comes up healthy too, print a failure notice to stdout (and run
#      `notify` if the target set one), and exit non-zero.
#   5. On success: `docker image prune -f` on the target (dangling images
#      only — never `-a`, never touches tagged images like :rollback).
#
# --dry-run prints every command this script would run, prefixed with the
# target host. It still executes the handful of commands that are genuinely
# read-only (ssh reachability, `docker images -q`, `docker compose ps`,
# `curl` against health_url) so the acceptance table it prints is based on
# real data, not guesses — but it never tags, backs up, pulls, migrates,
# brings anything up/down, or prunes.
#
# 🔴 Hard guard, independent of any flag: this script refuses to perform a
# live (non-dry-run, non---list) deploy against a target whose health_url
# port is 3019 or 4033. Those two ports are on CORE-M95's own forbidden list
# (dev services that must never be stopped/restarted by a card). If a target
# legitimately needs this tool against one of those ports, that is a decision
# for Saeed, not a flag on this script.
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(cd "$SCRIPT_DIR/../.." && pwd)"
TARGETS_FILE="${TARGETS_FILE:-$PROJECT_DIR/deploy/targets.yaml}"

PROTECTED_PORTS=(3019 4033)
BACKUP_KEEP=7
HEALTH_TIMEOUT="${HEALTH_TIMEOUT:-60}"
HEALTH_INTERVAL="${HEALTH_INTERVAL:-3}"

DRY_RUN=0
NO_PULL=0
AUTO=0
LOCAL=0
APP=""
TARGET_NAME=""

usage() { grep -E '^# ?' "$0" | sed -n '2,70p' | sed 's/^# \{0,1\}//'; }

if [ $# -eq 0 ]; then usage; exit 1; fi

if [ "$1" = "--list" ]; then
  python3 - "$TARGETS_FILE" <<'PY'
import sys, yaml
with open(sys.argv[1]) as f:
    data = yaml.safe_load(f) or {}
targets = data.get("targets", [])
if not targets:
    print("(targets.yaml خالی است)")
    sys.exit(0)
w_name = max(len(t.get("name", "")) for t in targets)
w_app = max(len(t.get("app", "")) for t in targets)
w_host = max(len(t.get("host", "")) for t in targets)
for t in targets:
    print(f"{t.get('name',''):<{w_name}}  app={t.get('app',''):<{w_app}}  host={t.get('host',''):<{w_host}}  auto_deploy={t.get('auto_deploy', False)}")
PY
  exit 0
fi

if [ "$1" = "-h" ] || [ "$1" = "--help" ]; then usage; exit 0; fi

APP="$1"; shift
while [ $# -gt 0 ]; do
  case "$1" in
    --target) TARGET_NAME="${2:-}"; shift 2 ;;
    --dry-run) DRY_RUN=1; shift ;;
    --no-pull) NO_PULL=1; shift ;;
    --auto) AUTO=1; shift ;;
    --local) LOCAL=1; shift ;;
    *) echo "❌ گزینه‌ی ناشناخته: $1" >&2; exit 1 ;;
  esac
done

if [ ! -f "$TARGETS_FILE" ]; then
  echo "❌ targets.yaml پیدا نشد: $TARGETS_FILE" >&2
  exit 1
fi

# --- load the one matching target as shell vars (python3 does the YAML/JSON
#     work, bash just reads NUL-separated KEY=value pairs — avoids the usual
#     eval-a-YAML-file foot-gun with values containing quotes/spaces) ---
load_target() {
  python3 - "$TARGETS_FILE" "$APP" "$TARGET_NAME" <<'PY'
import sys, yaml, json
targets_file, app, target_name = sys.argv[1], sys.argv[2], sys.argv[3]
with open(targets_file) as f:
    data = yaml.safe_load(f) or {}
targets = data.get("targets", [])
matches = [t for t in targets if t.get("app") == app]
if target_name:
    matches = [t for t in matches if t.get("name") == target_name]
if len(matches) == 0:
    print("ERR:no-match", file=sys.stderr)
    sys.exit(2)
if len(matches) > 1:
    names = ", ".join(t.get("name", "?") for t in matches)
    print(f"ERR:ambiguous:{names}", file=sys.stderr)
    sys.exit(3)
t = matches[0]

def emit(k, v):
    if v is None:
        v = ""
    print(f"{k}\x1f{v}")

emit("T_NAME", t.get("name", ""))
emit("T_HOST", t.get("host", ""))
emit("T_COMPOSE_DIR", t.get("compose_dir", ""))
emit("T_SERVICE", t.get("service", ""))
emit("T_CONTAINER", t.get("container_name", ""))
emit("T_IMAGE", t.get("image", ""))
emit("T_PULL", "true" if t.get("pull", True) else "false")
emit("T_MIGRATE_CMD", t.get("migrate_cmd") or "")
db = t.get("db") or {}
emit("T_DB_CONTAINER", db.get("container", ""))
emit("T_DB_USER", db.get("user", ""))
emit("T_DB_NAME", db.get("name", ""))
emit("T_VOLUMES", ",".join(t.get("volumes") or []))
emit("T_HEALTH_URL", t.get("health_url", ""))
emit("T_AUTO_DEPLOY", "true" if t.get("auto_deploy", False) else "false")
emit("T_NOTIFY", t.get("notify") or "")
emit("T_COMPOSE_FILE", t.get("compose_file") or "")
emit("T_ENV_FILE", t.get("env_file") or "")
emit("T_PROJECT", t.get("project") or "")
emit("T_BACKUP_DIR", t.get("backup_dir") or "")
emit("T_RETAG_TO", t.get("retag_to") or "")
PY
}

LOADED="$(load_target)" || {
  rc=$?
  if [ "$rc" -eq 2 ]; then
    echo "❌ هیچ هدفی برای app='$APP' در targets.yaml نیست (./scripts/deploy/deploy-app.sh --list)" >&2
  elif [ "$rc" -eq 3 ]; then
    echo "❌ چند هدف برای app='$APP' هست — با --target یکی را انتخاب کن" >&2
  fi
  exit 1
}

while IFS=$'\x1f' read -r key val; do
  case "$key" in
    T_NAME) T_NAME="$val" ;;
    T_HOST) T_HOST="$val" ;;
    T_COMPOSE_DIR) T_COMPOSE_DIR="$val" ;;
    T_SERVICE) T_SERVICE="$val" ;;
    T_CONTAINER) T_CONTAINER="$val" ;;
    T_IMAGE) T_IMAGE="$val" ;;
    T_PULL) T_PULL="$val" ;;
    T_MIGRATE_CMD) T_MIGRATE_CMD="$val" ;;
    T_DB_CONTAINER) T_DB_CONTAINER="$val" ;;
    T_DB_USER) T_DB_USER="$val" ;;
    T_DB_NAME) T_DB_NAME="$val" ;;
    T_VOLUMES) T_VOLUMES="$val" ;;
    T_HEALTH_URL) T_HEALTH_URL="$val" ;;
    T_AUTO_DEPLOY) T_AUTO_DEPLOY="$val" ;;
    T_NOTIFY) T_NOTIFY="$val" ;;
    T_COMPOSE_FILE) T_COMPOSE_FILE="$val" ;;
    T_ENV_FILE) T_ENV_FILE="$val" ;;
    T_PROJECT) T_PROJECT="$val" ;;
    T_BACKUP_DIR) T_BACKUP_DIR="$val" ;;
    T_RETAG_TO) T_RETAG_TO="$val" ;;
  esac
done <<< "$LOADED"

# --- compose flags shared by every `docker compose` call below (pull, up,
#     rollback up) — all optional, default to today's bare `docker compose`
#     with no -f/--env-file/-p (see header). compose_file may be several
#     space-separated filenames for an override chain. ---
COMPOSE_FLAGS=""
if [ -n "$T_COMPOSE_FILE" ]; then
  for cf in $T_COMPOSE_FILE; do
    COMPOSE_FLAGS="$COMPOSE_FLAGS -f $cf"
  done
fi
if [ -n "$T_ENV_FILE" ]; then
  COMPOSE_FLAGS="$COMPOSE_FLAGS --env-file $T_ENV_FILE"
fi
if [ -n "$T_PROJECT" ]; then
  COMPOSE_FLAGS="$COMPOSE_FLAGS -p $T_PROJECT"
fi

echo "🎯 هدف: $T_NAME (app=$APP, host=$T_HOST, auto_deploy=$T_AUTO_DEPLOY)"

# --- --auto (CI mode): a target with auto_deploy: false in targets.yaml is
#     not eligible for unattended deploy (Saeed's decision 4, CORE-M94,
#     1405/09/02 — today: only the cooperative's etebar/bazaar, open-issue
#     11). This is a deliberate skip, not an error — exit 0 either way, and
#     skip under --dry-run too so the preview table reflects what a real CI
#     run would do. A plain run without --auto never skips on this field. ---
if [ "$AUTO" -eq 1 ] && [ "$T_AUTO_DEPLOY" != "true" ]; then
  echo "⏭️  --auto: هدف $T_NAME با auto_deploy=false رد شد (دستی اجرا کن بدون --auto)."
  exit 0
fi

# --- forbidden-port guard (independent of --dry-run: dry-run never reaches
#     here with a live action anyway, but --list already exited above, so
#     this only ever runs for an actual `<app>` invocation) ---
HEALTH_PORT="$(printf '%s' "$T_HEALTH_URL" | sed -n 's#^[a-z]*://[^/:]*:\([0-9]*\).*#\1#p')"
for p in "${PROTECTED_PORTS[@]}"; do
  if [ -n "$HEALTH_PORT" ] && [ "$HEALTH_PORT" = "$p" ]; then
    echo "🔴 پورت $p در فهرست ممنوعه‌ی CORE-M95 PACK است (خاموش/ری‌استارت‌کردن سرویس‌های dev روی 3019/4033 ممنوع)." >&2
    echo "   deploy-app.sh اجرای واقعی را رد کرد. ./scripts/deploy/deploy-app.sh ... --dry-run هنوز کار می‌کند." >&2
    if [ "$DRY_RUN" -ne 1 ]; then exit 1; fi
  fi
done

# --- remote execution helpers ---
# host: "local" runs here with no ssh; "pct:<node>:<ctid>" (added CORE-M95
# card 06b for kalapix on office LXC 101 — no plain ssh alias reaches an LXC
# directly, same rule as CT 103) wraps the command through `pct exec` on the
# Proxmox node; anything else is a plain ssh alias.
remote() {
  local cmd="$1"
  if [ "$T_HOST" = "local" ]; then
    bash -c "$cmd"
  elif [[ "$T_HOST" == pct:*:* ]]; then
    local pct_node="${T_HOST#pct:}"
    local pct_ctid="${pct_node##*:}"
    pct_node="${pct_node%:*}"
    if [ "$LOCAL" -eq 1 ]; then
      # already running on $pct_node itself (e.g. atlas-deploy-ci on
      # server01) — no ssh hop back to the node, just pct exec directly.
      pct exec "$pct_ctid" -- bash -c "$cmd"
    else
      ssh "$pct_node" "pct exec $pct_ctid -- bash -c $(printf '%q' "$cmd")"
    fi
  else
    if [ "$LOCAL" -eq 1 ]; then
      # already running on T_HOST itself — run directly, no ssh to self.
      bash -c "$cmd"
    else
      ssh "$T_HOST" "$cmd"
    fi
  fi
}

# run <readonly> <description> <cmd>
# readonly=1 commands still execute under --dry-run; readonly=0 only print.
run() {
  local readonly="$1" desc="$2" cmd="$3"
  echo "+ [$T_HOST] $desc: $cmd"
  if [ "$DRY_RUN" -eq 1 ] && [ "$readonly" -eq 0 ]; then
    echo "  (dry-run — رد شد)"
    return 0
  fi
  remote "$cmd"
}

TS="$(date -u +%Y%m%dT%H%M%SZ)"
BACKUP_BASE="${T_BACKUP_DIR:-$T_COMPOSE_DIR/backups/deploy-app/$APP}"
BACKUP_DIR="$BACKUP_BASE/$TS"

# --- step 1: rollback tag ---
if [ -n "$T_CONTAINER" ]; then
  RUNNING_ID="$(remote "docker inspect --format '{{.Image}}' $T_CONTAINER" 2>/dev/null || echo "")"
  if [ -n "$RUNNING_ID" ]; then
    run 0 "تگ rollback" "docker tag $RUNNING_ID ${T_IMAGE}:rollback"
  else
    echo "⚠️  کانتینر $T_CONTAINER در حال اجرا پیدا نشد — تگ rollback رد شد (اولین دیپلوی؟)"
  fi
else
  echo "⚠️  container_name تعریف نشده — تگ rollback رد شد"
fi

# --- step 2: timestamped backup ---
run 0 "ساخت مسیر بکاپ" "mkdir -p '$BACKUP_DIR'"
if [ -n "$T_DB_CONTAINER" ] && [ -n "$T_DB_NAME" ]; then
  run 0 "pg_dump" "docker exec $T_DB_CONTAINER pg_dump -U ${T_DB_USER:-atlas} $T_DB_NAME | gzip > '$BACKUP_DIR/db.sql.gz'"
else
  echo "ℹ️  db تعریف نشده روی این هدف — pg_dump رد شد"
fi
if [ -n "$T_VOLUMES" ]; then
  IFS=',' read -ra VOLS <<< "$T_VOLUMES"
  for v in "${VOLS[@]}"; do
    [ -z "$v" ] && continue
    run 0 "بکاپ volume $v" "docker run --rm -v ${v}:/v -v '$BACKUP_DIR':/backup alpine tar czf /backup/${v}.tgz -C /v ."
  done
fi
# rotate: keep newest BACKUP_KEEP dirs for this app
run 0 "چرخش بکاپ (نگه‌داری $BACKUP_KEEP تای آخر)" \
  "cd '$BACKUP_BASE' 2>/dev/null && ls -1t | tail -n +$((BACKUP_KEEP + 1)) | xargs -r rm -rf"

# --- step 3: pull -> up (migrate runs in entrypoint unless migrate_cmd set) ---
DO_PULL="$T_PULL"
if [ "$NO_PULL" -eq 1 ]; then DO_PULL="false"; fi
if [ "$DO_PULL" = "true" ]; then
  run 0 "pull" "cd '$T_COMPOSE_DIR' && docker compose$COMPOSE_FLAGS pull $T_SERVICE"
else
  echo "⤷ pull رد شد (--no-pull یا pull:false روی هدف — image را یک اسکریپت build/transfer جدا سوار می‌کند)"
fi
if [ -n "$T_MIGRATE_CMD" ]; then
  run 0 "migrate" "cd '$T_COMPOSE_DIR' && $T_MIGRATE_CMD"
else
  echo "ℹ️  migrate_cmd ندارد — entrypoint ایمیج خودش migrate deploy را موقع بالا آمدن می‌زند"
fi
run 0 "up" "cd '$T_COMPOSE_DIR' && docker compose$COMPOSE_FLAGS up -d --no-build $T_SERVICE"

# --- step 4: healthcheck with auto-revert ---
check_health() {
  run 1 "healthcheck" "curl -s -o /dev/null -w '%{http_code}' --max-time 5 '$T_HEALTH_URL'" 2>/dev/null
}

if [ "$DRY_RUN" -eq 1 ]; then
  CODE="$(check_health || echo 000)"
  echo "ℹ️  وضعیت فعلی health_url (پیش از هر اقدامی، چون dry-run است): $CODE"
else
  OK=0
  ELAPSED=0
  while [ "$ELAPSED" -lt "$HEALTH_TIMEOUT" ]; do
    CODE="$(remote "curl -s -o /dev/null -w '%{http_code}' --max-time 5 '$T_HEALTH_URL'" 2>/dev/null || echo 000)"
    if [ "$CODE" = "200" ]; then OK=1; break; fi
    sleep "$HEALTH_INTERVAL"
    ELAPSED=$((ELAPSED + HEALTH_INTERVAL))
  done

  if [ "$OK" -ne 1 ]; then
    MSG="❌ healthcheck شکست خورد ($T_NAME, app=$APP, آخرین کد: ${CODE:-000}) — برگشت خودکار به :rollback"
    echo "$MSG"
    if [ -n "$T_RETAG_TO" ]; then
      # 🪤 CORE-M107: this target's compose hardcodes the image tag
      # literally (e.g. `image: atlas/etebar:local`, no ${IMAGE_TAG}
      # substitution at all) — `IMAGE_TAG=rollback docker compose up` is a
      # silent no-op there, it just re-starts the same broken tag. Point
      # retag_to at :rollback's image ID first, then `up` with no env var.
      remote "docker tag ${T_IMAGE}:rollback $T_RETAG_TO" || echo "⚠️  تگ $T_RETAG_TO روی ${T_IMAGE}:rollback شکست خورد"
      remote "cd '$T_COMPOSE_DIR' && docker compose$COMPOSE_FLAGS up -d --no-build $T_SERVICE" || true
    else
      remote "cd '$T_COMPOSE_DIR' && IMAGE_TAG=rollback docker compose$COMPOSE_FLAGS up -d --no-build $T_SERVICE" || true
    fi
    REVERT_OK=0
    ELAPSED=0
    while [ "$ELAPSED" -lt "$HEALTH_TIMEOUT" ]; do
      CODE="$(remote "curl -s -o /dev/null -w '%{http_code}' --max-time 5 '$T_HEALTH_URL'" 2>/dev/null || echo 000)"
      if [ "$CODE" = "200" ]; then REVERT_OK=1; break; fi
      sleep "$HEALTH_INTERVAL"
      ELAPSED=$((ELAPSED + HEALTH_INTERVAL))
    done
    if [ "$REVERT_OK" -eq 1 ]; then
      echo "↩️  برگشت به rollback سبز شد."
    else
      echo "🔴 برگشت به rollback هم سبز نشد — دستی رسیدگی کن ($T_NAME)."
    fi
    if [ -n "$T_NOTIFY" ]; then
      bash -c "$T_NOTIFY" "$MSG" || echo "⚠️  notify هم شکست خورد"
    fi
    exit 1
  fi
  echo "✅ healthcheck سبز ($T_NAME)"
fi

# --- step 5: prune (dangling only, never -a) ---
run 0 "prune" "docker image prune -f"

echo "🎉 دیپلوی $T_NAME تمام شد."
