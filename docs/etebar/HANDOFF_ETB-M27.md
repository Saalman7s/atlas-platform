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

## deploy ی بعدی (قالب)
1. `git archive <sha ی main> | gzip -1 | ssh forge-remote 'mkdir -p /data/src/etbm<N>-build && cd … && gunzip | tar -x'`
2. `docker build -f docker/prod/Dockerfile --network host --build-arg BASE_IMAGE_REGISTRY=docker.arvancloud.ir --build-arg NPM_REGISTRY=https://registry.npmjs.org/ --build-arg APT_MIRROR=http://mirror.arvancloud.ir --build-arg APP_NAME=etebar --label org.atlas.source-sha=<sha> -t atlas/etebar:etbm<N> .`
3. روی pve1: `ssh saeed@192.168.100.71 'sudo -n docker save atlas/etebar:etbm<N>' | pct exec 201 -- docker load`
4. بکاپ (`pg_restore -l` باید ۵۶ مدخل TABLE+SEQUENCE نشان دهد؛ `information_schema` فقط ۲۸ جدول می‌شمارد). بعد tag ی `rollback-etbm<N>`، بعد `tag :local` و `compose up -d etebar`، و در پایان تست دود بالا.
- forge با containerd snapshotter کار می‌کند. `docker images` آن‌جا digest ی manifest را نشان می‌دهد، نه image id. برای مقایسه، خط «exporting config» در لاگ build را ببین.

## باز
1. چک انتخابگر تاریخ دیده نشد: ماه پیش‌فرض، popup در ۳۷۵ و ذخیره و بازخوانی. سعید گفت منتظرش نمانیم و تست متوقف شد. چک ۱ و ۲ ی ETB-M25 سبز بودند. کار بعدی etebar طبق کارتابل PMO: انتخابگر لمسی چرخی در core (`WheelPicker` روی `react-mobile-picker`، از `shaback/frontend/components/common/clock-time-picker.tsx`).
2. هنوز با حساب واقعی روی prod دیده نشده‌اند: قفل‌های شاهکار و ثبت احوال، کارت ترازنامه، تقویم موبایل.
3. موارد ETB-M25 که به این نوبت مربوط نبودند، باز مانده‌اند: تایمر `docker builder prune` روی forge (منتظر سعید)، `Sheet side="left"` در `bottom-nav.tsx`، ستون روز ۱۳۰۹ و ۱۳۴۲ و مهاجرت شبک، وکیل‌یار و بازار طبق MIGRATION.md.
4. در درخت کاری `apps/etebar/docker/`، `apps/etebar/prisma/migrations` و `apps/etebar/lib/landing` فایل‌های بی‌صاحب و gitignore شده‌اند. در build نقشی ندارند. حذفشان را با سعید هماهنگ کن.
5. پوشه‌ی `/data/src/etbm25-build` روی forge دیگر لازم نیست.

## سنجش پایانی prod (حدود 01:00Z)
- `/` 200، `/login` 200، `/dashboard` 307، providers و csrf 200.
- image ی etbm27، healthy، restarts=0، ۰ خطا در لاگ ۳۰ دقیقه.
