# HANDOFF — ETB-M27: prod = main (۱۴۰۵/۰۹/۰۳)

> production روی `atlas/etebar:etbm27` است (= `:local`، image id `sha256:90d67e2a6b95…`) که از **main در `d04fa716`** ساخته شده است.
> - مسیر cherry-pick (`jobs/fa89259c/tmp/etbm25-src`) بازنشسته شد. **از این به بعد deploy فقط از main است.**
> - زمان زنده شدن: 00:30:07Z ی ۲۳ نوامبر (۰۴:۰۰ تهران، ۱۴۰۵/۰۹/۰۳).
> - migration نداشت. push نشد.

## انجام شد
| گام | نتیجه |
|---|---|
| ۱. diff پکیج‌ها | بستار وابستگی etebar: auth (۱ فایل، سازگار)، database (فقط اسکیمای اپ‌های دیگر)، s3/ui/persian-text/sms (فقط افزایشی)، بقیه یکسان. `docker/prod/Dockerfile` و `docker-compose.etebar-onprem.yml` یکسان. env تازه‌ای لازم نشد. جزئیات: `jobs/5db33d5c/tmp/step12.md` |
| ۲. migrationها | schema و ۴۰ migration ی etebar یکسان. `_prisma_migrations` ی prod: ۴۰ ردیف، ۰ pending. |
| ۳. تست dev (به خواست سعید سبک شد) | هم‌ارزی: round-trip ۴۴۱۹۵ و exports ۱۴۷۶۲، ۰ اختلاف. ورود ادمین؛ ۲۰ صفحه‌ی داشبورد در ۱۲۸۰ و ۳۷۵: 200، بی سرریز، console تمیز. `jobs/5db33d5c/tmp/tester/RESULT.md` |
| ۴. build | forge `/data/src/etbm27-build` (`git archive d04fa716`). build-arg ها از لاگ etbm25c آمدند. حدود ۹ دقیقه طول کشید. انتقال از راه pve1 حدود ۵۰ ثانیه. |
| ۵. deploy | بکاپ `/opt/atlas-stack/backup/etbm27-20261123T002928Z/` (dump ۶۸۶KB، compose و `.env`). تست دود: `/` و `/login` 200، `/dashboard` 307، API 401، `reset-sabt-lock` 401، providers و csrf 200، لاگ ۳ دقیقه تمیز، «No pending migrations». |

## rollback
- `docker tag atlas/etebar:rollback-etbm27 atlas/etebar:local && cd /opt/atlas-stack && sudo -n docker compose up -d etebar` ⇒ برمی‌گردد به etbm25c (`ed8239de61df`).

## deploy ی بعدی (از ۱۴۰۵/۰۹/۰۵، CORE-M107)
**دستی نه.** کد را در `main` ادغام و push کن ⇒ pipeline ی gitea خودش build (forge)، انتقال به LXC 201،
بکاپ DB، تگ rollback، `compose up`، migration (entrypoint) و health را می‌زند و در شکست به rollback برمی‌گردد.
مرجع: [`docs/core/docker/CI.md`](../core/docker/CI.md) §«deploy از pipeline». کارهای غیرخودکار:
- env ی تازه ⇒ `… | ssh atlas-ops-tavoni env-add etebar <KEY>` **پیش از** push (فقط افزودن از allowlist ی `deploy/env-allowlist.yaml`).
- تست دود (بالا) پس از سبز شدن run؛ وضعیت/لاگ: `ssh atlas-ops-tavoni status etebar` / `logs etebar 200`.
- روال قدیمی (git archive ⇒ build روی forge ⇒ `docker save` از pve1) فقط برای اضطرار با CORE؛ تاریخچه‌اش در گیت همین فایل.

## باز
1. چک انتخابگر تاریخ دیده نشد: ماه پیش‌فرض، popup در ۳۷۵ و ذخیره و بازخوانی. سعید گفت منتظرش نمانیم و تست متوقف شد. چک ۱ و ۲ ی ETB-M25 سبز بودند. کار بعدی etebar طبق کارتابل PMO: انتخابگر لمسی چرخی در core (`WheelPicker` روی `react-mobile-picker`، از `shaback/frontend/components/common/clock-time-picker.tsx`).
2. هنوز با حساب واقعی روی prod دیده نشده‌اند: قفل‌های شاهکار و ثبت احوال، کارت ترازنامه، تقویم موبایل.
3. موارد ETB-M25 که به این نوبت مربوط نبودند، باز مانده‌اند: تایمر `docker builder prune` روی forge (منتظر سعید)، `Sheet side="left"` در `bottom-nav.tsx`، ستون روز ۱۳۰۹ و ۱۳۴۲ و مهاجرت شبک، وکیل‌یار و بازار طبق MIGRATION.md.
4. در درخت کاری `apps/etebar/docker/`، `apps/etebar/prisma/migrations` و `apps/etebar/lib/landing` فایل‌های بی‌صاحب و gitignore شده‌اند. در build نقشی ندارند. حذفشان را با سعید هماهنگ کن.
5. پوشه‌ی `/data/src/etbm25-build` روی forge دیگر لازم نیست.

## سنجش پایانی prod (حدود 01:00Z)
- `/` 200، `/login` 200، `/dashboard` 307، providers و csrf 200.
- image ی etbm27، healthy، restarts=0، ۰ خطا در لاگ ۳۰ دقیقه.
