#!/usr/bin/env bash
# Sync apps from `erp/apps/<name>` (repo, source of truth) into the erp-dev bench
# (container erp-dev-frappe on 103, bench volume erp-dev_erp-dev-bench).
# Usage: ./erp/dev-sync.sh smart_org [other_app ...]
# Then, inside the bench: bench --site erp-dev.localhost migrate
set -euo pipefail
cd "$(dirname "$0")/apps"
BENCH="${BENCH:-erp-dev-frappe}"
APPS_ROOT=/home/frappe/frappe-bench/apps

[ "$#" -gt 0 ] || { echo "usage: $0 <app> [app ...]" >&2; exit 2; }

for app in "$@"; do
  [ -d "$app" ] || { echo "no such app in repo: $app" >&2; exit 1; }
  tar -czf - "$app" |
    docker exec -i "$BENCH" bash -c "
      set -e
      mkdir -p $APPS_ROOT
      tar xzf - -C $APPS_ROOT
      chown -R frappe:frappe $APPS_ROOT/$app
      apps_txt=/home/frappe/frappe-bench/sites/apps.txt
      touch \$apps_txt
      if grep -qx '$app' \$apps_txt; then exit 0; fi
      if [ -n \"\$(tail -c1 \$apps_txt)\" ]; then echo >> \$apps_txt; fi
      echo '$app' >> \$apps_txt
    "
  echo "synced $app -> $BENCH:$APPS_ROOT/$app"
done
