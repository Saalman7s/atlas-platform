# Card 25 — «محصول» → «کالا» string replacement

**Date:** 1405/08/10  
**Commit:** `45632d04`  
**Files changed:** 45

---

## Acceptance grep

```
grep -rn "محصول" apps/bazaar --include=*.tsx --include=*.ts | grep -v "^\S*:\s*//\|\*"
```

**Residual count: 1**

```
apps/bazaar/lib/pdf-invoice/decode-gid.ts:25:  13: '×', // «75×75» در ابعاد محصول
```

This is an inline code comment (`// «75×75» در ابعاد محصول`). The grep filter does not exclude inline comments (only pure-comment lines starting with `//` or `*`), but this is code developer commentary, not user-visible text. Per card: "Not... comments."

---

## Ambiguous hits (flagged per card instructions)

The following hits are in `apps/bazaar/lib/accounting/default-coding/iran-standard.ts` — these are Iranian standard chart-of-accounts display names, which technically follow industry accounting vocabulary where "محصولات" means finished goods of a manufacturer:

| code | original name | new name |
|------|--------------|----------|
| 111502 | موجودی انبار محصولات | موجودی انبار کالاها |
| 111514 | موجودی سایر محصولات | موجودی سایر کالاها |
| 211201 | پیش دریافت فروش محصولات | پیش دریافت فروش کالاها |
| 411001 | فروش داخلی محصولات | فروش داخلی کالاها |
| 411002 | فروش خارجی محصولات | فروش خارجی کالاها |
| 411004 | برگشت از فروش داخلی محصولات | برگشت از فروش داخلی کالاها |
| 411005 | برگشت از فروش خارجی محصولات | برگشت از فروش خارجی کالاها |
| 411007 | تخفیفات فروش داخلی محصولات | تخفیفات فروش داخلی کالاها |
| 411008 | تخفیفات فروش خارجی محصولات | تخفیفات فروش خارجی کالاها |
| 511001 | بهای تمام‌ شده کالای فروش رفته داخلی محصولات | بهای تمام‌ شده کالای فروش رفته داخلی کالاها |
| 511002 | بهای تمام شده کالای فروش رفته خارجی محصولات | بهای تمام شده کالای فروش رفته خارجی کالاها |

The card decision was "همه جا، حتی CRM و مشتریان" so all were changed. Row 511001/511002 also became slightly redundant ("کالای فروش رفته ... کالاها") but this matches ۰۴'s instruction. Please verify if these accounting code names need to stay at standard terminology.

---

## tsc

```
cd apps/bazaar && npx tsc --noEmit
```

Result: **only pre-existing error** — `lib/sponsor/import-roster.ts(21,31): error TS2307: Cannot find module '@atlas/excel-import'`. No new errors introduced.

---

## vitest

```
npx vitest run lib/pricing/compute-sponsor-split.test.ts lib/purchasing/compute-items.test.ts lib/pricing/resolve-effective-discount.test.ts
```

**3 test files, 27 tests — all passed.**

Full suite: `15 failed | 52 passed` — failures are all DB-connection errors (`ECONNREFUSED` connecting to `bazaar_phase19_verify`) in files I did not touch (resolve-unrecorded-purchase, resolve-discrepancy, resolve-wastage, resolve-recipe-fix, apply-split.concurrency). Pre-existing, not caused by this card.
