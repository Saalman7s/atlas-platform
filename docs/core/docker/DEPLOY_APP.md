# `deploy-app.sh` — generic deploy with rollback/backup/health

`scripts/deploy/deploy-app.sh <app> [--target <name>] [--dry-run] [--no-pull] [--auto]`
`scripts/deploy/deploy-app.sh --list`

One script, driven by `deploy/targets.yaml`, for every real docker-compose
deploy target in this repo (today: payroll/ai-print/ai-print-api/aatilis-panel
on `cloud-server`, kalapix on office LXC 101 (`pct:server01:101` — CORE-M54;
**not** `forge-remote`, which card 06 wrote by mistake and card 06b
corrected), etebar/bazaar on the cooperative's `tavonigas-remote` LXC). Full
behaviour, field meanings, and why two apps named in CORE-M95 card 06
(smart-org, barbari) are **not** in `targets.yaml` are documented as comments
in the script header and in `deploy/targets.yaml` itself — read those before
adding a target, not just this file.

`--auto` is the flag a CI/cron wrapper passes for an unattended run (Saeed's
decision 4, CORE-M94, 1405/09/02: green CI auto-deploys to every target, prod
included — the healthcheck+auto-revert below is the safety net, not a human
gate). Against a target with `auto_deploy: false` in `targets.yaml` (today:
only the cooperative's etebar/bazaar, open-issue 11) it skips with a message
and exits 0; a plain run with no `--auto` always deploys regardless of that
field. `--target <name> --dry-run --auto`, run once per entry in
`targets.yaml`, is how to preview what a CI run would do fleet-wide without
touching anything — see that command's actual output for every target,
CORE-M95 card 06b's acceptance test.

Short version of what one run does: tag the running image as `:rollback` →
timestamped `pg_dump` + declared volumes (keeps 7) → pull (unless
`--no-pull`/`pull: false`) → `compose up -d` → health-check with a timeout →
on failure, auto-revert to `:rollback` and exit non-zero → on success,
`docker image prune -f` (dangling only).

`--dry-run` prints every command and only actually runs the read-only ones
(ssh reachability, image/service inspection, a `curl` against `health_url`),
so `--list` + `--dry-run` across every target is a safe way to sanity-check
the whole fleet without touching anything.

🔴 Hard-coded, not a flag: a live (non-dry-run) run against a target whose
`health_url` port is `3019` or `4033` is refused — those are on this org's
standing forbidden list for dev services. If a target genuinely needs one of
those ports, that's Saeed's call, not this script's.

For the on-prem targets (kalapix, etebar, bazaar), this script does **not**
build or transfer the image — that is still `deploy-kalapix-onprem.sh` /
`deploy-bazaar-onprem.sh`'s job (no reachable registry from those hosts).
Run the onprem script first, then `deploy-app.sh <app> --no-pull` for
backup/migrate/up/health/rollback.

⚠️ **Health quality, surveyed for card 06b:** every Next.js app's
`/api/health` (payroll, ai-print, aatilis-panel, etebar, bazaar, and
kalapix's own frontend) is a static `{status:'ok'}` with no DB check — a 200
there does not mean the app is actually serving. Only `ai-print-api`'s
`/api/v1/health/ready` genuinely checks DB+redis+storage, which is why its
`health_url` points there instead of `/live`. Building a DB-aware
`/api/health` for the Next apps is real follow-up work, out of this card's
paths.
