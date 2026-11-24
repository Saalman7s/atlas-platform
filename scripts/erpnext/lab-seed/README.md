# scripts/erpnext/lab-seed — erp-lab Persian demo data (SMO-M68)

Builds a deterministic, idempotent demo dataset (Iranian chart of accounts,
tax templates, masters, ~280 accounting transactions, Frappe CRM leads/deals,
and a handful of smaller flows) for the `erp-lab` sandbox so tech01 can
evaluate ERPNext v16 + Frappe CRM as a replacement accounting/CRM backend.
This card is code + an offline selftest only — running it against a live
`erp-lab` site is the next card.

## Run

```bash
node scripts/erpnext/lab-seed/index.mjs --dry-run [--seed <n>] [--until <YYYY-MM-DD>] [--only <section,...>]
node scripts/erpnext/lab-seed/index.mjs --site <baseUrl> [--host <h>] [--seed <n>] [--until <d>] [--only <s,...>] [--env-file <path>]
node scripts/erpnext/lab-seed/create-user.mjs --site <baseUrl> [--host <h>] [--public-url <url>] [--rotate] [--env-file <path>]
node scripts/erpnext/lab-seed/selftest.mjs
```

- `--dry-run` builds the whole plan in memory and prints per-section counts
  plus a balance report (every Journal Entry balances, every invoice's VAT
  matches its own line items) — no network at all.
- `--seed` (default 1) drives a mulberry32 PRNG; same seed -> byte-identical
  plan, so a second real run against the same site is a no-op (everything is
  looked up by a stable key before being created).
- `--until` (default `2026-11-24`, per the card) caps how far into fiscal
  year 1405 (2026-03-21 .. 2027-03-20) recurring Journal Entries spread.
- `--only setup,coa,...` builds (in memory) every section up to the
  furthest one named, but only *applies* the ones named — so `--only crm`
  can refer to `plan.masters` without re-writing it.
- Env vars: `ERP_LAB_URL`, `ERP_LAB_API_KEY`, `ERP_LAB_API_SECRET`,
  `--env-file` (default `~/.config/erp-lab/erp-lab.env`).

## Prod guard

Only a `--site`/`--host` whose text contains `erp-lab` is accepted — unlike
`provision.mjs` there is **no override flag**: `erp.aatilis.ir` and any
`erp-dev` host both exit 2 unconditionally, in `--dry-run` too.

## Layout

- `rng.mjs` — mulberry32 PRNG + small deterministic helpers (`randInt`,
  `pick`, `shuffle`, `roundRial`).
- `jalali.mjs` — Gregorian -> Jalali display conversion (Node's built-in
  `Intl` Persian calendar; verified against the card's two fixed points)
  and the fixed FY1405 window.
- `fake-data.mjs` — static pools of made-up Persian names/companies/cities
  and fake-mobile/national-id/economic-id generators. No real data.
- `apply-helpers.mjs` — shared idempotent ensure/submit helpers for
  sections' `apply()`, built on `provision.mjs`'s `ErpClient`.
- `plan.mjs` — orchestrates the seven sections in a fixed order into one
  plan; `buildPlan({ seed, until, only })` is the single entry point
  selftest and index.mjs both use.
- `sections/00-setup.mjs` .. `06-misc.mjs` — one module per section (see
  below), each exporting a pure `build(ctx, plan)` and a network `apply()`.
- `create-user.mjs` — the `tech01@aatilis.ir` sandbox user (see below).
- `selftest.mjs` — the offline acceptance test.

## Decisions written down because they had to be written somewhere

- **Chart of accounts roots stay English, groups and leaves go Persian**
  (`sections/01-coa.mjs` header comment). The five ERPNext standard roots
  (Application of Funds (Assets), Source of Funds (Liabilities), Equity,
  Income, Expenses) are left alone; every account the card actually lists
  is added as a Persian group/leaf under them and wired up as the
  company's default accounts.
- **VAT modelled as two rows**: 9% ارزش افزوده + 1% عوارض on separate
  accounts, matching the card's "۹٪+۱٪" wording (`sections/02-tax.mjs`).
- **Section 4's "بخشی از Sales Order/Purchase Receipt" is a `via` tag**,
  not a full intermediate document for every invoice — building a complete
  order/receipt chain for all ~130 invoices would roughly triple that
  section for no change to what this card's selftest checks (balance +
  counts). The one place the card is explicit about needing a *full* chain
  — the >=8 Won CRM deals — gets the real chain in `sections/05-crm.mjs`.
