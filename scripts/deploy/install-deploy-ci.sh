#!/bin/bash
# install-deploy-ci.sh — idempotent install of the atlas-deploy-ci remote
# entry point onto every auto_deploy target host (CORE-M98 پیوست ۲ بند ۴).
#
# For each host below: copies this repo's scripts/deploy/deploy-app.sh and
# deploy/targets.yaml (verbatim, identical file on every host — the per-host
# behaviour comes only from the HOST file, not from rewriting targets.yaml)
# to a fixed install location, plus the atlas-deploy-ci wrapper itself. Does
# NOT create the deploy-ci user, write authorized_keys, or touch anything
# ssh/key-related — that is a separate, one-time, manual-review step (see
# CORE-M98 پیوست ۲ بند ۴ card, step 3); this script only keeps the installed
# *code* in sync with the repo, safe to re-run any time deploy-app.sh or
# targets.yaml changes.
#
# Install layout on each target:
#   /usr/local/sbin/atlas-deploy-app.sh   (copy of scripts/deploy/deploy-app.sh)
#   /usr/local/sbin/atlas-deploy-ci       (copy of scripts/deploy/atlas-deploy-ci)
#   /etc/atlas-deploy-ci/targets.yaml     (copy of deploy/targets.yaml)
#   /etc/atlas-deploy-ci/HOST             (this host's own key in targets.yaml's
#                                          host: field — written once, never
#                                          overwritten by a re-run)
#
# Usage: ./scripts/deploy/install-deploy-ci.sh [--dry-run]
# Second run must report "بی‌تغییر" for everything if nothing changed upstream.
set -euo pipefail

DRY=0
[ "${1:-}" = --dry-run ] && DRY=1

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(cd "$SCRIPT_DIR/../.." && pwd)"
DEPLOY_APP_SRC="$PROJECT_DIR/scripts/deploy/deploy-app.sh"
WRAPPER_SRC="$PROJECT_DIR/scripts/deploy/atlas-deploy-ci"
TARGETS_SRC="$PROJECT_DIR/deploy/targets.yaml"
ENV_ALLOWLIST_SRC="$PROJECT_DIR/deploy/env-allowlist.yaml"

bash -n "$DEPLOY_APP_SRC"
bash -n "$WRAPPER_SRC"

note() { echo "$1"; }

# install_file <ssh-alias> <local-src> <remote-dest> <mode> [sudo]
# "sudo" (any non-empty 5th arg) prefixes remote commands with `sudo -n`.
install_file() {
  local alias="$1" src="$2" dest="$3" mode="$4" use_sudo="${5:-}"
  local pfx=""
  [ -n "$use_sudo" ] && pfx="sudo -n "
  local tmp
  tmp="$(ssh "$alias" mktemp)"
  scp -q "$src" "$alias:$tmp"
  if ssh "$alias" "${pfx}test -f '$dest' && ${pfx}diff -q '$tmp' '$dest' >/dev/null 2>&1"; then
    note "= [$alias] $dest بی‌تغییر"
    ssh "$alias" "rm -f '$tmp'"
    return
  fi
  if [ "$DRY" -eq 1 ]; then
    note "[dry-run] [$alias] $dest نوشته/به‌روز می‌شود"
    ssh "$alias" "${pfx}diff -u '$dest' '$tmp' 2>/dev/null || ${pfx}diff -u /dev/null '$tmp'" || true
    ssh "$alias" "rm -f '$tmp'"
    return
  fi
  ssh "$alias" "${pfx}mkdir -p \"\$(dirname '$dest')\" && ${pfx}install -m $mode '$tmp' '$dest'; rm -f '$tmp'"
  note "+ [$alias] $dest نوشته شد"
}

# ensure_host_file <ssh-alias> <host-key> [sudo]
# written ONCE — a re-run never overwrites an existing HOST file, so a later
# manual fix on the box is never silently reverted by this script.
ensure_host_file() {
  local alias="$1" host_key="$2" use_sudo="${3:-}"
  local pfx=""
  [ -n "$use_sudo" ] && pfx="sudo -n "
  if ssh "$alias" "${pfx}test -f /etc/atlas-deploy-ci/HOST"; then
    note "= [$alias] /etc/atlas-deploy-ci/HOST از قبل هست — بی‌تغییر"
    return
  fi
  if [ "$DRY" -eq 1 ]; then
    note "[dry-run] [$alias] /etc/atlas-deploy-ci/HOST = $host_key نوشته می‌شود"
    return
  fi
  ssh "$alias" "${pfx}mkdir -p /etc/atlas-deploy-ci && printf '%s' '$host_key' | ${pfx}tee /etc/atlas-deploy-ci/HOST >/dev/null"
  note "+ [$alias] /etc/atlas-deploy-ci/HOST = $host_key"
}

