# PACK — core / باگ خودتصادمی `ledger.sh claim`

> spec: [`IMPLEMENTATION_MANAGEMENT.md`](../../ops/IMPLEMENTATION_MANAGEMENT.md) §۲-۰ · ابزار: [`scripts/ops/ledger.sh`](../../../../scripts/ops/ledger.sh)
> نشست: `CORE-M4` — مدیر — زیرساخت

**چرا این pack و نه کارت ۱۵ پک `ledger/`:** آن فاز در ۱۴۰۵/۰۷/۱۶ (2026-10-07) صریح بسته
شد («فاز بسته است؛ کارت ۱۵ وجود ندارد») و §۴-۵ بازکردن pack بسته را منع می‌کند. این نقص
**بعد** از بسته‌شدن، در ۱۴۰۵/۰۷/۱۸ (2026-10-10)، توسط نشست `AAT-M1` اندازه‌گیری شد.

| کارت | مسیرها | agent | وضعیت | کامیت |
|---|---|---|---|---|
| [۱](./cards/01.md) | `scripts/ops/ledger.sh` | impl-build | ✅ | 73e82d40 |
