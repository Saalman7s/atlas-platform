# Scripts

اسکریپت‌های کمکی برای build، دیپلوی، بک‌آپ و توسعه‌ی Atlas Platform — دسته‌بندی‌شده بر اساس کاربرد.

```
scripts/
├── deploy/    build و استقرار production
├── backup/    بک‌آپ/ریستور دیتابیس
├── dev/       ابزار روزمره‌ی توسعه (dev containers)
└── ops/       مدیریت نشست‌های پیاده‌سازی با agent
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

## ops/

ابزار نشست مدیر پیاده‌سازی. همه `--project` می‌گیرند، پس از `aatilis_ops` و `shaback` هم قابل استفاده‌اند. پروتکلی که این‌ها به آن خدمت می‌کنند در
[`docs/core/ops/IMPLEMENTATION_MANAGEMENT.md`](../docs/core/ops/IMPLEMENTATION_MANAGEMENT.md)
است و نظارت بر نشست‌ها در
[`docs/core/ops/SESSION_OVERSIGHT.md`](../docs/core/ops/SESSION_OVERSIGHT.md).

| اسکریپت | کاربرد |
|---|---|
| [`session-report.sh`](./ops/session-report.sh) | وضعیت نشست‌های Claude Code این پروژه از روی transcript روی دیسک: حساب مالک، مدل، effort، تعداد نوبت، **درصد context**، هزینه. نشست مدیری که از ۵۰٪ گذشته با `⚠HANDOFF` علامت می‌خورد. پرچم‌ها: `--self`، `--manager`، `--session <id>`، `--account <prefix>`، `--accounts`، `--since <روز>`، `--all`، `--json`، `--window <n>`. ⚠️ از داخل worktree بدون `--project ~/projects/atlas-platform` چیزی پیدا نمی‌کند (transcript زیر پوشه‌ی راه‌اندازی است). همین برای `retro.sh` هم صادق است — [`IMPLEMENTATION_MANAGEMENT.md`](../docs/core/ops/IMPLEMENTATION_MANAGEMENT.md) §۸ |
| [`preflight.sh`](./ops/preflight.sh) | چک‌لیست پیش از واگذاری کارت ([`PROMPTS.md`](../docs/core/playbook/PROMPTS.md) §۷ به‌شکل مکانیکی): `--paths` باید وجود داشته باشد، `--new` نباید، `--export 'file:Symbol'` واقعاً export شده باشد (باربل `export *` را یک سطح دنبال می‌کند)، `--port` آزاد باشد (هم در compose هم روی هاست). خروج ۱ = کارت را واگذار نکن |
| [`install-agents.sh`](./ops/install-agents.sh) | رُستر مشترک `impl-*` را از `.claude/agents/` این مخزن به `~/.claude/agents/` لینک می‌کند تا در نشست **هر سه مخزن** (`atlas-platform`، `aatilis_ops`، `shaback`) در دسترس باشد — یک نسخه، نه کپی در هر مخزن. `--copy`، `--status`، `--uninstall`. `impl-metronic` عمداً فقط در همین مخزن می‌ماند |
| [`retro.sh`](./ops/retro.sh) | اندازه‌گیری یک نشست تمام‌شده در برابر پروتکل: چند دور سؤال و آیا موضوعی **دو بار** پرسیده شد، چند واگذاری، رعایت قاعدهٔ ۵۰٪، compact. `--self`، `--session <id>`، `--manager`. خروجی‌اش ورودی `/impl-retro` است که درس‌ها را در سندِ مالکشان می‌نویسد |
| [`pitfall-next.sh`](./ops/pitfall-next.sh) | شمارهٔ آزادِ بعدی برای یک بند تازه در [`PITFALLS.md`](../docs/core/playbook/PITFALLS.md)، و تشخیص شمارهٔ **تکراری**. `--list` همهٔ بندها را به ترتیب عددی با شماره خط می‌دهد. بندها به ترتیب عددی در فایل نیستند، پس حدس زدن «شمارهٔ بعدی آزاد است» از روی انتهای فایل غلط است — دو نشست همین کار را کردند و ت۳۱ دو بار ساخته شد. خروج ۱ = تکراری هست، قبل از افزودن درستش کن |
| [`standup.sh`](./ops/standup.sh) | گزارش دوره‌ای/آخر روز: به ازای هر اپراتور چند سشن و چند درخواست، context، و چه چیزی در گیت نشست — همهٔ مخازن و **همهٔ حساب‌ها** (چون از دیسک می‌خواند). `--hours N`، `--notify`، `--markdown <file>`، `--json`، `--quiet-if-idle` برای cron. خودش scanner ندارد؛ خروجی `--json` دو اسکریپت زیر را ترکیب می‌کند |
| [`token-report.sh`](./ops/token-report.sh) | مصرف توکن واقعی از روی transcript: تفکیک هر مدل، نسبت cache-hit، و **توکن حمل‌شده** (خروجی ابزار × تعداد درخواست‌های بعدی — یعنی هزینهٔ واقعی هر فراخوان). `--self`، `--session <id>`، `--all`، `--tools`، `--json`. یافته‌هایش در [`docs/core/ops/TOKEN_ECONOMY.md`](../docs/core/ops/TOKEN_ECONOMY.md) |
| [`card-audit.sh`](./ops/card-audit.sh) | بازبینی کارت تمام‌شده بدون اعتماد به گزارش کارگر: دامنهٔ کامیت (`--commit`)، فایل stage‌شده بیرون `--paths`، کار کامیت‌نشده یا untracked داخل آن، و typecheck فیلترشده روی همان مسیرها. **مستقیماً `tsc` محلی را اجرا می‌کند نه `pnpm exec`** — چون pnpm اول به رجیستری می‌زند و با Nexus در دسترس نبودن شکست می‌خورد که شبیه «خطایی نبود» به نظر می‌رسد (بخش رجیستری پایین) |
| [`ledger.sh`](./ops/ledger.sh) | دفتر پختگی: کدام اپ یک ماژول را در بالاترین لایه دارد (مرجع کپی)، و چه چیزی `in-core` است پس نباید کپی شود. ده زیردستور: `add`، `add-session`، `claim`، `close`، `open`، `show <app>`، `best <module>`، `core-candidates`، `render`، `next-code <app>`. `claim` کد نشست را در **شروع** می‌گیرد (نه در پایان ثبت) و `open` نشست‌های در حال اجرا را نشان می‌دهد — بدون این دو، کد یک مدیرِ در حال اجرا دوباره صادر می‌شد. تست را با `ATLAS_LEDGER_DIR` روی کپی موقت بزنید، نه روی دفتر زنده. دادهٔ append-only در [`docs/core/ops/ledger/`](../docs/core/ops/ledger/README.md)؛ مشخصات در [`docs/core/ops/MATURITY_LEDGER.md`](../docs/core/ops/MATURITY_LEDGER.md) |
| [`pack-measure.sh`](./ops/pack-measure.sh) | اندازه‌گیری هزینهٔ واقعی یک پکِ کارت — تعداد خط، حرف و برآورد توکن (script-aware)، به تفکیک کارت و پکِ کل. فلگ‌ها: `--cards` (تفکیک هر کارت)، `--compare A.md B.md` (قبل/بعد)، `--calibrate` (بازیافت chars-per-token از روی transcript این مخزن). راهنمای کاملش: [`docs/core/ops/IMPLEMENTATION_MANAGEMENT.md`](../docs/core/ops/IMPLEMENTATION_MANAGEMENT.md) §۴ و [`docs/core/ops/TOKEN_ECONOMY.md`](../docs/core/ops/TOKEN_ECONOMY.md) §۷-۱ |

## backup/

| اسکریپت | کاربرد |
|---|---|
| [`backup-postgres.sh`](./backup/backup-postgres.sh) | بک‌آپ شبانه‌ی دیتابیس‌های stack مشترک (`etebar_db`, `payroll_db`, `aip_db`, `kalapix_db`, `mizban_db`, `bonyad_roshd_db`) به MinIO. از طریق `deploy/setup-cron.sh` زمان‌بندی می‌شود. |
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

این همه‌ی آن فایل‌ها (به‌علاوه‌ی `docker/prod/Dockerfile.static`) را همزمان آپدیت می‌کند. `docker-bake.hcl` همان مقدار `localhost` را می‌گیرد، نه `host.docker.internal` — bake با `network=host` می‌سازد و `add-hosts` را زیر آن دور می‌ریزد (جزئیات در کامنت target `common`). علاوه بر این، در هر سه Dockerfile یک `ENV npm_config_registry=${NPM_REGISTRY}` هم اضافه شده — این یعنی حتی دستوراتی که در Dockerfile فلگ `--registry` را صریحاً پاس نمی‌دهند (مثل `npx prisma generate`, `pnpm build`) هم دیگر به مقدار قدیمیِ باقی‌مانده در `docker/.npmrc` برنمی‌گردند، بلکه همان مقدار `NPM_REGISTRY` را می‌بینند.

## نکته درباره‌ی generalization

`fix-prisma-cache.sh` واقعاً generic است (پارامتر `-a` هر اپی را می‌پذیرد). اما `seed-org-units-etebar.sh` و `reset-and-seed-etebar.sh` علی‌رغم شبیه بودن اسم، منطقشان به مدل داده‌ی خاص etebar (`OrganizationalUnit`، جدول‌های حوزه‌ی اعتبار) وابسته است — تعمیم دادن این دو به یک پارامتر `$APP` بدون این‌که سایر اپ‌ها همین مدل‌ها را داشته باشند گمراه‌کننده است، برای همین اسمشان صریحاً `-etebar` دارد. اگر اپ دیگری به seed/reset مشابه نیاز داشت، باید یک اسکریپت جدید با پسوند اپ خودش نوشته شود (نه تعمیم این دو).

## حذف‌شده (stale/one-off — دیگر در repo نیستند)

اگر در مستندات قدیمی به این‌ها برخوردید، دیگر وجود ندارند:

- `build-and-push.sh` — جایگزین: `deploy/turbo-build.sh` (همان کار را با `docker-bake.hcl` انجام می‌دهد، فعال‌تر نگه‌داشته شده) — **رفتار متفاوت:** قدیمی همیشه پوش می‌کرد، جدید فقط با فلگ `--push`
- `backup-all.sh`, `restore.sh` — نام کانتینرهای اشتباه/قدیمی (بدون `-prod`)، شامل سرویس‌هایی (WordPress، MariaDB، Redis عمومی) که در stack فعلی production نیستند؛ جایگزین: `backup/backup-postgres.sh`
- `seed-payroll.sh` — تسک یک‌بارمصرف با IP/رمز عبور هاردکد
- `go-live-etebar.sh` — مراسم go-live یک‌بارمصرف قدیمی
- `import-payroll.ts` — import یک‌بارمصرف با مسیر فایل/شناسه‌ی هاردکد