# ensure_backup_dir <ssh-alias> <dir> <owner> [sudo]
# Creates <dir> (mkdir -p, so parents land root-owned 755 — only the leaf
# needs to be writable by <owner>) and pins it to owner:owner mode 700.
# Idempotent: a dir that already has the right owner+mode is left alone and
# reported "بی‌تغییر", so a re-run never touches a path another process is
# mid-write to. CORE-M99 بند ۴: the restricted `deploy-ci` unix user has no
# write access under compose_dir (saeed's home) on the cloud-server targets,
# so their backup_dir points here instead of compose_dir/backups/....
ensure_backup_dir() {
  local alias="$1" dir="$2" owner="$3" use_sudo="${4:-}"
  local pfx=""
  [ -n "$use_sudo" ] && pfx="sudo -n "
  if [ "$DRY" -eq 1 ]; then
    if ssh "$alias" "${pfx}test -d '$dir'" 2>/dev/null; then
      note "= [$alias] $dir از قبل هست"
    else
      note "[dry-run] [$alias] $dir ساخته می‌شود (مالک $owner، 700)"
    fi
    return
  fi
  ssh "$alias" "${pfx}mkdir -p '$dir'"
  local cur
  cur="$(ssh "$alias" "${pfx}stat -c '%U %a' '$dir'")"
  if [ "$cur" = "$owner 700" ]; then
    note "= [$alias] $dir بی‌تغییر (مالک $owner، 700)"
    return
  fi
  ssh "$alias" "${pfx}chown '$owner:$owner' '$dir' && ${pfx}chmod 700 '$dir'"
  note "+ [$alias] $dir → مالک $owner، 700"
}

# ensure_backup_dirs <ssh-alias> <host-key> <owner> [sudo]
# Reads every target's backup_dir for this host straight out of targets.yaml
# — nothing hardcoded per app, so a new target with its own backup_dir just
# works on the next re-run. owner="" means this host declares none (today:
# server01/kalapix runs its whole flow as root via `pct exec`, and
# etebar/bazaar-tavoni have no CI key at all) — skip without touching ssh.
ensure_backup_dirs() {
  local alias="$1" host_key="$2" owner="$3" use_sudo="${4:-}"
  [ -z "$owner" ] && return
  local dirs
  dirs="$(python3 - "$TARGETS_SRC" "$host_key" <<'PY'
import sys, yaml
targets_file, host_key = sys.argv[1], sys.argv[2]
with open(targets_file) as f:
    data = yaml.safe_load(f) or {}
seen = []
for t in data.get("targets", []):
    if t.get("host") != host_key:
        continue
    bd = t.get("backup_dir")
    if bd and bd not in seen:
        seen.append(bd)
for bd in seen:
    print(bd)
PY
)"
  [ -z "$dirs" ] && return
  # mapfile first, THEN loop — ssh inside the loop body would otherwise read
  # from (and drain) the same stdin a `while read -r ... <<<` loop is
  # iterating over, silently stopping after the first directory.
  local dir_list=()
  mapfile -t dir_list <<< "$dirs"
  for d in "${dir_list[@]}"; do
    [ -z "$d" ] && continue
    ensure_backup_dir "$alias" "$d" "$owner" "$use_sudo"
  done
}

install_target() {
  local alias="$1" host_key="$2" use_sudo="${3:-}" backup_owner="${4:-}"
  note "== $alias (host key: $host_key) =="
  install_file "$alias" "$DEPLOY_APP_SRC" /usr/local/sbin/atlas-deploy-app.sh 755 "$use_sudo"
  install_file "$alias" "$WRAPPER_SRC" /usr/local/sbin/atlas-deploy-ci 755 "$use_sudo"
  install_file "$alias" "$TARGETS_SRC" /etc/atlas-deploy-ci/targets.yaml 644 "$use_sudo"
  install_file "$alias" "$ENV_ALLOWLIST_SRC" /etc/atlas-deploy-ci/env-allowlist.yaml 644 "$use_sudo"
  ensure_host_file "$alias" "$host_key" "$use_sudo"
  ensure_backup_dirs "$alias" "$host_key" "$backup_owner" "$use_sudo"
}

# --- real auto_deploy targets only. etebar/bazaar on tavoni were skipped
#     here (open-issue 11, auto_deploy:false, no CI key) until CORE-M107
#     (1405/09/05) set up `deploy-ci` on LXC 201 and flipped auto_deploy —
#     host key matches deploy/targets.yaml's `host:` for those two targets,
#     tavonigas-remote, the normal dev-machine ssh alias for that box (NOT
#     the LAN address scripts/ci/deploy-built.sh uses from forge — see that
#     script's own comment on why those two addresses legitimately differ). ---
install_target cloud-server cloud-server sudo deploy-ci
install_target server01 "pct:server01:101" "" ""
install_target tavonigas-remote tavonigas-remote sudo deploy-ci

note "== پایان =="
