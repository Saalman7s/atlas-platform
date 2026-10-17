# CRM demo — requests to PMO / Saeed (from `CRM-M1`, 1405/07/25)

> Mr. Erfanian (۰۴) agreed on 1405/07/25 that these go to PMO. Branch `bazaar/crm-demo` on `shared`.

## 1. Inbound LAN access to the demo (server admin, root)

- The CRM demo runs persistently on CT 103 (`192.168.2.11`) as a `systemd --user` service of
  `tech01`, port **4101**, bound to `0.0.0.0` (see `PACK.md` → "Persistent demo service").
- Mr. Erfanian cannot reach `http://192.168.2.11:4101` or SSH-tunnel to it from his laptop
  (`tech01` has no `authorized_keys`). Requested: allow office-LAN inbound to `192.168.2.11:4101`,
  or publish it under a stable internal name through the host's reverse proxy.
- Not done instead, deliberately: a public internet tunnel (ngrok/cloudflared) — it would expose a
  dev instance with the seed's default credentials and bypass the per-uid network boundary.

## 2. Architecture decision — standalone CRM (Saeed)

- Direction from Mr. Erfanian, 1405/07/25: «در نهایت crm قابلیت اتصال و کار با بازار را داشته باشد
  ولی بصورت جدا هم قابل استفاده باشد بنابراین ادغام با بازار فعلا منتفی است».
- This conflicts with `AGENTS.md`: «New customer-facing surfaces become **tenants of an existing
  app**, not new apps» (Saeed, 1405/07/18, after the `onboarding-uzify` split). Needs Saeed's
  ruling: (a) new app `apps/crm` via `docs/core/playbook/NEW_APP.md`, (b) a CRM module that stays in
  bazaar but runs as its own tenant/entry, or (c) another shape.
- Until ruled: the demo shell stays on this branch, not merged into `main`. It is portable —
  all data comes from `customers/demo-data.ts` through `customers/hooks/`.
