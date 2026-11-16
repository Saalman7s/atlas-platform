## ETB-03b — نام «تعاونی گاز»: `apps/etebar` ← `apps/تعاونی-گاز`
`agent:` impl-build · `commit:` `refactor(تعاونی-گاز):` · موج ۱ب (پس از بستن موج ۱؛ تأیید سعید ۱۴۰۵/۰۸/۲۵)
`paths:` `apps/etebar/**` ← `apps/تعاونی-گاز/**` (`git mv`) · `docker/dev/{Dockerfile,entrypoint.sh}` · `docker-compose.dev.yml` (بلوک `etebar`) · `scripts/deploy/turbo-deploy.sh` · `package.json` ریشه (`dev:etebar`، `build:etebar`) · `.claude/launch.json` · `.gitignore` · `pnpm-lock.yaml` · ارجاع‌های اجرایی در `apps/تعاونی-گاز/scripts/**/*.mjs` و `packages/core/{og,persian-date}/scripts/*.mjs`
`spec:` `../../MODULES.md` §ج «نام‌گذاری» (جدول سنجش ابزار) · `../PILOT_ETEBAR.md` §۱ و §۳ موج ۱ب

سنجیده (۱۴۰۵/۰۸/۲۵): پوشه و نام پکیج فارسی با pnpm، `turbo run`/`turbo prune` و `next build` کار می‌کند. نام سرویس compose، `container_name` و تگ ایمیج docker نام فارسی را **رد می‌کنند**. `docker/dev/Dockerfile` (`ARG APP_NAME=etebar`) و `docker/dev/entrypoint.sh` (`/app/apps/$APP_NAME`، شرط `"$APP_NAME" = "etebar"`) نام سرویس و مسیر پوشه را یکی گرفته‌اند. ۱۲ فایل اجرایی و ~۱۹۰ سند به `apps/etebar` اشاره می‌کنند؛ بیشترِ ارجاع‌های داخل کد اپ‌های دیگر فقط کامنت «کپی از …» هستند.

`must:`
- `git mv apps/etebar apps/تعاونی-گاز`. نام پکیج `@atlas/etebar` ← `تعاونی-گاز` (یا `@atlas/تعاونی-گاز`؛ هرکدام که `pnpm --filter` و `turbo prune` در همین کارت سبز شد، در `outcome:` بنویس).
- **بی‌تغییر بمانند:** نام سرویس compose `etebar`، `container_name: atlas-etebar-dev`، تگ ایمیج، `etebar_db`، همه‌ی `ETEBAR_*`، `@prisma/etebar-client`، `packages/core/database/prisma/etebar/`، کد دفتر `ETB` و پوشه‌ی `docs/etebar/`.
- `ARG APP_DIR` (پیش‌فرض = `APP_NAME`) به `docker/dev/Dockerfile` اضافه شود و `entrypoint.sh` برای مسیر از `APP_DIR` استفاده کند. شرط‌های `"$APP_NAME" = "etebar"` دست نخورند. در compose فقط `APP_DIR: تعاونی-گاز` اضافه شود. اپ‌های دیگر بی‌تغییر کار کنند.
- `scripts/deploy/turbo-deploy.sh`: الگوی `^apps/etebar/` ← `^apps/تعاونی-گاز/`.
- `pnpm install` روی میزبان (نه داخل کانتینر) برای `pnpm-lock.yaml`.
- کامنت‌های «کپی از `apps/etebar/…`» در اپ‌های دیگر و اسناد را **در این کارت دست نزن** (کارت chore جدا، پس از سبز شدن این کارت).
- `docker/prod/Dockerfile` ی اپ و مسیر استقرار روی سرور تعاونی (`etebar-onprem`) مال CORE است: فقط فهرست تغییر لازم را در `outcome:` بنویس و خودت نزن.
- بی deploy. dev فقط با `docker compose -f docker-compose.dev.yml up -d --build etebar` و در پایان `stop etebar`.

`test:`
```bash
cd /home/saeed/projects/atlas-platform
test ! -e apps/etebar && test -d "apps/تعاونی-گاز" && echo moved
cd "apps/تعاونی-گاز" && ../../node_modules/.bin/tsc --noEmit; echo "tsc=$?"; cd ../..
git grep -l "apps/etebar" -- '*.yml' '*.yaml' '*Dockerfile*' '*.sh' '*.json' '*.mjs' scripts .gitignore | grep -v pnpm-lock   # باید خالی
docker compose -f docker-compose.dev.yml up -d --build etebar && sleep 60 && curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3002/   # 200
docker compose -f docker-compose.dev.yml stop etebar
```
پاس = `moved`، `tsc=0`، grep خالی، `200`. پورت را از compose بخوان، اگر 3002 نبود. برگشت: `git revert` همین کامیت.

`outcome:` ≤۶ خط: نام نهایی پکیج، فهرست تغییرهای لازم برای CORE (prod Dockerfile و مسیر روی سرور تعاونی)، و خروجی test.
