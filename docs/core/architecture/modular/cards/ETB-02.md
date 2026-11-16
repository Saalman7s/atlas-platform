## ETB-02 — زیبال etebar روی `@aatilis/zibal`
`agent:` impl-feature · `commit:` `refactor(etebar):` · موج ۰
`paths:` `packages/aatilis/zibal/src/index.ts` · `apps/etebar/lib/zibal.ts` · `apps/etebar/package.json` · `apps/etebar/next.config.ts` · `apps/etebar/tsconfig.json`
`spec:` `../../MODULES.md` §۰ (ردیف درگاه) · `docs/core/AGENT_TEMPLATE.md` قانون ۱۴

سنجیده (۱۴۰۵/۰۸/۲۵): `@aatilis/zibal` (مصرف‌کننده: aatilis-panel) `requestZibalPayment` و `verifyZibalPayment` دارد؛ کپی etebar (`apps/etebar/lib/zibal.ts`، ۱۵۸ خط) همان دو را + `inquiryZibalPayment` + بازصادرات `getZibalStatusMessage` از `./zibal-status` دارد. مصرف‌کننده‌ها: `lib/shares/zibal-reconcile.ts` (+ spec)، `app/api/shares/purchase/route.ts`، `app/api/shares/payment-callback/route.ts`.

`must:`
- اول دو پیاده‌سازی را خط‌به‌خط مقایسه کن. هر تفاوت رفتاری (فیلد اضافه، env merchant، timeout، نگاشت خطا) را **در پکیج** عمومی کن، با پیش‌فرضی که aatilis-panel را عوض نکند. `inquiryZibalPayment` و تایپش به پکیج اضافه شود.
- `apps/etebar/lib/zibal.ts` پوشش نازک شود: بازصادرات از `@aatilis/zibal` + `getZibalStatusMessage` (پیام فارسی مختص etebar در `zibal-status.ts` می‌ماند). **نام و امضای صادرشده عوض نشود** — سه مصرف‌کننده دست نخورند.
- سه جای مصرف‌کننده‌ی پکیج (FEATURE_PACKAGES §۲): `package.json` (`workspace:*`)، `transpilePackages`، `paths`.
- اگر merchant/env دو اپ ناسازگار بود و عمومی‌کردن ممکن نشد، کارت را نیمه رها کن و دلیل را در `outcome:` بنویس — هدف حذف کپی است، نه بازطراحی درگاه.

`test:`
```bash
cd /home/saeed/projects/atlas-platform/apps/etebar && ../../node_modules/.bin/tsc --noEmit; echo "etebar=$?"
cd ../aatilis-panel && ../../node_modules/.bin/tsc --noEmit; echo "panel=$?"
cd ../etebar && node_modules/.bin/vitest run lib/shares/zibal-reconcile.spec.ts
grep -c "fetch(" /home/saeed/projects/atlas-platform/apps/etebar/lib/zibal.ts   # باید ۰
```
پاس = هر دو tsc صفر، spec سبز، `fetch(` در کپی etebar صفر. جریان زنده‌ی خرید سهام در تست موج (`impl-tester`) سنجیده می‌شود، نه در این کارت.

`outcome:` ≤۵ خط: تفاوت‌هایی که عمومی شد، خروجی tsc و spec.
