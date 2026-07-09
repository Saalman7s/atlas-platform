# Scripts

اسکریپت‌های کمکی برای build، دیپلوی، بک‌آپ و توسعه‌ی Atlas Platform — دسته‌بندی‌شده بر اساس کاربرد.

```
scripts/
├── deploy/    build و استقرار production
├── backup/    بک‌آپ/ریستور دیتابیس
└── dev/       ابزار روزمره‌ی توسعه (dev containers)
```

همه از ریشه‌ی مونوریپو اجرا می‌شوند (`./scripts/<folder>/<script>.sh ...`) مگر اینکه خلاف آن گفته شده باشد.

## deploy/

| اسکریپت | کاربرد |
|---|---|
| [`turbo-build.sh`](./deploy/turbo-build.sh) | Build ایمیج داکر با `docker buildx bake` (`docker/docker-bake.hcl`). `./scripts/deploy/turbo-build.sh <etebar\|payroll\|ai-print\|ai-print-api\|mizban\|all> [--push]` — ⚠️ برخلاف `build-and-push.sh` قدیمی که همیشه پوش می‌کرد، اینجا بدون فلگ `--push` فقط **build لوکال** انجام می‌شود و به رجیستری پوش نمی‌شود؛ برای پوش باید صریحاً `--push` را به‌عنوان آرگومان دوم بدهید. |
| [`turbo-deploy.sh`](./deploy/turbo-deploy.sh) | دیپلوی انتخابی روی سرور production بر اساس `git diff` (فقط سرویس‌های تغییرکرده را pull/restart می‌کند) |
| [`turbo-rollback.sh`](./deploy/turbo-rollback.sh) | بازگردانی یک سرویس به یک tag/commit مشخص |
| [`deploy.sh`](./deploy/deploy.sh) | ارکستراتور اصلی دیپلوی: per-app از طریق Compose profiles (`pull` → `migrate` → `up`). `./scripts/deploy/deploy.sh <etebar\|payroll\|ai-print\|ai-print-api\|mizban\|all> [pull\|migrate\|up\|all\|reset-seed]` |
| [`clear-nginx-cache.sh`](./deploy/clear-nginx-cache.sh) | پاک کردن cache نسخه پروکسی nginx + cache سرور Next.js (فقط production) |
| [`setup-cron.sh`](./deploy/setup-cron.sh) | نصب یک‌بارمصرف cron job روزانه برای `backup/backup-postgres.sh` روی سرور production |

## backup/

| اسکریپت | کاربرد |
|---|---|
| [`backup-postgres.sh`](./backup/backup-postgres.sh) | بک‌آپ شبانه‌ی همه‌ی دیتابیس‌های stack مشترک (`etebar_db`, `payroll_db`, `aip_db`, `mizban_db`) به MinIO. از طریق `deploy/setup-cron.sh` زمان‌بندی می‌شود. |
| [`mizban-backup.sh`](./backup/mizban-backup.sh) | بک‌آپ محلی فقط `mizban_db` به یک فایل `.sql.gz` — داخل کانتینر `mizban-backup` (هم در profile `mizban` در `docker-compose.prod.yml`، هم در deploy-kit مستقل) اجرا می‌شود |
| [`mizban-restore.sh`](./backup/mizban-restore.sh) | بازگردانی `mizban_db` از یک فایل بک‌آپ محلی. `./scripts/backup/mizban-restore.sh <path-to.sql.gz>` |

## dev/

| اسکریپت | کاربرد |
|---|---|
| [`fix-prisma-cache.sh`](./dev/fix-prisma-cache.sh) | پاک کردن `.next` cache + regenerate کردن Prisma client + restart کانتینر، برای هر اپ در dev یا prod. `-a <app> -e <dev\|prod>` |
| [`seed-org-units-etebar.sh`](./dev/seed-org-units-etebar.sh) | **فقط etebar** — seed کردن نمودار سازمانی (`OrganizationalUnit`، مدل مخصوص etebar) از `packages/core/database/prisma/etebar/seeds/organizational-units.json` |
| [`reset-and-seed-etebar.sh`](./dev/reset-and-seed-etebar.sh) | **فقط etebar** — truncate و re-seed دیتای دمو (لیست جدول‌ها مخصوص مدل داده‌ی etebar است، برای اپ دیگری قابل استفاده مجدد نیست) |
| [`set-npm-registry.sh`](./dev/set-npm-registry.sh) | تغییر رجیستری npm/pnpm در **همه‌ی جاهایی که هاردکد شده** با یک دستور — `./scripts/dev/set-npm-registry.sh <url>`. جزئیات در بخش پایین. |

