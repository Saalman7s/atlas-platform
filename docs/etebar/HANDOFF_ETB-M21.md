# HANDOFF — ETB-M21: نامزدهای انتخابات در لندینگ (۱۴۰۵/۰۸/۱۹)

> production روی `d386ce3c` = `400e6951` + cherry-pick ی `9d293c42` (فقط لندینگ؛ کامیت‌های barname/@atlas/ui ی main عمداً وارد نشد). ایمیج `atlas/etebar:etbm21` = `:local`. زنده ۰۸:۳۲ UTC (۱۲:۰۲ تهران). push نشد.

## انجام شد
| کار | وضع |
|---|---|
| بخش نامزدها | `9d293c42` — داده `apps/etebar/lib/landing/election-candidates.ts`، کامپوننت `apps/etebar/app/(landing)/components/election-candidates.tsx`، import در `(landing)/page.tsx` بعد از hero. فقط متن JSX |
| تست dev | `dea301c7` (wave-21.json + BROWSER_NOTES) — 390/1280 سبز، بی overflow و خطای console |
| deploy شانزدهم | بکاپ `/opt/atlas-stack/backup/etebar-deploy-etbm21-14050819/` (dump ۶۲۵KB، ۲۸ جدول؛ compose، `.env`). rollback: `docker tag atlas/etebar:rollback-etbm21 atlas/etebar:local` + `cd /opt/atlas-stack && sudo -n docker compose up -d --no-build --no-deps --force-recreate etebar`. migration نداشت. دود: `/` `/login` `/register/personnel/step-1` 200، `/dashboard/*` 307، API 401، healthy، نام‌ها در HTML |

## باز
1. **پس از انتخابات حذف شود:** دو فایل بالا + import در `page.tsx`، سپس deploy.
2. تصویر مرجع ردیف ۲ را «پاسر دامرودی» نوشته؛ «یاسر» (فهرست PMO) گذاشته شد — به PMO گزارش شد.
3. تله: pg_dump در prod با `-U atlas` (نه postgres — خروجی ۰ بایت بی خطا).
4. بازهای HANDOFF_ETB-M19 (جمالی، mobile-conflict، …) دست نخورد.
