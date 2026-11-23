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

## The CI deploy key (CORE-M98 پیوست ۲ بند ۴)

CI (the gitea Actions runner on forge) does **not** get a normal ssh key.
It gets a separate ed25519 key, restricted at the `authorized_keys` level
with `restrict,from="10.0.0.13",command="/usr/local/sbin/atlas-deploy-ci"` on
every `auto_deploy: true` target host (today: `deploy-ci` user on
cloud-server; root on server01, for `pct exec` into LXC 101/kalapix) —
**never** a plain key that drops into a shell. The private key lives only as
the gitea secret `DEPLOY_SSH_KEY` on `atlas-programming/atlas-platform`
(`DEPLOY_KNOWN_HOSTS` alongside it); it is never committed, logged, or
printed. `etebar`/`bazaar` on the cooperative's `tavoni` are `auto_deploy:
false` (open-issue 11) and deliberately get no CI key at all.

- `scripts/deploy/atlas-deploy-ci` — the remote `command=` entry point.
  Reads `$SSH_ORIGINAL_COMMAND`, accepts only `load <app>` (docker load an
  image tar from stdin, then verifies the loaded image is **exactly**
  `registry.aatilis.ir/atlas/<app>:latest` — nothing else), `deploy <app>`
  (`atlas-deploy-app.sh <app> --target <t> --auto --local`), `check <app>`
  (same, `--dry-run`). `<app>` must be in that host's own allowlist — the
  `auto_deploy: true` targets whose `host:` in the installed
  `targets.yaml` copy matches that host's `/etc/atlas-deploy-ci/HOST` file.
  Everything else (unknown verb, wrong app, an interactive shell, extra
  tokens) is rejected and logged to syslog (`logger -t atlas-deploy-ci`) —
  never eval'd.
- `scripts/deploy/install-deploy-ci.sh [--dry-run]` — idempotent installer.
  Copies `deploy-app.sh`/`atlas-deploy-ci`/`targets.yaml` verbatim (the exact
  same file on every host, not a per-host rewrite) to
  `/usr/local/sbin/atlas-deploy-app.sh`, `/usr/local/sbin/atlas-deploy-ci`,
  `/etc/atlas-deploy-ci/targets.yaml`. Writes `/etc/atlas-deploy-ci/HOST`
  **once** (never overwrites an existing one, so a later manual fix on the
  box survives a re-run). Does not touch the `deploy-ci` user or any
  `authorized_keys` — that is a separate, manual, one-time step.
- `scripts/deploy/deploy-app.sh`'s new `--local` flag: for a copy of this
  script already running ON the target host (or, for `pct:<node>:<ctid>`,
  already on `<node>` itself), run every command directly instead of
  ssh-ing out to `T_HOST`. Without `--local`, behaviour is unchanged.
- `scripts/ci/deploy-built.sh <app> [<app> ...]` — runs on the CI runner
  itself once a green build has produced `registry.aatilis.ir/atlas/<app>:latest`
  locally there. For each app, for each `auto_deploy` target: `docker save
  … | ssh … load <app>` then `ssh … deploy <app>`, using `DEPLOY_SSH_KEY`/
  `DEPLOY_KNOWN_HOSTS` from the environment (gitea secrets). Non-zero exit
  if any app/target failed.
