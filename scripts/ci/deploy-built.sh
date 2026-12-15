#!/bin/bash
# scripts/ci/deploy-built.sh <app> [<app> ...] — CORE-M98 پیوست ۲ بند ۴.
#
# Runs on the CI runner (forge/docker-ci) after a green build has already
# produced registry.aatilis.ir/atlas/<app>:latest LOCALLY on that box (the
# build step's job — this script never builds or pulls). Interface fixed
# with the concurrent ci.yml worker: args are space-separated app names.
#
# For each app, for each of its auto_deploy targets:
#   docker save <image> | ssh <ci-key> <host> load <app>
#   ssh <ci-key> <host> deploy <app>
# via the restricted atlas-deploy-ci command= entry point on that host — see
# scripts/deploy/atlas-deploy-ci. Needs env:
#   DEPLOY_SSH_KEY       private key contents (the CI-only deploy key —
#                        gitea Actions secret, never written to the repo)
#   DEPLOY_KNOWN_HOSTS   known_hosts lines for the targets below (secret or
#                        variable, not secret-sensitive but also not guessed
#                        by this script — StrictHostKeyChecking stays on)
#
# Exits non-zero if any app/target failed (after attempting every app, so one
# app's failure does not block deploying the others — the apps are
# independent targets, no reason to fail fast across them).
#
# Does NOT edit .gitea/workflows/*.yml — that is the concurrent ci.yml
# worker's file.
set -uo pipefail

if [ $# -eq 0 ]; then
  echo "usage: $0 <app> [<app> ...]" >&2
  exit 1
fi

: "${DEPLOY_SSH_KEY:?DEPLOY_SSH_KEY env (gitea secret) تعریف نشده}"
: "${DEPLOY_KNOWN_HOSTS:?DEPLOY_KNOWN_HOSTS env تعریف نشده}"

# Real reachable address for the CI key's ssh, per target — NOT the dev
# machine's ssh-alias names in deploy/targets.yaml (those resolve nowhere on
# a CI runner). cloud-server is reached over wg-office at the hub's WG
# address; kalapix's host (server01, the Proxmox node — docker itself runs
# inside LXC 101, which atlas-deploy-ci's `load`/`deploy` already know how to
# reach via `pct exec`) is reached directly since wg-office's AllowedIPs
# already includes 10.0.0.11/32. etebar/bazaar on tavoni (LXC 201, CORE-M107,
# Saeed's decision 1405/09/05) are reached at forge's own LAN address for
# that box, 192.168.100.70:22 — NOT tavonigas-remote's public-IP:2082 alias
# (188.210.79.208, unreachable from forge; that alias is for a dev machine
# with normal internet egress, not this CI runner) — confirmed live:
# `ssh forge-remote 'ip route get 192.168.100.70'` -> dev eth0 src
# 192.168.100.71 (same LAN as forge itself, VM 210 on pve1), and a plain TCP
# connect from forge to that address:22 succeeds. deploy/targets.yaml's
# `host: tavonigas-remote` for these two targets is unrelated to this table
# — that field is only ever read by install-deploy-ci.sh and a human's
# manual deploy-app.sh run, both of which use the normal dev-machine alias.
declare -A CI_USER=(
  [payroll]=deploy-ci [ai-print]=deploy-ci [ai-print-api]=deploy-ci [aatilis-panel]=deploy-ci
  [kalapix]=root
  [etebar]=deploy-ci [bazaar]=deploy-ci
)
declare -A CI_HOST=(
  [payroll]=10.0.0.4 [ai-print]=10.0.0.4 [ai-print-api]=10.0.0.4 [aatilis-panel]=10.0.0.4
  [kalapix]=10.0.0.11
  [etebar]=192.168.100.70 [bazaar]=192.168.100.70
)
declare -A CI_PORT=(
  [payroll]=2488 [ai-print]=2488 [ai-print-api]=2488 [aatilis-panel]=2488
  [kalapix]=22
  [etebar]=22 [bazaar]=22
)

WORKDIR="$(mktemp -d)"
trap 'rm -rf "$WORKDIR"' EXIT
KEY_FILE="$WORKDIR/deploy_key"
KNOWN_HOSTS_FILE="$WORKDIR/known_hosts"
printf '%s\n' "$DEPLOY_SSH_KEY" > "$KEY_FILE"
printf '%s\n' "$DEPLOY_KNOWN_HOSTS" > "$KNOWN_HOSTS_FILE"
chmod 600 "$KEY_FILE"

ssh_ci() {
  local user="$1" host="$2" port="$3" remote_cmd="$4"
  ssh -i "$KEY_FILE" -o UserKnownHostsFile="$KNOWN_HOSTS_FILE" -o StrictHostKeyChecking=yes \
      -p "$port" "${user}@${host}" "$remote_cmd"
}

OVERALL_RC=0
for app in "$@"; do
  # پایگاه بنیاد (pve1): build همین حالا image را روی registry.bonyad-roshd.ir
  # push کرده؛ دیپلوی = pull + up روی LXC services. مسیر docker save/load ی
  # دفتر این‌جا لازم نیست.
  if [ "$app" = "roshdaneh" ]; then
    echo "== bonyad-roshd → root@192.168.254.70:22 (services: compose pull + up) =="
    if ssh_ci root 192.168.254.70 22 "cd /opt/atlas/bonyad-roshd && docker compose pull && docker compose up -d"; then
      echo "✅ bonyad-roshd دیپلوی شد"
    else
      echo "❌ bonyad-roshd: deploy شکست خورد" >&2
      OVERALL_RC=1
    fi
    continue
  fi
  if [ -z "${CI_HOST[$app]:-}" ]; then
    echo "❌ $app: هدف auto_deploy ندارد (CI key فقط برای auto_deploy — open-issue 11)" >&2
    OVERALL_RC=1
    continue
  fi
  user="${CI_USER[$app]}"; host="${CI_HOST[$app]}"; port="${CI_PORT[$app]}"
  image="registry.aatilis.ir/atlas/${app}:latest"
  echo "== $app → ${user}@${host}:${port} =="

  if ! docker image inspect "$image" >/dev/null 2>&1; then
    echo "❌ $app: $image لوکال نیست (build این job موفق نشده؟)" >&2
    OVERALL_RC=1
    continue
  fi

  if ! docker save "$image" | ssh_ci "$user" "$host" "$port" "load $app"; then
    echo "❌ $app: load شکست خورد" >&2
    OVERALL_RC=1
    continue
  fi
  if ! ssh_ci "$user" "$host" "$port" "deploy $app"; then
    echo "❌ $app: deploy شکست خورد" >&2
    OVERALL_RC=1
    continue
  fi
  echo "✅ $app دیپلوی شد"
done

exit "$OVERALL_RC"