- **`apply()` for sections 0–3 (setup/coa/tax/masters) is real** (idempotent
  lookup-then-create against `ErpClient`, same pattern as `provision.mjs`).
  **`apply()` for sections 4–6 (accounting/crm/misc) is a documented stub**
  that reports what it would do — these three sections span a dozen-plus
  ERPNext/Frappe-CRM doctypes each, and this card is explicitly "code +
  offline test; live run is a later card" — writing 400+ lines of REST
  payloads nobody can check against a real site yet is worse than writing
  them once, against erp-lab, when that card starts. The `build()` plans
  behind the stubs (and their selftest coverage) are complete either way.

## برای اجرای زنده بسنج (cannot be verified offline — check against erp-lab)

- Whether the Standard CoA the setup wizard creates actually names its
  roots exactly `Application Of Funds (Assets)` / `Source Of Funds
  (Liabilities)` in a fresh v16 site (used as `parent_account` in
  `sections/01-coa.mjs`'s `apply()`).
- Whether `Sales`/`Purchase Taxes and Charges Template.taxes` child rows
  accept `charge_type: 'On Net Total'` with per-row accounts the way
  `sections/02-tax.mjs`'s `apply()` assumes, and whether an `Item Tax
  Template` row's `tax_type` must itself be an Account (used as modelled).
- Whether HRMS is installed on erp-lab — `create-user.mjs` only adds "HR
  Manager" to the new user if that Role exists; `sections/06-misc.mjs`
  never builds a Salary Structure (only `Employee` docs), per the card's
  "اگر hrms نصب نیست فقط Employee ها".
- Frappe CRM's doctype/field names (`CRM Lead`, `CRM Deal`,
  `CRM Organization`, `FCRM Note`, `CRM Call Log`, `CRM Task`, `CRM Lead
  Status`, `CRM Deal Status`) were read from a shallow clone of frappe/crm
  pinned to the v16-matching tag, not guessed — see the header comment in
  `sections/05-crm.mjs` for the specifics (default statuses, the
  `convert_to_deal(lead, if_converted="Return Existing")` idempotent-retry
  call, and that CRM reuses ERPNext's own "Sales Manager"/"Sales User"
  roles rather than defining its own). Still unverified live: whether
  `CRM Lead Source`/`CRM Industry` accept arbitrary Persian values via
  plain REST create the way `apply()` assumes.
- Whether the >=8 Won-deal chain (Quotation -> Sales Order -> Delivery
  Note -> Sales Invoice -> Payment) can be created through Frappe CRM's own
  ERPNext integration (if "CRM Settings" exposes one on this site) or has
  to be built directly against ERPNext's REST API with a manual link/remark
  back on the Deal — the card allows either, but which one applies here is
  unknown until erp-lab exists.
- Fake national/economic IDs (`fake-data.mjs`) do not pass any real Iranian
  checksum algorithm — deliberately, since this is sandbox data — but if
  ERPNext/a Persian app validates `tax_id` format on save, that validation
  has never been exercised against a real site.

## `create-user.mjs`

Creates (or, with `--rotate`, resets) one System User `tech01@aatilis.ir`
with every role the card lists (`ROLES` in `create-user.mjs`), skipping any
role whose `Role` doctype doesn't exist on the target site rather than
failing the whole run. The random password (`crypto.randomBytes(20)`,
>=20 chars) is set via `new_password` on the `User` doc and is **never**
printed, logged, or passed as a CLI argument — it is written once into
`~/داده/erpnext-sandbox-tech01.md` (mode 0600, directory created 0700 if
missing) and nowhere else. If the user and the file both already exist and
`--rotate` was not passed, the script does nothing and prints `ok`.
