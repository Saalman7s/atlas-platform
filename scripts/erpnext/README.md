# scripts/erpnext — ERPNext provisioner

Idempotent Node script that makes a bare ERPNext v16 site match the shape
`apps/smart-org`'s project-management integration needs: 7 Custom Fields, 5
Activity Types, 3 Webhooks (Project/Task/Timesheet → smart-org). No custom
Frappe app, no new npm dependency — plain `fetch`, Node ≥ 22.

Desired state lives in `desired.mjs`, separate from the runner (`provision.mjs`)
so card 12 (ledger → Timesheet) and future per-customer sites can reuse it.

## Run

```bash
node scripts/erpnext/provision.mjs --site <baseUrl> [--host <Host header>] \
  [--dry-run] [--webhook-url <url>] [--webhook-secret <s>] \
  [--env-file <path>] [--i-know-this-is-prod]
```

- `--dry-run` reports `create`/`update`/`ok`/`skip` per item and the final
  `N changes` line without writing anything.
- Without `--webhook-url`, the 3 webhooks are reported `skip` and not counted.
- `--env-file` defaults to `apps/smart-org/.env.local` if that file exists;
  values there only fill env vars not already set in the process environment.
  Secrets are never printed.

## Env vars

| Var | Use |
|---|---|
| `ERPNEXT_DEV_BASE_URL` | fallback for `--site` |
| `ERPNEXT_DEV_HOST` | fallback for `--host` (Host header, for dev sites behind a shared port) |
| `ERPNEXT_PROVISIONER_KEY` / `ERPNEXT_PROVISIONER_SECRET` | `Authorization: token k:s` |
| `ERPNEXT_WEBHOOK_SECRET` | fallback for `--webhook-secret` |

## Prod guard

If the target (`--site` or `--host`) contains `erp.aatilis.ir`, the script
refuses to run (exit 2) unless `--i-know-this-is-prod` is passed. That flag is
only for card 11, after Saeed's approval and a `bench backup` + ZFS snapshot.

## Errors

A connection failure, timeout (8s), or a `502`/`504` from ERPNext (expected
right after a container boot) prints `ERP در دسترس نیست` and exits 1 — never a
partial write.

## Self-test

```bash
node scripts/erpnext/provision.selftest.mjs
```

Runs an in-memory `node:http` fake of the ERPNext REST surface and calls the
provisioner's `run()` twice: first run must report `17 changes` (8 custom
fields + 1 Custom DocPerm + 5 activity types + 3 webhooks), second `0`. No
network and no real ERPNext required; this is what CI/local checks should
run instead of hitting a live site.

## Importing Atlas tasks (`import-atlas-tasks.mjs`, SMO-M60 card 18b)

One-time(ish) import of `docs/core/ops/tasks/atlas-tasks.json` (produced by
`extract-atlas-tasks.mjs`) into ERPNext: one Project per Atlas app, one Task
per open item under it.

```bash
node scripts/erpnext/import-atlas-tasks.mjs --site <baseUrl> [--host <h>] \
  --workspace-id <id> --file docs/core/ops/tasks/atlas-tasks.json \
  [--dry-run] [--i-know-this-is-prod] [--env-file <path>]
```

- Reuses `ErpClient`, `applyEnvFile`/env fallbacks and the `erp.aatilis.ir`
  prod guard from `provision.mjs`, and the apps.tsv loader from
  `extract-atlas-tasks.mjs` — same prod guard, same `--env-file` default
  (`apps/smart-org/.env.local`), same `ERPNEXT_PROVISIONER_KEY/SECRET` env vars.
- **Project** is matched by the `atlas_app` Custom Field, never by name —
  `Project.name` is an autoseries (`PROJ-####`) independent of
  `project_name`, so matching on the human title would duplicate the project
  the moment anyone edited it in the ERPNext UI. Missing ones are created as
  «پلتفرم اطلس — `<app label>`» with `atlas_app`, `atlas_workspace_id`,
  `status: Open`, and `company` read live from `Global Defaults.default_company`.
- **Task** is matched by exact `(project, subject)`. Missing ones are
  created with `status` (`Open`/`Working` from the source item),
  `description` (source markdown converted to simple HTML — paragraphs,
  bullet/ordered lists, inline `` `code` ``, `[text](url)` links, all other
  text HTML-escaped; `Task.description` is a Frappe "Text Editor" field that
  renders HTML, not markdown), `atlas_session_code` when present, and
  `atlas_unit: TECH`. `atlas_expected_output`/`atlas_target_value` are left
  empty — this import has no data for either.
- **Never updates or deletes** an existing Task or Project; a second run
  against the same site prints `created 0` everywhere.
- Prints per-app `created`/`existing` counts and a total line.

## Lab seed demo data (`lab-seed/`, SMO-M68)

`lab-seed/index.mjs` builds a deterministic, idempotent Persian demo dataset
(chart of accounts, tax, masters, ~280 accounting transactions, Frappe CRM
leads/deals, small flows) for the `erp-lab` evaluation sandbox, plus
`lab-seed/create-user.mjs` for the one `tech01@aatilis.ir` sandbox login.
Only a site/host containing `erp-lab` is accepted — no override flag.
Details, decisions and the "برای اجرای زنده بسنج" list: `lab-seed/README.md`.
Offline acceptance test: `node scripts/erpnext/lab-seed/selftest.mjs`.
