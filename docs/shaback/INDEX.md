# شبک (Shaback) — فهرست مستندات

> پلتفرم مدیریت و انتشار محتوا در شبکه‌های اجتماعی ایرانی (ایتا، بله، روبیکا، …).
> **فرانت** از مخزن `/home/saeed/projects/shaback` به `apps/shaback` می‌آید و ماژول‌های برجسته‌اش
> پکیج هستهٔ پلتفرم می‌شوند. **backend پایتون همان‌جا می‌ماند** (D1).

## ⚠️ پیش از هر کاری

1. **فایل فاز خودت را باز کن و بخش «۰ — اول از کاربر بپرس» را با `AskUserQuestion` اجرا کن.** بدون جواب کد نزن.
2. [`PLAN.md`](./PLAN.md) §۵ (تله‌ها) و §۶ (قواعد نشست) را بخوان — هر دو کوتاه‌اند.
3. وضعیت را از [`ROADMAP.md`](./ROADMAP.md) بخوان، نه از گزارش نشست قبلی ([ت۱ PITFALLS](../core/playbook/PITFALLS.md)).
4. فاز A رفتار را عوض نمی‌کند (D10). اگر چیزی «بهتر» به‌نظر رسید، در گزارش پیشنهاد بده، اجرا نکن.

## 🗺️ نقشه

| سند | برای |
|---|---|
| [`PLAN.md`](./PLAN.md) | تصمیم‌های D1–D11، اندازهٔ مبدأ، مرجع کپی، تله‌های T1–T14، قواعد نشست |
| [`ROADMAP.md`](./ROADMAP.md) | 🔴 وضعیت فازها |
| [`COVERAGE.md`](./COVERAGE.md) | ۱۰۵ مسیر + سطوح غیرمسیری — معیار «هیچ‌چیز گم نشد» |
| [`PACKAGES.md`](./PACKAGES.md) | کاتالوگ پکیج‌های `@atlas/*` استخراجی و ترتیبشان |
| [`PORT_LOG.md`](./PORT_LOG.md) | باگ‌فیکس‌های فرانت قدیم بعد از baseline |
| [`phases/`](./phases/) | یک فایل به‌ازای هر فاز — کارت اجرایی |
| [`RECONCILE.md`](./RECONCILE.md) | 🔴 آشتی پلن با واقعیت ۱۴۰۵/۰۷/۰۸ — baseline، فریز، و تصمیم‌های کهنه |
| [`tasks/<phase>/`](./tasks/) | **قالب جاری**: `PACK.md` + یک فایل به‌ازای هر کارت. `phases/` منبع است، `tasks/` چیزی است که dispatch می‌شود |
| [`legacy-specs/`](./legacy-specs/) | مستندات صفحات فرانت اصلی — فازهای A3، A5، A6 از اینجا بازسازی می‌کنند |

## 🏛️ معماری مشترک (برای همهٔ اپ‌ها، نه فقط شبک)

| سند | موضوع |
|---|---|
| [`FEATURE_PACKAGES.md`](../core/architecture/FEATURE_PACKAGES.md) | لایهٔ `packages/features` — adapter · slot · labels · capabilities |
| [`METRONIC_SYNC.md`](../core/architecture/METRONIC_SYNC.md) | نگهداری Metronic با sync + codemod + patch |
| [`API_CONTRACTS.md`](../core/architecture/API_CONTRACTS.md) | OpenAPI + کلاینت تولیدی |
| [`MOBILE.md`](../core/architecture/MOBILE.md) | Expo white-label برای همهٔ اپ‌ها · iOS با PWA (۱۴۰۵/۰۷/۱۸) |

## 🔗 مخزن مبدأ

| مسیر | محتوا |
|---|---|
| `/home/saeed/projects/shaback/frontend` | مبدأ فاز A — بعد از baseline فقط باگ‌فیکس |
| `/home/saeed/projects/shaback/backend` | FastAPI — API روی `:8000`، spec روی `/openapi.json` |
| `/home/saeed/projects/shaback/docs` | مستندات محصول، یکپارچه‌سازی‌ها (`integrations/{eitaa,bale,rubika,…}`)، `tasks/ROADMAP.md` محصول |

---

**آخرین به‌روزرسانی:** ۱۴۰۵/۰۶/۲۲
