# vakil-yar / prod-wiring — git-tracked production service + origin health probe

spec: [`../../deployment/PVE1_DEPLOY.md`](../../deployment/PVE1_DEPLOY.md) (§۴-۱، §۶، §۷، §۱۰)
copy reference: `docker-compose.prod.yml` → `mizban:` service. `ledger.sh best` has no row for
`deploy`/`monitoring`, so this reference was verified by reading, not taken from the ledger.
parallel sessions: ۲ (paths are disjoint). Commit prefix: per card.

مبدأ این pack تصمیم سعید در §۱۰ spec است: مونیتورینگ با تاریخچه، و بیرون‌آوردن از
زیرساخت قرضی. **نیمهٔ میزبانِ هر دو کار بیرون این مخزن است** (`aatilis_ops`، خط «سرور
دفتر»): کجا Uptime Kuma بچرخد، هشدار کجا برود، و سرور مقصد چه باشد. این pack فقط آن
نیمه‌ای را دارد که در گیت این مخزن می‌نشیند.

| # | paths | agent | status | commit |
|---|---|---|---|---|
| [۱](./cards/01.md) | `docker-compose.prod.yml`, `.env.production.example` | impl-build | ⬜ | |
| [۲](./cards/02.md) | `scripts/ops/check-origin.sh`, `docs/vakil-yar/deployment/PVE1_DEPLOY.md` | impl-build | ⬜ | |

> ⚠️ کارت ۲ به `docs/vakil-yar/deployment/PVE1_DEPLOY.md` فقط **append** می‌کند (§۹ تازه).
> §۷ و §۱۰ آن سند دست‌نخورده می‌مانند.