## رجیستری npm — یک جای واحد برای تغییر

آدرس رجیستری npm/pnpm در ۶ فایل جدا هاردکد بود (`.npmrc` ریشه، `docker/.npmrc`، `docker/docker-bake.hcl`، و ARG پیش‌فرض در هر سه Dockerfile) و بعضاً با هم ناسازگار (مثلاً `docker/core/Dockerfile` اصلاً build-arg را نمی‌خواند و همیشه یک IP هاردکد را صدا می‌زد، مستقل از بقیه). اگر بین شبکه‌هایی جابه‌جا می‌شوید که IP رجیستری Nexus داخلی فرق می‌کند (یا گاهی فقط به npmjs.org عمومی دسترسی دارید)، به‌جای ویرایش دستی هر فایل:

```bash
./scripts/dev/set-npm-registry.sh http://<ip-نکسوس-شما>:8081/repository/npm/
# یا وقتی Nexus در دسترس نیست:
./scripts/dev/set-npm-registry.sh https://registry.npmjs.org/
```

این هر ۶ فایل را همزمان آپدیت می‌کند. علاوه بر این، در هر سه Dockerfile یک `ENV npm_config_registry=${NPM_REGISTRY}` هم اضافه شده — این یعنی حتی دستوراتی که در Dockerfile فلگ `--registry` را صریحاً پاس نمی‌دهند (مثل `npx prisma generate`, `pnpm build`) هم دیگر به مقدار قدیمیِ باقی‌مانده در `docker/.npmrc` برنمی‌گردند، بلکه همان مقدار `NPM_REGISTRY` را می‌بینند.

## نکته درباره‌ی generalization

`fix-prisma-cache.sh` واقعاً generic است (پارامتر `-a` هر اپی را می‌پذیرد). اما `seed-org-units-etebar.sh` و `reset-and-seed-etebar.sh` علی‌رغم شبیه بودن اسم، منطقشان به مدل داده‌ی خاص etebar (`OrganizationalUnit`، جدول‌های حوزه‌ی اعتبار) وابسته است — تعمیم دادن این دو به یک پارامتر `$APP` بدون این‌که سایر اپ‌ها همین مدل‌ها را داشته باشند گمراه‌کننده است، برای همین اسمشان صریحاً `-etebar` دارد. اگر اپ دیگری به seed/reset مشابه نیاز داشت، باید یک اسکریپت جدید با پسوند اپ خودش نوشته شود (نه تعمیم این دو).

## حذف‌شده (stale/one-off — دیگر در repo نیستند)

اگر در مستندات قدیمی به این‌ها برخوردید، دیگر وجود ندارند:

- `build-and-push.sh` — جایگزین: `deploy/turbo-build.sh` (همان کار را با `docker-bake.hcl` انجام می‌دهد، فعال‌تر نگه‌داشته شده) — **رفتار متفاوت:** قدیمی همیشه پوش می‌کرد، جدید فقط با فلگ `--push`
- `backup-all.sh`, `restore.sh` — نام کانتینرهای اشتباه/قدیمی (بدون `-prod`)، شامل سرویس‌هایی (WordPress، MariaDB، Redis عمومی) که در stack فعلی production نیستند؛ جایگزین: `backup/backup-postgres.sh`
- `seed-payroll.sh` — تسک یک‌بارمصرف با IP/رمز عبور هاردکد
- `go-live-etebar.sh` — مراسم go-live یک‌بارمصرف قدیمی
- `import-payroll.ts` — import یک‌بارمصرف با مسیر فایل/شناسه‌ی هاردکد
