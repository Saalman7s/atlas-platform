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
provisioner's `run()` twice: first run must report `15 changes`, second `0`.
No network and no real ERPNext required; this is what CI/local checks should
run instead of hitting a live site.
