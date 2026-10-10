# PACK — smart-org / فاز ۰: زیرساخت، اسکلت، هسته

> plan: [`docs/smart-org/PLAN.md`](../../PLAN.md) (۲۷ تصمیم ت۱–ت۲۷ + جدول مالکیت §۵ + تله‌های §۴)
> مدل داده: [`docs/smart-org/notes/data-model-extraction.md`](../../notes/data-model-extraction.md) (۱۹۹۷ خط، اسکیمای آمادهٔ کپی در بخش ۴-۲)
> وضعیت فاز: **فقط در [`docs/smart-org/ROADMAP.md`](../../ROADMAP.md)** به‌روز می‌شود، نه این‌جا و نه در `PLAN.md`.
> مرجع کپی این فاز: `apps/mizban` + `apps/vakil-yar` (اسکلت و auth موبایلی) و `apps/etebar` (health route). **`apps/kalapix` مرجع نیست** — دسترسی مستقیم Prisma ندارد.
> نوشتهٔ نشست «معمار — smart-org / فاز ۰»، ۱۴۰۵/۰۷/۰۱.
> **وضعیت زنده: هر ۱۱ کارت ⬜ شروع‌نشده تا ۱۴۰۵/۰۷/۰۵.** هیچ کارتی واگذار نشده.
> تحویل مدیریت → [`HANDOFF.md`](./HANDOFF.md) — بخش «کار اول» را قبل از واگذاری بخوانید.
> ✅ **تغییر کارت ۲ اعمال شد (۱۴۰۵/۰۷/۰۵):** واحد سیزدهم `INFRASTRUCTURE // زیرساخت و سرور`
> با سعید تأیید شد (ت۲۹ در `PLAN.md` §۱، ردیف ۱۳ در بریف §۴) و به‌عنوان بند ۶ «مهم» در
> کارت ۲ نوشته شد. کارت ۲ آمادهٔ واگذاری است.

**سه قاعده که در پرامپت واگذاری هر کارت تکرار می‌شود:**

1. **هرگز `git add -A` یا `git add .`.** همیشه مسیر صریح، و قبل از هر کامیت `git status`. در ریشهٔ مخزن پوشه‌های untracked مال نشست‌های دیگر هست (`apps/ai-print/types/`، `apps/payroll/config/branding.ts`، `docs/shaback/`، `docs/core/architecture/`).
2. **فقط مالک مسیرهای کارت خودت هستی.** اگر به تغییری بیرون از مالکیتت نیاز داشتی، خودت ادیت نکن — به مالکش پیام بده (`SendMessage`) و تا جواب می‌آید روی بقیهٔ کارت کار کن.
3. **اگر مرجعی که نام برده‌ام با هدف کارت نمی‌خواند، مرجع بهتر را انتخاب کن و در گزارش نهایی صریح دلیلش را بنویس.** انحراف موجه مطلوب است؛ انحراف بی‌گزارش نه.

---

## جدول مالکیت

| کارت | مسیرها (انحصاری) | نشست PLAN §۵ | agent | موج | وضعیت | کامیت |
|---|---|---|---|---|---|---|
| ۱ | `packages/core/database/prisma.config.smart-org.ts` · `packages/core/database/package.json` · `docker/postgres/init-databases.sh` · `.env.development` | A | `impl-build` | ۱ | ✅ | `f078f5b0` |
| ۲ | `packages/core/database/prisma/smart-org/schema.prisma` · `packages/core/database/prisma/smart-org/migrations/**` | A | `impl-build` | ۲ | ✅ | `31be486a` + `885f96f6` |
| ۳ | `packages/core/database/prisma/smart-org/seed.ts` · `packages/core/database/prisma/smart-org/seed-demo.ts` | A | `impl-feature` | ۳ | ⚠️ کد کامیت شد، تست اجرا نشد | `f73b1971` |
| ۴ | `packages/core/workspace/**` | D | `impl-build` | ۱ | ✅ | `e18c74c5` |
| ۵ | `apps/smart-org/**` **به‌جز** `prisma/**`، `lib/authz/**`، `app/dashboard/leads/**`، `app/api/leads/**` · `docker-compose.dev.yml` · `dev:smart-org` در `package.json` ریشه · `.claude/launch.json` | B | `impl-build` | ۳ | 🔵 در جریان (واگذاری `SMO-M3`، ۱۴۰۵/۰۷/۱۸) | |
| ۶ | `packages/core/ui/components/workspace/**` · خطوط export در `packages/core/ui/index.ts` · `apps/smart-org/components/layouts/sidebar/sidebar-header.tsx` (**تحویل‌گرفته از کارت ۵**) | D | `impl-metronic` | ۴ | ⬜ | |
| ۷ | `apps/smart-org/lib/authz/**` | C | `impl-build` | ۴ | ⬜ | |
| ۸ | `apps/smart-org/app/dashboard/leads/**` · `apps/smart-org/app/api/leads/**` | C | `impl-feature` | ۴ | ⬜ | |
| ۹ | `packages/core/database/prisma/ai-print/**` | E | `impl-build` | ۲ | ✅ | `05977816` |
| ۱۰ | `services/ai-print-api/src/metering/**` · `services/ai-print-api/src/ai/**` · `services/ai-print-api/src/app.module.ts` | E⁺ | `impl-build` | ۳ | ↪ منتقل شد به [`tasks/chat`](../chat/PACK.md) کارت ۴ (`SMO-M4`، تصمیم چ‌ت۱) | |
| ۱۱ | `docker-compose.smart-org-onprem.yml` · `docker/docker-bake.hcl` · `docker-compose.prod.yml` · `scripts/deploy/install-smart-org.sh` · `docs/smart-org/deployment/**` | — | `impl-build` | ۴ | ⬜ | |
| ۱۲ | `AGENTS.md` (ریشه، فقط بند Sanity check) · `pnpm-lock.yaml` (فقط ردیف `@atlas/auth` برای `aatilis-panel`) | — | `impl-chore` | هر وقت | ⬜ | |
| ۱۳ | `.env.development` (فقط خط ۱۲) · `docs/core/DATABASE_MIGRATIONS.md` (یک بند) | — | `impl-chore` | **فوری** | ↪ منتقل شد به [`tasks/chat`](../chat/PACK.md) کارت ۱ (`SMO-M4`) | |

**موج‌ها — چه چیزی موازی است و چه چیزی نیست.** کارت‌های هم‌موج مسیر مشترک ندارند و در یک نوبت موازی واگذار می‌شوند:

| موج | کارت‌های موازی | چرا موج بعد باید صبر کند |
|---|---|---|
| **۱** | ۱ · ۴ | — |
| **۲** | ۲ · ۹ | هر دو به اسکریپت‌های `db:*` کارت ۱ نیاز دارند — کارت ۲ به `db:*:smart-org` و کارت ۹ به `db:migrate:ai-print`/`db:push:ai-print` که امروز **وجود ندارند** و کارت ۱ می‌سازدشان. بدون آن‌ها تست پذیرش هیچ‌کدام اجرا نمی‌شود |
| **۳** | ۳ · ۵ · ۱۰ | کارت ۳ و ۵ به کلاینت تولیدشدهٔ کارت ۲ نیاز دارند؛ کارت ۵ به `@atlas/workspace` کارت ۴؛ کارت ۱۰ به جدول‌های کارت ۹ |
| **۴** | ۶ · ۷ · ۸ · ۱۱ | هر چهار تا به اپِ بالاآمدهٔ کارت ۵ نیاز دارند (۶ و ۸ برای تست مرورگری، ۷ برای کلاینت Prisma، ۱۱ برای ایمیج) |

**⚠️ تلهٔ موازی‌سازی که در موج ۱ و ۲ واقعاً زد (۱۴۰۵/۰۷/۰۵) — قبل از هر واگذاری موازی بخوانید.**
جدول مالکیت فقط **فایل‌ها** را تفکیک می‌کند، ولی `node_modules` و `pnpm-lock.yaml` **منبع مشترک قابل‌نوشتنی‌اند که هیچ کارتی مالکشان نیست**. در موج ۱/۲ کارت ۴ یک `pnpm install` زد و هم‌زمان کارت ۲ یک `pnpm --filter … db:push` زد — و `pnpm --filter` خودش auto-install را تریگر می‌کند. نتیجه: دو install هم‌زمان، `@prisma/payroll-client/package.json` لحظه‌ای خراب شد، و یک ردیف lockfile از `link:` به `file:` پرید (کارت ۱۲).
**سه قاعده که از این درآمد:**
1. **در هر لحظه فقط یک کارت اجازهٔ `pnpm install` دارد.** اگر دو کارت هم‌موج ممکن است install بزنند، مدیر باید صریح بگوید کدام‌یک، و به بقیه بگوید نزنند.
2. **`pnpm --filter <pkg> …` روی هاست بی‌خطر نیست** — auto-install را تریگر می‌کند. برای Prisma از باینری مستقیم استفاده کنید (`node_modules/.bin/prisma`)، همان قاعده‌ای که `DATABASE_MIGRATIONS.md` برای **داخل کانتینر** نوشته و معلوم شد **روی هاست هم** لازم است وقتی کارت موازی در جریان است.
3. **`pgrep -af 'pnpm install'` قبل از زدن install** — یک دستور، و کل این خانواده از باگ را می‌گیرد.

**⚠️ تنها فایلی که مالکش عوض می‌شود:** `apps/smart-org/components/layouts/sidebar/sidebar-header.tsx` را کارت ۵ می‌سازد (فقط لوگو) و بعد از کامیت کارت ۵ **مالکیتش به کارت ۶ منتقل می‌شود**. هیچ لحظه‌ای دو مالک هم‌زمان ندارد. اگر کارت ۶ زودتر شروع شد، توقف — کارت ۵ هنوز تمام نشده.

**سه‌تایی «تمام شد» فاز ۰ (PLAN §۵) روی کارت‌ها می‌افتد:** بند ۱ و ۲ ← کارت ۵ · بند ۳ ← کارت ۸. «typecheck پاک است» هیچ‌کدامشان نیست.

---

## کارت ۱ — زیرساخت پایگاه داده: کانفیگ، اسکریپت‌ها، پایگاه داده، کلیدهای env

**مالکیت:** `packages/core/database/prisma.config.smart-org.ts` (جدید) · `packages/core/database/package.json` · `docker/postgres/init-databases.sh` · `.env.development`
**مالک نیست:** هیچ چیز زیر `packages/core/database/prisma/smart-org/` (کارت ۲ و ۳) و هیچ چیز در `apps/**`.

**کپی از:**
- `packages/core/database/prisma.config.mizban.ts` (۱۶ خط) → `prisma.config.smart-org.ts`. عوض می‌شود: `schema: 'prisma/smart-org/schema.prisma'` · `url: process.env.SMART_ORG_DATABASE_URL ?? 'postgresql://build:build@localhost:5432/build'` · `migrations.path: 'prisma/smart-org/migrations'` · `migrations.seed: 'tsx prisma/smart-org/seed.ts'`. **این مرجع عمداً `mizban` است نه `kalapix`** — `prisma.config.kalapix.ts` فیلد `seed` ندارد و کارت ۳ لازمش دارد.
- ردیف `mizban_db` در `docker/postgres/init-databases.sh` (۲۳ خط) → یک `SELECT 'CREATE DATABASE smart_org_db' … \gexec` + یک `GRANT ALL PRIVILEGES ON DATABASE smart_org_db TO $POSTGRES_USER;` + افزودن نام به رشتهٔ `echo` انتهایی.
- ردیف‌های `MIZBAN_DATABASE_URL` (خط ۵۰) و `BAZAAR_NEXTAUTH_URL` (خط ۲۹) در `.env.development` → `SMART_ORG_DATABASE_URL=postgresql://atlas:atlas@db:5432/smart_org_db` و `SMART_ORG_NEXTAUTH_URL=http://localhost:3019`.

**مهم — چهار چیزی که مبدأ ندارد و مقصد لازم دارد:**

1. **تلهٔ ۶ PLAN §۴ (سکوت در dev):** `prisma db push` اگر پایگاه داده نباشد خودش می‌سازد، پس نبودِ ردیف در `init-databases.sh` **در dev هرگز دیده نمی‌شود** و فقط روی ماشین تازه و در دیپلوی می‌ترکد. **و برعکسش هم هست:** اسکریپت init فقط روی volume خالی پستگرس اجرا می‌شود، پس روی همین volume موجودِ dev هیچ‌وقت اجرا نمی‌شود. کارت باید **هر دو** را انجام بدهد: ردیف را اضافه کند (برای ماشین تازه) **و** پایگاه داده را روی volume فعلی دستی بسازد.
2. **تلهٔ ۱ PLAN §۴:** `${SMART_ORG_NEXTAUTH_URL}` در compose **فقط** از شل یا `.env` ریشه خوانده می‌شود، **هرگز از `env_file:`**. `.env` ریشه از قبل symlink به `.env.development` است (راستی‌آزمایی شد) — این symlink را نشکن.
3. **`db:migrate:ai-print` و `db:push:ai-print` امروز در `package.json` وجود ندارند** (فقط `db:generate:ai-print` و `db:seed:ai-print` هستند) ولی `prisma/ai-print/migrations/` هست و **کارت ۹ به `db:migrate:ai-print` نیاز دارد**. همین کارت اضافه‌شان می‌کند — وگرنه کارت ۹ بلاک می‌شود یا فایلِ مالِ این کارت را ادیت می‌کند.
4. **`db:generate:all` را یادت نرود.** خط `db:generate:all` امروز هفت اپ را زنجیر می‌کند و `smart-org` باید هشتمی باشد، وگرنه بیلد پروداکشن (کارت ۱۱) کلاینت را نمی‌سازد.

اسکریپت‌هایی که باید اضافه شوند: `db:generate:smart-org` · `db:migrate:smart-org` · `db:migrate:deploy:smart-org` · `db:push:smart-org` · `db:seed:smart-org` · `db:seed:demo:smart-org` (الگوی `db:seed:demo:vakil-yar`) · به‌علاوهٔ `db:migrate:ai-print` و `db:migrate:deploy:ai-print`.

**تست پذیرش:** روی **هاست**:
```bash
grep -c smart_org_db docker/postgres/init-databases.sh          # باید ≥ ۳ باشد (create + grant + echo)
docker compose -f docker-compose.dev.yml exec -T db \
  psql -U atlas -d postgres -c "CREATE DATABASE smart_org_db" || true
docker compose -f docker-compose.dev.yml exec -T db \
  psql -U atlas -lqt | cut -d'|' -f1 | grep -qw smart_org_db && echo "DB-OK"
pnpm --filter @atlas/database run 2>&1 | grep -cE 'db:(generate|migrate|push|seed):smart-org'   # باید ۵ یا بیشتر
grep -q 'SMART_ORG_NEXTAUTH_URL' .env.development && grep -q 'SMART_ORG_DATABASE_URL' .env.development && echo "ENV-OK"
```
**شرط قبولی:** هر سه رشتهٔ `DB-OK`، عدد ≥۵، و `ENV-OK` چاپ شوند.

**دامنهٔ کامیت:** فقط چهار مسیر بالا، پیشوند `feat(smart-org):`
**وضعیت:** ✅ `f078f5b0` — هر سه شرط (`DB-OK`، ≥۵ اسکریپت، `ENV-OK`) هم‌زمان چاپ شدند. `card-audit.sh` تمیز (تنها ✗ نبودِ `apps/smart-org` است که کار کارت ۵ است).
**انحراف گزارش‌شده:** هیچ انحراف مرجعی — کارگر تأیید کرد `prisma.config.mizban.ts` فیلد `migrations.seed` را دارد و `kalapix` ندارد، یعنی دلیل کارت درست بود. `.env.development` در `.gitignore` است پس در کامیت نیست (کلیدهایش نوشته شدند). **یافتهٔ جانبی برای یک کارت `impl-chore` بعدی: `db:generate:all` امروز `bazaar` را هم جا انداخته** — شکاف از قبل موجود، بیرون از دامنهٔ این کارت.

---

## کارت ۲ — اسکیمای هسته: سند n‌طرفهٔ راهبری‌شده + هزینه (ت۲۱) + لایسنس/نصب (ت۲۲)

**مالکیت:** `packages/core/database/prisma/smart-org/schema.prisma` · `packages/core/database/prisma/smart-org/migrations/**`
**مالک نیست:** `seed.ts` (کارت ۳) · `prisma.config.smart-org.ts` و `package.json` (کارت ۱) · هر چیزی در `apps/**`.

**کپی از:** `docs/smart-org/notes/data-model-extraction.md` **بخش ۴-۲، خطوط ۴۰۹–۱۳۴۰** — اسکیمای آمادهٔ کپی، با بلاک‌های `generator` و `datasource` که عمداً داخلش هستند. **از صفر تایپ نکن؛ کپی کن.** قواعد خانگی‌ای که آن اسکیما رعایت کرده و باید حفظ شوند در بخش ۳ همان سند است (`cuid()`، `BigInt` برای پول، کامنت فارسی روی مقدار enum، بدون `@@map`، `isActive` به‌جای soft-delete). شکل مرجع Prisma برای هویت/نقش: `packages/core/database/prisma/vakil-yar/schema.prisma` (`Tenant`/`Membership`/`PermissionGrant`)؛ الگوی ایندکس‌گذاری چندمستأجری: `packages/core/database/prisma/bazaar/schema.prisma`.

**مهم — شش چیز که در سند استخراج **نیست** و باید همین کارت اضافه‌شان کند:**

1. **⚠️ تلهٔ ۸ PLAN §۴ — `Document` حق ندارد ستون `workspaceId` داشته باشد (ت۳).** غریزهٔ هر نشستی این است که یکی بگذارد. رؤیت‌پذیری سند از مجموعهٔ `DocumentParty` مشتق می‌شود، نه از یک ستون. اگر این نقض شود، شبکهٔ اسناد بعداً یک مهاجرت با downtime است روی هزاران فاکتور واقعی. دو ستونی که **هست** — `createdByWorkspaceId` و `stewardWorkspaceId` — «چه کسی ساخت» و «چه کسی الان راهبر است»‌اند، نه مالکیت داده.
2. **موجودیت `Expense` (ت۲۱ — در سند استخراج نیست).** عین حرف سعید: «سهم شریف بر سود خالص وصول‌شده؛ هزینه‌ها بابت توسعهٔ سامانه ثبت می‌شود و مطابقش سود خالص به‌دست می‌آید.» یعنی کمیسیون روی `وصول‌شده − هزینهٔ ثبت‌شده` است، **نه** روی `Installment.paidAmount` تنها و **نه** روی `Document.totalAmount`. حداقل شکل لازم: `Expense { id, workspaceId, partnerId?, documentId?, category (DEVELOPMENT | INFRASTRUCTURE | AI_USAGE | THIRD_PARTY | OTHER), title, amount BigInt /* ریال */, incurredOn, recordedByMembershipId?, note?, createdAt, updatedAt }` با `@@index([workspaceId, incurredOn])` و `@@index([partnerId])`. **پول `BigInt` است، نه `Int`** — قرارداد ۱٬۴۰۰٬۰۰۰٬۰۰۰ تومانی در نمونه هست و جمع سالانه از `Int` رد می‌شود. مدل کمیسیون (درصد شریف) **ساخته نمی‌شود** — ش۷ هنوز عدد ندارد؛ فقط ورودی‌هایش (وصول + هزینه) باید ثبت‌شدنی باشند.
3. **موجودیت `Installation` + `License` (ت۲۲ — در سند استخراج نیست).** نصب on-prem **همیشه متصل، لایسنس‌دار و شناسایی‌شده** است، چون برای مدیریت شبکه‌های اجتماعی و سایتش به‌هرحال اینترنت می‌خواهد. حداقل شکل لازم: `Installation { id, installationKey String @unique /* همان مقداری که در .env نصب می‌نشیند — کارت ۱۱ تولیدش می‌کند */, deploymentKind DeploymentKind, orgLegalName, orgNationalId /* شناسهٔ ملی */, orgRegistrationNo /* شماره ثبت */, orgEconomicCode?, contactName?, contactPhone?, version?, lastSeenAt?, isActive, createdAt, updatedAt }` و `License { id, installationId, planKey String? /* ت۲۴: عدد کانفیگ است نه کد */, seats Int?, issuedOn, expiresOn?, status (ACTIVE|SUSPENDED|EXPIRED), signature String? , createdAt, updatedAt }` با `@@index([installationId, status])`. `Workspace` یک `installationId String?` می‌گیرد. **هیچ فراخوان تأیید آنلاین لایسنس در این فاز ساخته نمی‌شود** — فقط مدل؛ چون تله ۹ PLAN §۴ می‌گوید هیچ چیز نباید فرض کند ابر ما در دسترس است.
4. **`DocumentParty.externalDocumentRef String?` را اضافه کن (ت۲۰ + بخش ۵ سند استخراج).** معمار قبلی عمداً ننوشته بود چون قالب payload توافق نشده بود؛ ت۲۰ آن را بست: **هم قرارداد JSON نسخه‌دار خودمان هم adapter مؤدیان، از فاز ۰.** پس در این اسکیما: `externalDocumentRef String?` (شناسهٔ سند در سیستم طرف مقابل) + `payloadFormat String? /* "atlas.v1" | "moadian.v1" */` روی `DocumentParty`. خودِ سریال‌سازی و adapter کد فاز ۱ است؛ اما **ستون‌هایش فاز ۰ است**، چون افزودنشان بعد از ورود دادهٔ واقعی وارش یک migration روی جدول داغ است. قاعدهٔ ۹.۵-۴ را هم در کامنت بنویس: **پلهٔ ۱ فقط درون یک نصب معنا دارد؛ طرف مقابلی که روی نصب دیگری است همیشه `EXTERNAL_SYSTEM` است، حتی اگر آن نصب هم مال ما باشد.**
5. **`PlatformRole.SUPPORT` زیرمجموعهٔ `AtlasRole` نیست.** سند استخراج (بخش ۳) نوشته «مقادیر باید زیرمجموعهٔ `AtlasRole` بمانند»، ولی `packages/core/auth/lib/types.ts:1` می‌گوید `AtlasRole = SUPER_ADMIN | ADMIN | OPERATOR | SUPPLIER | ORGANIZATION_ADMIN | PERSONNEL` — `SUPPORT` در آن نیست. **سابقه هست و درست است:** `packages/core/database/prisma/vakil-yar/schema.prisma:76` دقیقاً همین `PlatformRole` سه‌مقداری با `SUPPORT` را دارد. پس `SUPPORT` را نگه دار و **کامنت بگذار که عمداً بیرون از `AtlasRole` است**، تا نشست بعدی «اصلاحش» نکند.

6. **⚠️ `enum OrgUnit` سیزده مقدار دارد، نه دوازده (ت۲۹ — در سند استخراج نیست).** اسکیمای آمادهٔ کپی در بخش ۴-۲ سند استخراج `OrgUnit` را با **۱۲** مقدار دارد. یک مقدار سیزدهم اضافه کن، با همان قاعدهٔ خانگی کامنت فارسی روی مقدار:
   ```prisma
   INFRASTRUCTURE  // زیرساخت و سرور — چیدن و تحویل سرور و pool
   ```
   **چرا همین حالا و نه بعداً:** `OrgUnit` در ۵ جدول به کار می‌رود، پس افزودنش الان رایگان است و بعد از اولین migration یک تغییر روی ۵ جدول. **و چرا جدا از `TECH`:** `TECH` سرویس در حال اجرا را نگه می‌دارد، `INFRASTRUCTURE` زیرساخت را می‌چیند و تحویل می‌دهد — و برای مشتری on-premise همان قابلیتی است که نصب را ممکن می‌کند (ت۸ + ت۱۲). این مرز را در کامنت بنویس تا نشست بعدی دو مقدار را در هم ادغام نکند.

**مهم — دو چیز عملیاتی:**
- `prisma generate` و `db push` **روی هاست** اجرا می‌شوند، نه داخل کانتینر (تلهٔ ۲ PLAN §۴): خروجی در `node_modules/@prisma/smart-org-client` می‌نشیند و کانتینر dev همان `./node_modules` هاست را mount می‌کند.
- `DocumentParty` قید «دقیقاً یکی از `workspaceId` یا `partyId` پر است» دارد. در فاز ۰ با `db push` می‌سازی، ولی **در اولین migration واقعی یک `CHECK` اضافه کن** — الگوی migration دستی در `docs/mizban/deployment/deploy-kit/native/db-migrations/`.

**تست پذیرش:** روی **هاست**:
```bash
pnpm --filter @atlas/database db:push:smart-org
pnpm --filter @atlas/database db:generate:smart-org
docker compose -f docker-compose.dev.yml exec -T db psql -U atlas -d smart_org_db -tAc \
  "select count(*) from information_schema.tables where table_schema='public'"
docker compose -f docker-compose.dev.yml exec -T db psql -U atlas -d smart_org_db -tAc \
  "select count(*) from information_schema.columns where table_name='Document' and column_name='workspaceId'"
docker compose -f docker-compose.dev.yml exec -T db psql -U atlas -d smart_org_db -tAc \
  "select count(*) from information_schema.tables where table_schema='public' and table_name in ('Expense','Installation','License','DocumentParty','StewardshipTransfer','DocumentRevision')"
docker compose -f docker-compose.dev.yml exec -T db psql -U atlas -d smart_org_db -tAc \
  "select count(*) from pg_enum e join pg_type t on t.oid = e.enumtypid where t.typname = 'OrgUnit'"
ls node_modules/@prisma/smart-org-client/package.json
```
**شرط قبولی:** تعداد جدول‌ها **≥ ۳۶** · ستون `workspaceId` روی `Document` **دقیقاً ۰** · شش جدول نام‌برده **دقیقاً ۶** · مقادیر `OrgUnit` **دقیقاً ۱۳** (ت۲۹) · فایل کلاینت وجود داشته باشد. هر پنج عدد باید هم‌زمان درست باشند.

> ⚠️ **عدد ۴۰ غلط بود و در ۱۴۰۵/۰۷/۰۵ به ۳۶ اصلاح شد.** ۴۰ برآورد معمار بود نه شمارش: اسکیمای آمادهٔ کپی (خطوط ۴۰۹–۱۳۳۹) **دقیقاً ۳۳ مدل** دارد و بندهای «مهم» همین کارت **دقیقاً ۳** مدل اضافه می‌کنند (`Expense`, `Installation`, `License`) — یعنی ۳۶، و ۳۷ با `_prisma_migrations`. کارگر کارت ۲ درست عمل کرد که برای رسیدن به عدد **جدول ساختگی نساخت** و عدد را REFUTED گزارش کرد. **درس برای کارت‌نویسی: عدد تست پذیرش باید شمرده شود، نه برآورد — عدد برآوردی کارگر را به یکی از دو کار غلط می‌کشاند (ساختن چیز الکی، یا گزارش موفقیت دروغ).**

**دامنهٔ کامیت:** فقط `packages/core/database/prisma/smart-org/**` به‌جز `seed*.ts`، پیشوند `feat(smart-org):`
**وضعیت:** ✅ `31be486a` (اسکیما: ۳۶ مدل، ۲۰ enum) + `885f96f6` (migration `20260927091842_init` + قید `CHECK` برای «دقیقاً یکی از دو طرف»). `card-audit.sh` روی هر دو کامیت تمیز.
**راستی‌آزمایی مدیر:** ✅ تلهٔ ۸ رعایت شد — `Document` فقط `createdByWorkspaceId` و `stewardWorkspaceId` دارد به‌علاوهٔ یک کامنت هشدار صریح، و هیچ ستون `workspaceId` ای ندارد. ✅ `OrgUnit` = ۱۳ مقدار. ✅ شمارش ۳۶ مدل مستقل تأیید شد.
**انحراف گزارش‌شده:** (۱) عدد ≥۴۰ تست پذیرش REFUTED شد و کارگر جدول ساختگی نساخت — عدد اصلاح شد (بالا). (۲) **بهتر از کارت:** روی هر FK جدول‌های واسط به‌علاوهٔ `Workspace.installation` و `Expense.workspace` یک `onDelete` صریح (`Cascade`/`Restrict`/`SetNull`) با کامنت فارسی دلیلش گذاشت، طبق قاعدهٔ تازهٔ FK در `DATABASE_MIGRATIONS.md` — و قید `CHECK` را زنده تست کرد (درج با هر دو طرف `NULL` رد می‌شود).

---

## کارت ۳ — seed پایه + دادهٔ نمونهٔ دمو

**مالکیت:** `packages/core/database/prisma/smart-org/seed.ts` · `packages/core/database/prisma/smart-org/seed-demo.ts`
**مالک نیست:** `schema.prisma` — اگر ستونی کم داشتی به مالک کارت ۲ پیام بده، خودت به اسکیما دست نزن.

**کپی از:** `packages/core/database/prisma/mizban/seed.ts` (ساختار idempotent با `upsert`) و `packages/core/database/prisma/vakil-yar/seed-demo.ts` (تفکیک seed پایه از دمو — همان الگویی که اسکریپت `db:seed:demo:vakil-yar` دارد).

**مهم:**
- **`seed.ts` تعریفِ «تمام شد» کارت ۵ را ممکن می‌کند.** بند ۲ سه‌تایی PLAN §۵ «ورود واقعی از مرورگر با کاربر seed شده» است، پس این seed باید یک `User` با `mobile` و `passwordHash` (`bcryptjs`) بسازد و **شماره و رمز را در انتهای اجرا چاپ کند**. بدون چاپ، کارت ۵ نمی‌تواند تستش را اجرا کند.
- **حداقل دو `Workspace` بساز، نه یکی.** سوییچر کارت ۶ روی یک محیط کاری چیزی برای نشان دادن ندارد و تستش غیرقابل اجرا می‌شود. یکی `ORGANIZATION` (آتیلیس) و یکی `PERSONAL`، هر دو با `Membership` برای همان کاربر، یکی `OWNER` یکی `MEMBER` — تا گارد نقش هم قابل تست باشد.
- **داده‌های مرکزی seed پایه:** `DocumentType` برای هر ۱۰ کلید (`PROPOSAL`, `CONTRACT`, `ADDENDUM`, `LETTER`, `PRE_INVOICE`, `REPORT`, `SETTLEMENT`, `MINUTES`, `INVOICE`, `PARTY_DOSSIER`) با `partyRoles` واقعی و `renderTemplate` درست — **قاعدهٔ حقوقی است نه سلیقه** (بخش ۷-۴ سند استخراج): قرارداد/پیوست/الحاقیه ← `"contract"` (امضای دو طرف پای هر صفحه)، پیشنهاد/پروپوزال/لیست قیمت ← `"sales"`. به‌علاوه `BusinessCategory` برای `WEB_AGENCY` و `NANO_INDUSTRY` (هر دو از خود نمونه درمی‌آیند، ساختگی نباشند) و `Template` های `seedOnOnboarding`.
- **`seed-demo.ts` — تلهٔ دادهٔ نمونه (بخش ۶-۳ سند استخراج).** هر هفت کارت داشبورد BI روی محیط خالی صفر است و «داشبورد BI روی محیط خالی نمی‌فروشد». حداقل: **۱۵–۲۰ `Lead`** پخش‌شده روی `stage` و `source` های واقعی (`divar`, `eitaa_channel`, `rubika_channel`, `referral`, `exhibition`, `inbound_call`, `partner`)، **۵ پیشنهاد**، **۲ قرارداد**، و **اقساط نیم‌پرداخت** (بعضی `PAID`، بعضی `OVERDUE` با `dueOn` گذشته) تا «سررسید بعدی / معوق» عدد داشته باشد. به‌علاوه **۳ ردیف `Expense`** (ت۲۱) تا سود خالص صفر درنیاید.
- **جداشدن دمو از پایه الزامی است:** نصب on-prem وارش (کارت ۱۱) `seed.ts` را اجرا می‌کند و `seed-demo.ts` را **نه**. اگر دمو داخل seed پایه برود، دادهٔ ساختگی روی سرور مشتری می‌نشیند.
- **مبالغ `BigInt` و واحد ریال.** `BigInt` در JSON سریال نمی‌شود؛ اگر لاگ می‌گیری `.toString()` بزن وگرنه seed با `TypeError` می‌افتد.

**تست پذیرش:** روی **هاست**:
```bash
pnpm --filter @atlas/database db:seed:smart-org
pnpm --filter @atlas/database db:seed:demo:smart-org
pnpm --filter @atlas/database db:seed:smart-org     # بار دوم — باید idempotent باشد
docker compose -f docker-compose.dev.yml exec -T db psql -U atlas -d smart_org_db -tAc \
 'select (select count(*) from "User"), (select count(*) from "Workspace"), (select count(*) from "Membership"),
         (select count(*) from "DocumentType"), (select count(*) from "Lead"), (select count(*) from "Document"),
         (select count(*) from "Installment"), (select count(*) from "Expense")'
```
**شرط قبولی:** اجرای دوم بدون خطا و **بدون افزایش هیچ شمارنده‌ای** تمام شود (idempotent)، و شمارنده‌ها: `User ≥ 1` · `Workspace = 2` · `Membership = 2` · `DocumentType = 10` · `Lead ≥ 15` · `Document ≥ 7` · `Installment ≥ 4` · `Expense ≥ 3`. **و** شمارهٔ موبایل و رمز کاربر seed در خروجی چاپ شده باشد (عیناً در گزارش نهایی بنویسش — کارت ۵ و ۸ لازمش دارند).

**دامنهٔ کامیت:** فقط دو فایل seed، پیشوند `feat(smart-org):`
**وضعیت:** ⚠️ کد کامیت شد (`f73b1971`)، **تست پذیرش اجرا نشد** — کارگر با سقف نرخ حساب (۴۲۹) کشته شد، نه با خطای کارت.
**آنچه ناتمام ماند (ثبت مدیر `SMO-M2`، ۱۴۰۵/۰۷/۱۸):** کارگر لحظهٔ مرگ داشت `import 'dotenv/config'` را به هر دو فایل اضافه می‌کرد و آن تغییر **در کامیت نیست** — `seed.ts` از `process.cwd()` اجرا می‌شود که `packages/core/database/` است، ولی `.env` در ریشهٔ مخزن است. پس seed ممکن است `SMART_ORG_DATABASE_URL` را پیدا نکند. **مالکیت این دو فایل برای همین یک اصلاح به کارت ۵ منتقل شد** (همان الگوی انتقال مالکیت `sidebar-header.tsx`)؛ کارت ۵ به کاربر seed نیاز دارد و تست بند ۳ آن superset تست این کارت است.
**اعتبار کاربر seed (برای تست بند ۳ کارت ۵):** موبایل `09120000001` · رمز `atlas1234` (`seed.ts:27-28`).
**انحراف گزارش‌شده:** —

---

## کارت ۴ — `@atlas/workspace`: مدل دامنه‌ای محیط کاری در هسته (ت۲۶)

**مالکیت:** `packages/core/workspace/**` (کل پکیج جدید)
**مالک نیست:** `packages/core/ui/**` (کارت ۶) · `apps/**` (کارت ۵) · `pnpm-workspace.yaml` (نیازی نیست — `packages/core/*` از قبل glob شده، راستی‌آزمایی شد).

**کپی از:** `packages/core/entitlements/` — **مرجع ساختاری، نه محتوایی.** دقیقاً همان شکل پکیج را بردار: `package.json` با `"main": "./src/index.ts"` و `"types"` و `"exports"`، پوشهٔ `src/` با `index.ts`/`types.ts`، و پوشهٔ `src/__checks__/` با یک اسکریپت `tsx` قابل اجرا (`packages/core/entitlements/src/__checks__/plan-model.check.ts` — راستی‌آزمایی شد). آن پکیج دقیقاً همان کاری را می‌کند که این باید بکند: موتور جنریک بدون I/O و بدون وابستگی به Prisma یا Next، که اپ رشته‌های خودش را تزریق می‌کند.

**مرجع مدل:** `~/projects/shaback` — **مخزن جدا، فقط خواندن، هرگز هیچ دستور `git` در آن نزن.** بک‌اندش پایتون است پس **مرجع مدل است نه مرجع کد**. قاعدهٔ انتخاب محیط فعال را عیناً از `frontend/store/workspaceStore.ts` → `resolveActiveWorkspaceId` بردار، چون ترتیبش در عمل جواب داده: **ذخیره‌شده (اگر هنوز در فهرست باشد) ← محیطی که کاربر مالکش است ← اولین محیط.**

**دامنهٔ فاز ۰ (ت۲۶):** مدل + تایپ‌ها + `WorkspaceAdapter` + قاعدهٔ انتخاب محیط فعال + قاعدهٔ گارد نقش/قابلیت. صفحات اعضا و تیم‌ها فاز ۱ — ولی **باز هم در هسته**، نه در اپ.

**مهم:**
- **نامش `@atlas/workspace` است، `@atlas/tenant` نه** (ت۲۶). `Tenant` در `ai-print` معنای دیگری دارد (یک سایت وردپرسی) و هم‌نامی دو مفهوم گران‌ترین نوع ابهام است. هیچ‌جای این پکیج کلمهٔ `tenant` نباید به معنای «محیط کاری» به کار برود.
- **جنریک روی چهار محور** (بخش ۹-۳ سند استخراج — هر چهارتا از تفاوت واقعی شبک/`smart-org` درآمده، نه از تصور):
  (۱) **مجموعهٔ نقش پارامتر است، نه enum هاردکد.** شبک ۳ نقش تخت دارد، `smart-org` پنج نقش + ۱۲ واحد + `PermissionGrant`. اگر core با ۳ نقش نوشته شود، `smart-org` نمی‌تواند مصرفش کند و پیادهٔ سوم متولد می‌شود.
  (۲) **قابلیت از یک تابع تزریقی `capabilitiesOf(workspace)` می‌آید، نه از `switch` روی نوع محیط.**
  (۳) **`WorkspaceAdapter` تنها مرز با داده است** — قرارداد `docs/core/architecture/FEATURE_PACKAGES.md` §۲.
  (۴) **راهبرد ذخیرهٔ محیط فعال تزریقی است** (`storage: 'local' | 'cookie'`). on-prem و چندکاربره کوکی سمت سرور می‌خواهند؛ شبک `localStorage` دارد.
- **⚠️ `core` هرگز از `features` یا `api` import نمی‌کند** (`FEATURE_PACKAGES.md`، جهت وابستگی `core ← features ← api ← apps`). یعنی این پکیج **حق ندارد** هیچ کلاینت backendی، هیچ `@prisma/*`ای و هیچ چیزی از `next` را import کند — فقط adapter تزریقی. همین است که بعداً شبکِ پایتون را قابل وصل می‌کند.
- **دامنهٔ پوشش را از فهرست B4 `docs/shaback/PACKAGES.md` §۲ بردار:** `workspaceStore`, `use-workspace-capabilities`, `workspace-access-guard`, صفحات `workspace/{all,create,edit,members,teams}`. اگر کمتر ساخته شود، شبک بعداً دوباره خودش می‌نویسد و کپی دوم متولد می‌شود. فاز ۰ = منطق و تایپ‌های همهٔ این‌ها در core؛ صفحاتش فاز ۱. `subscription-locked-overlay` لازم نیست ولی معماری‌اش را نبند.
- **هیچ رشتهٔ فارسی در این پکیج هاردکد نشود.** واژهٔ کاربرپسند «محیط کاری» است (نه «فضای کاری» که خود شبک ناسازگار دارد) ولی جایش در `i18n` اپ است.
- **بعد از ساخت پکیج، `pnpm install` روی هاست الزامی است** (تلهٔ ۲ PLAN §۴) — کانتینر dev پوشهٔ `./node_modules` هاست را mount می‌کند، پس بدون install روی هاست هیچ کانتینری این پکیج را نمی‌بیند.

**تست پذیرش:** روی **هاست**:
```bash
pnpm install
pnpm --filter @atlas/workspace exec tsc --noEmit
pnpm --filter @atlas/workspace check       # اسکریپت __checks__، الگوی @atlas/entitlements
```
**شرط قبولی:** `tsc --noEmit` بدون خطا، و اسکریپت `check` برای **هر سه** حالت قاعدهٔ انتخاب محیط فعال `PASS` چاپ کند — (الف) ذخیره‌شده معتبر است ← همان، (ب) ذخیره‌شده دیگر در فهرست نیست ← محیطی که کاربر مالکش است، (ج) مالک هیچ‌کدام نیست ← اولین محیط — به‌علاوهٔ حداقل دو حالت گارد قابلیت (نقشی که دارد / نقشی که ندارد). خروجی نباید هیچ `FAIL` داشته باشد.

**دامنهٔ کامیت:** فقط `packages/core/workspace/**` (+ `pnpm-lock.yaml` اگر `pnpm install` عوضش کرد)، پیشوند `feat(core):`
**وضعیت:** ✅ `e18c74c5`. `tsc --noEmit` پاک، اسکریپت `check` هر دو گروه سناریو ✅ بدون `FAIL`.
**export هایی که کارت ۵ و ۶ مصرف می‌کنند:** `WorkspaceId`, `UserId`, `WorkspaceLike`, `WorkspaceMembership<Role>`, `CapabilitiesOf<W,Cap>`, `WorkspaceAdapter<W,Role>`, `ActiveWorkspaceStorageKind`, `ActiveWorkspaceStorage`, `createLocalActiveWorkspaceStorage`, `resolveActiveWorkspaceId`, `hasRole`, `hasWorkspaceCapability`.
**انحراف گزارش‌شده:** (۱) **بهتر از کارت — و کارت را تصحیح می‌کند:** `tsconfig.json` را اضافه کرد که در مرجع ساختاری `@atlas/entitlements` **نیست**؛ بدون آن `tsc --noEmit` خالی هیچ tsconfig ای پیدا نمی‌کند، راهنمای CLI چاپ می‌کند و با کد ۱ بیرون می‌آید — یعنی **تست پذیرش این کارت بی‌صدا یک no-op بود**. 🔧 `@atlas/entitlements` همین شکاف را دارد و یک کارت `impl-chore` جدا می‌خواهد. (۲) یک باگ واقعی narrowing در `hasWorkspaceCapability` که همان typecheckِ تازه‌کارشده پیدا کرد (`instanceof Set` روی `ReadonlySet | readonly[]` narrow نمی‌کرد) → `Array.isArray`. (۳) پوشش `check` از حداقلِ کارت بیشتر است.
**⚠️ وضعیت lockfile — راستی‌آزمایی‌شده توسط `impl-verify`:** `pnpm install --frozen-lockfile --lockfile-only` → `Already up to date`، exit 0، و `pnpm-workspace.yaml` دست‌نخورده. یعنی **lockfile سازگار است و بیلد Docker پروداکشن نمی‌شکند** (آن‌ها با `--frozen-lockfile` اجرا می‌شوند). churn `(@babel/core@7.29.0)` همان اثر جانبی افزودن importer جدید است، نه drift بی‌ربط. **دو یافتهٔ جانبی → کارت ۱۲ پایین.**

---

## کارت ۵ — اسکلت اپ روی پورت ۳۰۱۹، لایهٔ `demo1`، برند ایزوله

**مالکیت:** `apps/smart-org/**` **به‌جز** `prisma/**` و `lib/authz/**` و `app/dashboard/leads/**` و `app/api/leads/**` · **کل `docker-compose.dev.yml`** · خط `dev:smart-org` در `package.json` ریشه · ردیف `smart-org` در `.claude/launch.json`
**مالک نیست:** اسکیما (کارت ۲) · `docker-compose.prod.yml` و `docker/docker-bake.hcl` (کارت ۱۱) · `packages/core/**` (کارت ۴ و ۶).
**⚠️ `apps/smart-org/components/layouts/sidebar/sidebar-header.tsx` را می‌سازی (فقط لوگو از `branding`) و بعد از کامیت این کارت، مالکیتش به کارت ۶ منتقل می‌شود.** خودت سوییچر را نگذار.

**کپی از:**
- **ساختار اپ، `lib/db.ts`, `next.config.ts`, `tsconfig.json`, `proxy.ts`, `postcss.config.mjs`, `eslint.config.js`:** `apps/mizban/**`. `apps/mizban/lib/db.ts` (۱۷ خط) → `SMART_ORG_DATABASE_URL` و `@prisma/smart-org-client`.
- **auth:** `apps/vakil-yar/lib/auth.ts` — **نه `apps/mizban/lib/auth.ts`**. دلیل: mizban با `username`/`password` وارد می‌شود، ولی `User` این اپ `mobile @unique` دارد و مدل «OTP پیش‌فرض، رمز عبور جایگزین» + نقش از `Membership` (نه یک `role` تخت روی `User`) + `PlatformAdmin` با `platformRole` را **وکیل‌یار از قبل دقیقاً دارد**. در فاز ۰ فقط شاخهٔ رمز عبور را زنده کن؛ OTP فاز ۱.
- **`app/api/auth/[...nextauth]/route.ts`:** `apps/mizban/app/api/auth/[...nextauth]/route.ts` (۵ خط).
- **`app/api/health/route.ts`:** `apps/etebar/app/api/health/route.ts` (۴ خط) — `app: 'smart-org'`. **`apps/mizban` اصلاً health route ندارد** (راستی‌آزمایی شد)، پس مرجعش etebar است.
- **`config/settings.config.ts`:** `apps/vakil-yar/config/settings.config.ts` (۲۱ خط) — `layout: 'demo1'`. **`bazaar` روی `layout-14` است و مرجع نیست.**
- **`config/branding.ts`:** `apps/vakil-yar/config/branding.ts` (نسخهٔ کامیت‌شده). `apps/payroll/config/branding.ts` هم همان الگوست ولی **امروز untracked است و مال نشست دیگری** — به آن دست نزن.
- **پوستهٔ صفحه:** از `@atlas/ui` مصرف کن، کپی per-app نساز: `Sidebar`، `Footer`، `HeaderUserMenu`، `HeaderBreadcrumb`، `UserAvatar` — هر پنج‌تا از `packages/core/ui/index.ts` export شده‌اند (راستی‌آزمایی شد).
- **بلاک سرویس در `docker-compose.dev.yml`:** بلاک `bazaar` (خطوط ۵۸۶–۶۳۹) — **نه بلاک `vakil-yar`.** دلیل در بند «مهم» پایین.
- **حالت موبایل:** `apps/vakil-yar/components/layouts/bottom-nav/bottom-nav.tsx` (۱۵۱ خط، راستی‌آزمایی شد). ت۷ — سعید روی حالت موبایل مترونیک در وکیل‌یار و شبک وقت زیاد گذاشته؛ **از نو طراحی نکن.**

**مهم:**
- **⚠️ تلهٔ ۱ PLAN §۴ — این گران‌ترین تلهٔ این کارت است.** بلاک `vakil-yar` خط ۶۵۴ `NEXTAUTH_URL: "http://localhost:3009"` را **هاردکد** دارد؛ اگر کپی‌اش کنی ورود از گوشی و از هر دستگاه دیگر شبکه می‌شکند. بلاک `bazaar` راه درست را دارد: `AUTH_TRUST_HOST: "true"` + `NEXTAUTH_URL: "${BAZAAR_NEXTAUTH_URL}"`. برای این اپ: `AUTH_TRUST_HOST: "true"` + `NEXTAUTH_URL: "${SMART_ORG_NEXTAUTH_URL}"`. `${...}` **فقط** از شل یا `.env` ریشه خوانده می‌شود، **هرگز از `env_file:`** — `.env` ریشه از قبل symlink به `.env.development` است. در بازار همین تله `Invalid URL` و ۵۰۰ شدن صفحهٔ لاگین را ساخت.
- **پورت `'3019:3000'`** (ت۱۴). ✅ `preflight --port 3019` سبز است، هم در compose هم روی هاست. **«آزاد بعدی ۳۰۱۰» در `CHECKLIST.md` کهنه است** — `apps/vakil-yar/package.json` آن را گرفته. **۳۰۱۵ رزرو شبک می‌ماند.** در `package.json` اپ: `"dev": "next dev -p 3019"` و `"start": "next start -p 3019"`.
- **بلاک compose امروز هیچ اپی `healthcheck` ندارد** (راستی‌آزمایی شد) — پس `docker compose ps` هیچ‌وقت `healthy` چاپ نمی‌کند و بند ۱ سه‌تایی PLAN §۵ غیرقابل‌مشاهده می‌ماند. **برای این سرویس یک `healthcheck` روی `/api/health` بگذار** تا «کانتینر سالم» واقعاً یک شرط قابل‌مشاهده باشد، نه یک ادعا.
- **⚠️ تلهٔ ۳ PLAN §۴ — برای این اپ بحرانی‌تر از حد معمول.** پکیج‌های `packages/core` که `main` را به سورس `.ts` می‌دهند در dev کار می‌کنند و در ایمیج پروداکشن با Node خالی می‌شکنند. `@atlas/workspace` (کارت ۴) دقیقاً از این نوع است. پس **هم** در `next.config.ts` → `transpilePackages` **و هم** در `tsconfig.json` → `compilerOptions.paths` باید بیاید، کنار `@atlas/database`, `@atlas/auth`, `@atlas/types`, `@atlas/config`, `@atlas/ui`, `@atlas/persian-date`. الگوی هر دو در `apps/mizban/next.config.ts` و `apps/mizban/tsconfig.json`. در دیپلوی کالاپیکس پنج کرش پشت سر هم از همین ریشه بود.
- **`outputFileTracingIncludes` را یادت نرود:** `'/**': ['../../node_modules/@prisma/smart-org-client/**/*']` — بدون این، خروجی `standalone` کلاینت Prisma را ندارد و کارت ۱۱ می‌ترکد.
- **`pnpm install` روی هاست بعد از ساخت `package.json` اپ** (تلهٔ ۲).
- **ت۱ — هیچ رشتهٔ برند در کد هاردکد نشود.** نام محصول ممکن است بعد از فاز ۱ عوض شود؛ همه‌چیز از `config/branding.ts` می‌آید تا تغییر نام یک فایل باشد نه یک مهاجرت. مسیر پوشه و نام پکیج `@atlas/smart-org` عمداً دست‌نخورده می‌مانند.
- **تلهٔ ۱۰ PLAN §۴:** CSS جمع‌شدن sidebar مترونیک در برابر utilityهای Tailwind می‌بازد، و `--mono` متغیرِ تعریف‌شده در **اپ** است نه چیزی که از مترونیک بیاید — در `globals.css` خودت تعریفش کن.
- **تلهٔ ۴ PLAN §۴:** `getUserMedia` روی `http://192.168.x.x:3019` کار نمی‌کند (مبدأ امن نیست). در فاز ۰ چیزی دوربین نمی‌خواهد، ولی اگر جایی گذاشتی باید تشخیص بدهد و **پیام فارسی** بدهد، نه کرش.

**تست پذیرش:** **سه بند، هر سه لازم — این کارت حامل بند ۱ و ۲ تعریف «تمام شد» فاز ۰ است.**

۱. روی **هاست**: `pnpm install && pnpm --filter @atlas/smart-org exec tsc --noEmit` بدون خطا.
۲. **کانتینر**:
```bash
docker compose -f docker-compose.dev.yml up -d --build smart-org
docker compose -f docker-compose.dev.yml ps smart-org
curl -fsS http://localhost:3019/api/health
```
**شرط:** `ps` وضعیت `Up (healthy)` نشان بدهد، و `curl` دقیقاً `{"status":"ok","app":"smart-org"}` با کد ۲۰۰ برگرداند.
۳. **مرورگر واقعی، نه curl:** `http://localhost:3019/login` را باز کن، با موبایل و رمز کاربر seed کارت ۳ وارد شو، و به `/dashboard` برس. **شرط قبولی:** صفحهٔ `/login` کد ۲۰۰ بدهد (نه ۵۰۰)، ورود موفق باشد، داشبورد با پوستهٔ `demo1` و نام برند از `config/branding.ts` رندر شود، و در کنسول مرورگر هیچ خطای قرمزی نباشد. **اسکرین‌شات را در گزارش نهایی بگذار.**

> **چرا بند ۳ اجباری است:** در بازار نشست اسکلت `/api/health` را ۲۰۰ گرفت و گزارش «تمام شد» داد، ولی صفحهٔ لاگین ۵۰۰ می‌داد و علتش فقط با باز کردن واقعی صفحه پیدا شد. **«typecheck پاک است» تعریف تمام‌شدن نیست.**

**دامنهٔ کامیت:** فقط مسیرهای بالا، پیشوند `feat(smart-org):`
**وضعیت:** ⬜
**انحراف گزارش‌شده:** —

---

## کارت ۶ — سوییچر محیط کاری و گارد دسترسی در `packages/core/ui`

**مالکیت:** `packages/core/ui/components/workspace/**` · خطوط export مربوطه در `packages/core/ui/index.ts` · `apps/smart-org/components/layouts/sidebar/sidebar-header.tsx` (**بعد از کامیت کارت ۵ به تو منتقل شده**)
**مالک نیست:** `packages/core/workspace/**` (کارت ۴ — منطق آن‌جاست، این‌جا فقط UI) · بقیهٔ `apps/smart-org/**` (کارت ۵).

**کپی از:**
- **شکل و جای قرارگیری:** `vendor/metronic/metronic-tailwind-react-demos/app/components/layouts/demo1/components/sidebar-header.tsx` (۶۴ خط، راستی‌آزمایی شد) — سوییچر کنار لوگو در سربرگ سایدبار `demo1` می‌نشیند.
- **رفتار:** `apps/bazaar/components/layouts/layout-14/components/org-switcher.tsx` (راستی‌آزمایی شد) — **⚠️ این تنها پیادهٔ موجود در مخزن است ولی روی `layout-14` است نه `demo1`.** رفتارش را بردار (فهرست، انتخاب، ماندگاری)، markupش را نه.
- **پوستهٔ میزبان:** `packages/core/ui/components/layouts/sidebar.tsx` — سوییچر باید با همان قراردادِ `logo`/`isCollapsed` این کامپوننت جفت شود.

**چرا `impl-metronic` و نه `impl-feature`:** این کارت ظاهرش «یک کامپوننت» است ولی در عمل یک نگاشت سطربه‌سطر بین دو لایهٔ متفاوت مترونیک است — تنها مرجع درون‌مخزنی روی `layout-14` است و مقصد `demo1`. حجم بالای قضاوت‌های ریز («کدام کلاس معادل است، کدام drift عمدی است، در حالت جمع‌شده چه می‌شود») دقیقاً همان چیزی است که در فاز ۱۶ بازار یک نشست Sonnet را به ۱۱۶۸ پیام رساند و رها شد. جدول §۳ `IMPLEMENTATION_MANAGEMENT.md` صریح است: **هر کارت از جنس «از مترونیک کپی کن»، هر قدر هم مکانیکی به نظر برسد، `impl-metronic` روی Opus.**

**مهم:**
- **این کامپوننت در `packages/core/ui` می‌نشیند، نه در اپ (ت۱۳).** امروز `packages/core/ui` هیچ سوییچری export نمی‌کند (راستی‌آزمایی شد) و سه پیادهٔ پراکنده بیرون از آن هست. **سوییچر تنها قطعهٔ غایب پوستهٔ صفحه است** — بقیه (`Sidebar`, `Footer`, `HeaderUserMenu`, `HeaderBreadcrumb`, `UserAvatar`) از قبل هستند. اگر این را در اپ بسازی، کپی چهارم متولد می‌شود.
- **منطق از `@atlas/workspace` می‌آید، این‌جا تکرار نشود.** `resolveActiveWorkspaceId` و قاعدهٔ قابلیت در کارت ۴ است؛ این کامپوننت فقط مصرف‌کننده است.
- **هیچ رشتهٔ فارسی هاردکد نشود** — همه از `react-i18next` مثل `packages/core/ui/components/layouts/sidebar.tsx`.
- **حالت جمع‌شدهٔ سایدبار:** تلهٔ ۱۰ PLAN §۴ — CSS جمع‌شدن مترونیک در برابر utilityهای Tailwind می‌بازد. در حالت `isCollapsed` سوییچر باید فقط آیکون/حرف اول را نشان بدهد و نشکند.
- **گارد مسیر (`WorkspaceAccessGuard`)** هم همین‌جاست: وقتی کاربر به محیطی که عضوش نیست بخورد، به‌جای ۵۰۰ یا صفحهٔ خالی، حالت خالیِ ترجمه‌شده نشان داده شود. الگوی حالت خالی: `ComingSoon` در `packages/core/ui/components/common/coming-soon.tsx:89` (راستی‌آزمایی شد).

**تست پذیرش:** روی **هاست** `pnpm --filter @atlas/ui exec tsc --noEmit` بدون خطا، سپس **در مرورگر واقعی** روی اپِ در حال اجرا:
```
http://localhost:3019/dashboard
```
**شرط قبولی:** در سربرگ سایدبار سوییچر دیده شود و **هر دو** محیط کاری seed کارت ۳ را فهرست کند؛ انتخاب محیط دوم صفحه را روی همان محیط بارگذاری کند و **بعد از رفرش هم روی همان بماند** (ماندگاری کار کند)؛ سایدبار را جمع کن، سوییچر بشکند نباشد؛ و مسیر یک محیط کاری که کاربر عضوش نیست، حالت خالیِ فارسی بدهد نه ۵۰۰. **اسکرین‌شات هر سه حالت (باز، جمع‌شده، حالت خالی) در گزارش.**

**دامنهٔ کامیت:** فقط مسیرهای بالا، پیشوند `feat(ui):`
**وضعیت:** ⬜
**انحراف گزارش‌شده:** —

---

## کارت ۷ — قاعدهٔ رؤیت‌پذیری سند (چون `Document` ستون `workspaceId` ندارد)

**مالکیت:** `apps/smart-org/lib/authz/**` (شامل `document-scope.ts` و `__checks__/`)
**مالک نیست:** اسکیما (کارت ۲) · بقیهٔ `apps/smart-org/**` (کارت ۵).

**کپی از:** الگوی اسکریپت check از `packages/core/entitlements/src/__checks__/plan-model.check.ts` (راستی‌آزمایی شد): یک فایل `tsx` قابل اجرا که سناریوها را می‌سنجد و `PASS`/`FAIL` چاپ می‌کند، بدون هیچ زیرساخت تستی. مرجعِ خود قاعده: `docs/smart-org/notes/data-model-extraction.md` بخش **۴-۳** (خطوط ۱۳۴۱–۱۳۶۴) — فرمول چهارخطی، عیناً.

**چرا این کارت در فاز ۰ است هرچند هنوز صفحهٔ سندی وجود ندارد:** تلهٔ ۸ PLAN §۴ می‌گوید **هر نشستی که سند را لمس می‌کند غریزتاً یک ستون `workspaceId` رویش می‌گذارد.** تنها پادزهرِ ماندگار این است که رزولور درست از روز اول در مخزن باشد و یک اسکریپت اجراشدنی ثابت کند کار می‌کند. اگر فاز ۱ با آن شروع کند، بحث دوباره باز نمی‌شود.

**مهم:**
- **فرمول دقیقاً این است، نه خلاصه‌ای از آن:**
  ```
  visibleWorkspaceIds(document) =
        { dp.workspaceId        | dp ∈ DocumentParty(document), dp.workspaceId ≠ NULL }
      ∪ { p.linkedWorkspaceId   | dp ∈ DocumentParty(document), p = dp.party, p.linkedWorkspaceId ≠ NULL }
      ∪ { p.ownerWorkspaceId    | dp ∈ DocumentParty(document), p = dp.party }
      ∪ { document.stewardWorkspaceId, document.createdByWorkspaceId }
  ```
  سطر سوم تضمین می‌کند سند برای سازندهٔ پرونده هم دیده شود. **سطر دوم همان است که «ارتقای پروندهٔ مشتری به محیط کاری» را بدون هیچ مهاجرت داده کار می‌اندازد** (§۸.۵ بریف) — یعنی یک `UPDATE` روی `Party.linkedWorkspaceId`، نه یک اسکریپت مهاجرت.
- **⚠️ تلهٔ عملکرد که باید در کامنت بنویسی:** این قاعده یعنی «فهرست اسناد من» یک `JOIN` روی `DocumentParty` است، نه `WHERE workspaceId = ?`. ایندکس‌های `@@index([workspaceId, state])` و `@@index([partyId])` روی `DocumentParty` برای همین گذاشته شده‌اند. **اگر روزی کند شد، راه‌حل یک جدول مشتقِ `DocumentVisibility` است — نه برگرداندن `workspaceId` به `Document`.**
- **صندوق ورودی هم همین‌جاست:** `DocumentParty WHERE workspaceId = ? AND state IN (PENDING, VIEWED, EDIT_REQUESTED)`.
- **تعریف ماشینی نهایی‌شدن (ت۱۹) هم همین‌جا:** `FINALIZED` ⟺ هیچ `DocumentParty` با `approvalRequired = true` و `state ≠ APPROVED` نمانده **و** هیچ `DocumentEditRequest` با `status = OPEN` نیست. «کدام نقش اصلی است» از `DocumentType.partyRoles` می‌آید — **در قالب می‌نشیند نه در کد**، پس با قالب جدید بدون migration عوض می‌شود. هیچ فهرست نقشی را در این فایل هاردکد نکن.
- **این فایل عمداً به `packages/core` نمی‌رود** (بخش ۹-۴ سند استخراج): «سند بدون `workspaceId`» یک تصمیم محصولیِ `smart-org` است، نه یک primitive. بردنش به core یعنی تحمیل مدل سند به هر اپی که فقط سوییچر می‌خواهد.

**تست پذیرش:** روی **هاست**، روی دادهٔ واقعیِ seed‌شده (نه mock):
```bash
pnpm --filter @atlas/smart-org exec tsx lib/authz/__checks__/document-scope.check.ts
```
**شرط قبولی:** خروجی برای **هر شش** سناریو `PASS` باشد و هیچ `FAIL` نداشته باشد:
۱. سند با دو طرفِ پلهٔ ۱ ← هر دو محیط کاری می‌بینند.
۲. طرف پلهٔ ۳ (`partyId` پر، `workspaceId` خالی) ← فقط محیط کاری مالکِ پرونده می‌بیند.
۳. محیط کاری ثالثِ بی‌ربط ← **نمی‌بیند**.
۴. راهبر و سازنده ← همیشه می‌بینند، حتی اگر در `DocumentParty` نباشند.
۵. **ارتقا:** `Party.linkedWorkspaceId` را روی یک محیط کاری جدید بگذار ← همان سند **بدون هیچ تغییر دیگری** برای آن محیط دیده شود (این بند قلب §۸.۵ است).
۶. کوئری روی `information_schema` تأیید کند `Document` ستون `workspaceId` ندارد.

**دامنهٔ کامیت:** فقط `apps/smart-org/lib/authz/**`، پیشوند `feat(smart-org):`
**وضعیت:** ⬜
**انحراف گزارش‌شده:** —

---

## کارت ۸ — برش عمودی: سرنخ (Lead) روی دادهٔ واقعی

**مالکیت:** `apps/smart-org/app/dashboard/leads/**` · `apps/smart-org/app/api/leads/**`
**مالک نیست:** `apps/smart-org/package.json` — **هر dependency جدید را از مالک کارت ۵ درخواست کن، خودت اضافه نکن** (PLAN §۵ ردیف C). · اسکیما (کارت ۲) · `lib/authz` (کارت ۷).

**کپی از:** `apps/vakil-yar/app/dashboard/**` برای الگوی صفحهٔ فهرست/جزئیات/فرم روی `demo1` و `apps/bazaar/app/api/invoices/route.ts` (۳۱۰ خط) برای شکل route handler با تراکنش. جدول و فیلتر و صفحه‌بندی از `@atlas/ui` بیاید (`use-persisted-table-state`, `sample-data-table` از `packages/core/ui/index.ts` export شده‌اند).

**دامنه:** CRUD کامل `Lead` — فهرست با فیلتر روی `stage` و `source`، ساخت، ویرایش، تغییر مرحله، حذف. **فقط `Lead`** — پروپوزال و قرارداد فاز ۱‌اند. این کارت حامل **بند ۳ تعریف «تمام شد» فاز ۰** است.

**مهم:**
- **`Lead` بر خلاف `Document` ستون `workspaceId` **دارد** و باید داشته باشد.** قاعدهٔ «بدون `workspaceId`» فقط و فقط مال `Document` است. هر کوئری این کارت باید به محیط کاری فعال scope شود، وگرنه دادهٔ دو مشتری قاطی می‌شود.
- **مقادیر `source` ساختگی نباشند** — این‌ها از مخزن واقعی درآمده‌اند: `divar` · `eitaa_channel` · `rubika_channel` · `referral` · `exhibition` · `inbound_call` · `partner`. (قاعدهٔ خانگی: ایتا/بله/روبیکا به‌جای تلگرام/واتساپ/اینستاگرام.)
- **`estimatedValue` از نوع `BigInt` است و واحدش ریال.** `BigInt` در `JSON.stringify` می‌ترکد — در route handler باید صریحاً به رشته تبدیل شود، وگرنه API با `TypeError: Do not know how to serialize a BigInt` پنجاه‌صد می‌دهد. این شایع‌ترین شکستِ اولین PR روی این اسکیماست.
- **⚠️ تلهٔ ۵ PLAN §۴ — «بیشینه + ۱» زیر بار هم‌زمان.** این کارت خودش شمارنده ندارد، **ولی** اگر جایی شمارهٔ رسمی تولید کردی (تبدیل سرنخ به سند) الگوی درست `pg_advisory_xact_lock` است، در `apps/bazaar/app/api/invoices/route.ts:215`. **تلاش مجدد کافی نیست** — در تست واقعی با ۸ فروش هم‌زمان، ۲ مورد حتی بعد از ۵ بار تلاش هم شکست خورد. این اپ حداقل سه شمارنده خواهد داشت (قرارداد، فاکتور، دبیرخانه).
- **دادهٔ نمونه و «به‌زودی» قابلیت درجه‌یک است، نه یک دکمهٔ فرعی** (بریف §۳.۵). اگر محیط کاری سرنخی ندارد، `SampleDataNotice` (`packages/core/ui/components/common/coming-soon.tsx:179`، راستی‌آزمایی شد) نشان داده شود، نه یک جدول خالی.
- **ت۲۵ — مخاطب پرسنل مشتری است، نه اپراتور ما.** متن‌ها و جریان‌ها برای کارمند فروش نوشته شوند.
- **موبایل:** پایهٔ واکنش‌گرای مترونیک کافی است (ت۷)، تلاش mobile-first جدا لازم نیست. مرجع `apps/vakil-yar/components/layouts/bottom-nav/bottom-nav.tsx`.

**تست پذیرش:** **در مرورگر واقعی**، روی کانتینرِ در حال اجرا، با کاربر seed:
```
http://localhost:3019/dashboard/leads
```
۱. فهرست، سرنخ‌های دمو کارت ۳ را نشان بدهد (≥۱۵ ردیف)، و فیلتر `stage` و `source` عدد را عوض کند.
۲. یک سرنخ جدید بساز با منبع `exhibition` و مبلغ برآوردی ۱۲٬۰۰۰٬۰۰۰ ریال.
۳. ویرایشش کن و مرحله‌اش را به `QUALIFIED` ببر.
۴. حذفش کن.
سپس روی **هاست**:
```bash
docker compose -f docker-compose.dev.yml exec -T db psql -U atlas -d smart_org_db -tAc \
  "select stage, count(*) from \"Lead\" group by stage order by 1"
```
**شرط قبولی:** هر چهار عملیات در مرورگر بدون خطای قرمز کنسول انجام شود، تغییرات **بعد از رفرش بمانند**، و خروجی `psql` تغییر مرحله را نشان بدهد. **اسکرین‌شات فهرست + فرم در گزارش.** «کامپایل شد» قبولی نیست.

**دامنهٔ کامیت:** فقط دو مسیر بالا، پیشوند `feat(smart-org):`
**وضعیت:** ⬜
**انحراف گزارش‌شده:** —

---

## کارت ۹ — اسکیمای سنجش در `ai-hub` (ت۵): `UsageRecord`، `AiQuota`، `AiQuotaCounter`

**مالکیت:** `packages/core/database/prisma/ai-print/**`
**مالک نیست:** `packages/core/database/package.json` (کارت ۱ — اسکریپت `db:migrate:ai-print` را همان اضافه می‌کند) · `services/ai-print-api/**` (کارت ۱۰) · `docker-compose.dev.yml` (کارت ۵ — اگر لازم شد از او درخواست کن).

**کپی از:** `docs/smart-org/notes/data-model-extraction.md` بخش **۸-۲ و ۸-۳** (خطوط ۱۵۵۲–۱۶۸۵) — دو ستون روی `Tenant` به‌علاوهٔ سه مدل و سه enum، آمادهٔ کپی. ساختار فعلی: `packages/core/database/prisma/ai-print/schema.prisma` (۲۳۶ خط، راستی‌آزمایی شد) که از قبل `Tenant` (با `apiToken` یکتا، `defaultProvider`، `marginPercent`، `manualUsdToTomanRate`)، `TenantProviderConfig` (کلید AES-256-GCM، `costUsdStandard`/`costUsdPremium`)، `PricingRule` و `ExchangeRate` دارد.

**مهم:**
- **این یک افزودن است، نه یک سیستم موازی** (ت۵). زیربنای قیمت‌گذاری و کلید کامل است؛ چیزی که نیست **رکورد مصرف و سقف** است. هیچ جدول Tenant دومی نساز.
- **⚠️ تلهٔ هم‌نامی که باید قبل از هر چیز حل شود (بخش ۸-۲).** `Tenant` امروز یعنی «یک سایت وردپرسی» — چون `domain`, `webhookUrl`, `webhookSecret` دارد. اگر محیط‌های کاری `smart-org` را بدون تفکیک همان‌جا بریزی، دو مفهوم قاطی می‌شوند و **گزارش شریک (ت۴) از همان اول غلط درمی‌آید**. راه‌حل: `enum TenantKind { WORDPRESS_SITE, ATLAS_APP_WORKSPACE }` + `kind` با `@default(WORDPRESS_SITE)` + `appKey String?` + `externalWorkspaceId String?` + `@@unique([appKey, externalWorkspaceId])`. **`@default` حیاتی است** — بدون آن `db push` روی ردیف‌های موجود می‌افتد.
- **⚠️ دو ستون on-prem که در متن بخش ۸-۳ هست و راحت جا می‌افتد:** `UsageRecord.installationId String?` (`NULL` = همین نصب) و `UsageRecord.syncedAt DateTime?` (`NULL` = هنوز sync نشده). **بدون `installationId`، رکوردهای چند نصب on-prem بعد از sync قابل تفکیک نیستند.** به‌علاوه `@@index([syncedAt])`.
- **`AiQuota.limitRial` از نوع `BigInt` است و سقف ریالی است، نه توکنی** — چون قرارداد فروش می‌گوید «سقف مصرف ماهانه با مبلغ مشخص».
- **`AiQuota.planKey` عمداً `String?` است** (ت۲۴): مکانیزم ساخته می‌شود، عددها داده‌اند نه کد. عدد واقعی بعد از دیدن مصرف واقعی وارش گذاشته می‌شود، بدون migration. الگوی ثبت‌شده: `Subscription.planKey` در `prisma/vakil-yar/schema.prisma:221`.
- **`AiQuotaCounter` یک بهینه‌سازی نیست، یک تعهد قراردادی است.** اعمال سقف باید **یک خواندن یک‌ردیفی** باشد، نه `SUM` روی `UsageRecord`. `@@unique([tenantId, period, periodStart])` دقیقاً برای همین است.
- **`QuotaPeriod.MONTHLY` ماه شمسی است** — مرزش با `@atlas/persian-date` حساب می‌شود، نه با ماه میلادی.
- **`prisma generate` روی هاست** (تلهٔ ۲).

**تست پذیرش:** روی **هاست**:
```bash
pnpm --filter @atlas/database db:migrate:ai-print add_usage_metering
pnpm --filter @atlas/database db:generate:ai-print
docker compose -f docker-compose.dev.yml exec -T db psql -U atlas -d aip_db -tAc \
  "select count(*) from information_schema.tables where table_schema='public' and table_name in ('UsageRecord','AiQuota','AiQuotaCounter')"
docker compose -f docker-compose.dev.yml exec -T db psql -U atlas -d aip_db -tAc \
  "select count(*) from information_schema.columns where table_name='UsageRecord' and column_name in ('installationId','syncedAt','idempotencyKey')"
docker compose -f docker-compose.dev.yml exec -T db psql -U atlas -d aip_db -tAc \
  "select count(*) from information_schema.columns where table_name='Tenant' and column_name in ('kind','appKey','externalWorkspaceId')"
docker compose -f docker-compose.dev.yml exec -T db psql -U atlas -d aip_db -tAc 'select count(*) from "Tenant" where kind is null'
```
**شرط قبولی:** به‌ترتیب `3` · `3` · `3` · `0`. مقدار آخر یعنی ردیف‌های وردپرسیِ موجود همگی `WORDPRESS_SITE` گرفته‌اند و چیزی نشکسته.

> **توجه: پایگاه دادهٔ `ai-print` در dev `aip_db` است** (`init-databases.sh`), هرچند `.env.development` خط ۱۲ یک `AI_PRINT_DATABASE_URL` به `ai_print_db` هم دارد. مقداری که `prisma.config.ai-print.ts` می‌خواند `AI_PRINT_DATABASE_URL` است — **قبل از migration چک کن به کدام پایگاه داده وصل می‌شوی** و اگر ناسازگاری دیدی، خودت درستش نکن: به مالک کارت ۱ (`.env.development`) پیام بده.

**دامنهٔ کامیت:** فقط `packages/core/database/prisma/ai-print/**`، پیشوند `feat(ai-print):`
**وضعیت:** ✅ `05977816` (migration `20260927055548_add_usage_metering`). تست پذیرش `3` · `3` · `3` · `0` — دقیقاً شرط قبولی. `card-audit.sh` تمیز.
**راستی‌آزمایی مدیر:** ✅ ادعای «پایگاه دادهٔ کهنه» مستقل تأیید شد — `ai_print_db` پنج migration دارد و `aip_db` نُه. → کارت ۱۳.
**انحراف گزارش‌شده:** (۱) `pnpm --filter`/`pnpm exec` روی هاست `runDepsStatusCheck` را تریگر می‌کند که یک `pnpm install` کامل می‌زند؛ یکی از آن‌ها با install کارت ۴ برخورد کرد و با `ERR_PNPM_JSON_PARSE` افتاد. کارگر به‌جای retry، باینری مستقیم `node_modules/.bin/prisma --config prisma.config.ai-print.ts` را زد — **همان الگویی که `DATABASE_MIGRATIONS.md` برای داخل کانتینر نوشته، و معلوم شد روی هاست هم لازم است.** (۲) `prisma migrate dev` غیرتعاملی اجرا نمی‌شد (پرامپت تأیید قید یکتایی)؛ با `script` + `printf 'y\n'` جواب داد — «y» این‌جا بی‌خطر است چون `NULL,NULL` روی `[appKey, externalWorkspaceId]` در Postgres تکراری نیست. (۳) کامنت `/// CASCADE: …` روی هر سه رابطهٔ جدید `Tenant` طبق قاعدهٔ تازهٔ FK. (۴) کانتینر `nexus` (رجیستری npm محلی) را که `Exited` بود `docker start` کرد چون هر `pnpm` روی هاست به آن وابسته است — **زیرساخت مستقل هاست است، در `docker-compose.dev.yml` نیست، پس بیرون از جدول‌های Rule 1/5 `AGENTS.md` است. روشن ماند؛ 🔴 تصمیم توقفش با سعید.**
**⚠️ برای کارت ۱۰:** `services/ai-print-api/prisma/schema.prisma` یک **کپی ثانویه** است و الان با اسکیمای کانونی ناهم‌خوان شده. کارت ۱۰ قبل از نوشتن دروازه باید همگامش کند.
**جدول‌ها و ستون‌هایی که کارت ۱۰ مصرف می‌کند:** `UsageRecord` (`status: UsageStatus` با `OK`/`PROVIDER_ERROR`/`QUOTA_EXCEEDED`/`REJECTED`؛ یکتای `[tenantId, idempotencyKey]` برای الزام idempotency؛ `priceRial BigInt`) · `AiQuota` (`limitRial BigInt`، `hardStop Boolean`، یکتای `[tenantId, period]`، `period: QuotaPeriod`) · `AiQuotaCounter` (یکتای `[tenantId, period, periodStart]`، `usedRial BigInt` — هدف `UPDATE … RETURNING` اتمی) · `Tenant.kind: TenantKind` (`ATLAS_APP_WORKSPACE` برای فراخوان‌های smart-org) + `Tenant.appKey`/`externalWorkspaceId`.

---

## کارت ۱۰ — دروازهٔ `ai-hub`: `POST /v1/generate` با سنجش، قیمت و سقف

**مالکیت:** `services/ai-print-api/src/metering/**` (جدید) · `services/ai-print-api/src/ai/**` · `services/ai-print-api/src/app.module.ts`
**مالک نیست:** `packages/core/database/prisma/ai-print/**` (کارت ۹) · `docker-compose.dev.yml` (کارت ۵) · `apps/smart-org/**` (کارت ۵) — **کلاینت `lib/ai/hub-client.ts` فاز ۱ است، این کارت فقط سمت سرور است.**

> **⚠️ این کارت مسیرهای PLAN §۵ ردیف E را گسترش می‌دهد.** PLAN برای نشست E فقط `apps/ai-print/**` و `packages/core/database/prisma/ai-print/**` را نوشته، ولی راستی‌آزمایی نشان داد **`apps/ai-print` پنل Next است و کل منطق ارائه‌دهنده/قیمت/کلید در `services/ai-print-api` (NestJS، پورت ۴۰۱۰) زندگی می‌کند**: `PrismaService`، `PricingService`، `ExchangeRateService`، `TenantAuthGuard`، `CurrentTenant` — همه آن‌جا. دروازه جای دیگری نمی‌تواند باشد. این انحراف عمدی است و باید در `PLAN.md` §۵ ثبت شود (کار مدیر، نه کارگر).

**کپی از:**
- **قرارداد دقیق درخواست/پاسخ:** `docs/smart-org/notes/data-model-extraction.md` بخش **۸-۴** (خطوط ۱۶۸۶–۱۷۴۶) — هدرها، بدنه، پاسخ ۲۰۰، پاسخ ۴۰۲.
- **احراز هویت:** `services/ai-print-api/src/auth/tenant-auth.guard.ts` → `TenantAuthGuard` (راستی‌آزمایی شد) و `services/ai-print-api/src/auth/current-tenant.decorator.ts` → `CurrentTenant`. **از نو ننویس.**
- **قیمت:** `services/ai-print-api/src/pricing/pricing.service.ts` → `PricingService` (۱۱۱ خط) و `exchange-rate.service.ts` → `ExchangeRateService`. محاسبهٔ `priceRial` باید از همین‌ها بیاید، نه یک فرمول دوم.
- **ثبت ماژول:** `services/ai-print-api/src/ai/ai.module.ts` (الگوی ماژول) و `src/app.module.ts` (۳۶ خط) برای افزودن `MeteringModule`.

**چهار قاعده‌ای که این دروازه باید تضمین کند — و منبعشان قرارداد فروش است، نه معماری:**

| قاعده | چرا |
|---|---|
| هر فراخوانی، **چه موفق چه ناموفق**، یک `UsageRecord` می‌سازد | بدون این، «ثبت لاگ» که معیار پذیرش قرارداد است قابل اثبات نیست |
| بعد از سقف، سرویس **خودکار غیرفعال** می‌شود (`hardStop`) | «سقف مصرف ماهانه با مبلغ مشخص و غیرفعال شدن خودکار پس از آن» — متن قرارداد |
| معیار پذیرش = **عملکرد فنی**، نه صحت محتوا | «فراخوانی موفق، ثبت لاگ، نمایش خروجی، **اعمال سقف مصرف**» |
| قطعی سرویس ارائه‌دهندهٔ بیرونی = فورس ماژور، نه نقض SLA | همان سند |

**مهم:**
- **⚠️ تلهٔ ۹ PLAN §۴ — این دروازه حق ندارد فرض کند ابر ما در دسترس است (ت۱۲).** `AI_HUB_BASE_URL` یک متغیر محیطی است و در نصب on-prem به `ai-hub` **همان شبکهٔ داخلی** اشاره می‌کند. هیچ دامنهٔ هاردکد، هیچ `/v1/central/…`، هیچ تأیید مجوز آنلاین. **تنها نقطه‌ای که اینترنت می‌خواهد خودِ ارائه‌دهندهٔ مدل است، و آن هم پشت `TenantProviderConfig` است نه این‌جا.**
- **`AiQuotaCounter` محلی است و اعمال سقف هرگز به sync وابسته نیست** (بخش ۹.۵-۲). `syncedAt` فقط برای صورتحساب و گزارش شریک است. اگر اعمال سقف به ابر گره بخورد، نصب on-prem وارش با قطعی اینترنت **سقفش را از دست می‌دهد** — که نقض مستقیم تعهد قرارداد است.
- **`Idempotency-Key` واقعاً پیاده شود، نه فقط پذیرفته.** `@@unique([tenantId, idempotencyKey])` روی `UsageRecord` هست؛ بدون استفاده از آن، **retry دوبار شمرده می‌شود** و مشتری دوبار پول می‌دهد.
- **افزایش `AiQuotaCounter` باید اتمی باشد.** دو فراخوانی هم‌زمان با `read-modify-write` شمارنده را خراب می‌کنند — دقیقاً همان خانوادهٔ باگِ «بیشینه + ۱» که در بازار سه بار تکرار شد. از `UPDATE … SET usedRial = usedRial + $1 … RETURNING` داخل تراکنش استفاده کن، یا `pg_advisory_xact_lock(hashtext(tenantId))` (الگو در `apps/bazaar/app/api/invoices/route.ts:215`).
- **`estimateOnly: true` هیچ مصرفی ثبت نمی‌کند و شمارنده را جلو نمی‌برد** — فقط قیمت برمی‌گرداند.
- **`402 quota_exceeded` برگردان، نه ۵۰۰.** بدنه: `{ "error": "quota_exceeded", "quota": {…}, "requestId": … }`. اپ باید بتواند این را به پیام فارسی کاربرپسند تبدیل کند.
- **`priceRial` از نوع `BigInt` است** — در پاسخ JSON باید رشته شود وگرنه سریال‌سازی می‌ترکد.
- **Ollama یک کانفیگ است نه پیش‌نیاز (ت۱۷).** اصل بر proxy به ابر ماست؛ اگر نصبی Ollama نداشت، گیر نکن. یعنی `provider` باید از `TenantProviderConfig` بیاید و `ollama` صرفاً یکی از مقادیر ممکن باشد، بدون هیچ شاخهٔ اجباری.

**تست پذیرش:** **داخل کانتینر / علیه سرویس در حال اجرا** (`docker compose -f docker-compose.dev.yml up -d ai-print-api`)، با `apiToken` یک `Tenant` تستی که `kind=ATLAS_APP_WORKSPACE` و یک `AiQuota` با `limitRial` کوچک دارد:

```bash
T=<apiToken>; B=http://localhost:4010
# ۱) برآورد — نباید چیزی مصرف یا ثبت کند
curl -s -o /dev/null -w '%{http_code}\n' -X POST $B/v1/generate -H "Authorization: Bearer $T" \
  -H 'X-Atlas-App: smart-org' -H 'Idempotency-Key: k-est-1' -H 'Content-Type: application/json' \
  -d '{"feature":"proposal.draft","unit":"MARKETING","modelTier":"standard","input":{"messages":[]},"estimateOnly":true}'
# ۲) فراخوان واقعی، دو بار با همان Idempotency-Key
for i in 1 2; do curl -s -o /dev/null -w '%{http_code}\n' -X POST $B/v1/generate -H "Authorization: Bearer $T" \
  -H 'X-Atlas-App: smart-org' -H 'Idempotency-Key: k-1' -H 'Content-Type: application/json' \
  -d '{"feature":"proposal.draft","unit":"MARKETING","modelTier":"standard","input":{"messages":[{"role":"user","content":"سلام"}]}}'; done
# ۳) بعد از رد شدن از سقف
curl -s -X POST $B/v1/generate -H "Authorization: Bearer $T" -H 'X-Atlas-App: smart-org' \
  -H 'Idempotency-Key: k-2' -H 'Content-Type: application/json' -d '{"feature":"proposal.draft","input":{"messages":[]}}' | head -c 200
# ۴) شمارش رکوردها
docker compose -f docker-compose.dev.yml exec -T db psql -U atlas -d aip_db -tAc \
  "select status, count(*) from \"UsageRecord\" group by status order by 1"
```
**شرط قبولی:** (۱) کد `200` و **هیچ ردیف `UsageRecord` جدیدی نسازد**؛ (۲) هر دو بار `200` ولی در پایگاه داده **دقیقاً یک** ردیف با `idempotencyKey='k-1'` باشد؛ (۳) کد `402` با بدنهٔ حاوی `"error":"quota_exceeded"`؛ (۴) خروجی گروه‌بندی **هم `OK` و هم `QUOTA_EXCEEDED`** داشته باشد — یعنی فراخوان ناموفق هم ثبت شده است. هر چهار بند لازم است.

**دامنهٔ کامیت:** فقط مسیرهای بالا، پیشوند `feat(ai-print):`
**وضعیت:** ⬜
**انحراف گزارش‌شده:** —

---

## کارت ۱۱ — بسته‌بندی on-premise با هویت نصب (ت۸ · ت۱۲ · ت۲۲)

**مالکیت:** `docker-compose.smart-org-onprem.yml` (جدید) · `docker/docker-bake.hcl` · `docker-compose.prod.yml` · `scripts/deploy/install-smart-org.sh` (جدید) · `docs/smart-org/deployment/**` (جدید)
**مالک نیست:** `docker-compose.dev.yml` (کارت ۵) · `apps/smart-org/**` · `docs/smart-org/{PLAN,ROADMAP,INDEX,BRIEF,README,NOTES}.md` — **این شش فایل مال سعید و مدیرند، به هیچ‌کدام دست نزن.**

**چرا فاز ۰ و نه فاز ۱:** ت۸ + ت۱۲ — «ایرانی‌ها عموماً اعتقاد دارند زیرساخت در دسترس باشه بهتره»، و وارش (اولین مشتری پولی، مهلت آبان) فرضش on-prem است. **پس بسته‌بندی on-prem روی مسیر بحرانی فاز ۰ است، نه فاز ۱.** اگر بعد از فاز ۱ ساخته شود، هر وابستگی فقط‑ابری که تا آن‌موقع وارد شده باید کنده شود.

**کپی از:**
- **`docker-compose.smart-org-onprem.yml`** ← `docker-compose.bazaar-standalone.yml` (۹۷ خط، راستی‌آزمایی شد). **این مرجع درست است نه `docker-compose.etebar-onprem.yml`:** فایل etebar به سرویس‌های مشترکِ از قبل بالاآمدهٔ سرور تعاونی وصل می‌شود، ولی نصب وارش هیچ‌کدام را ندارد و استک باید **خودبسنده** باشد (postgres خودش را بیاورد). ولی **یک چیز را از `docker-compose.etebar-onprem.yml` بردار:** `init: true` (tini به‌عنوان PID 1) — بدون آن Node به‌عنوان PID 1 زامبی‌ها را جمع نمی‌کند و در ۸ روز آپ‌تایم ۱۷ تا ۶۲ زامبی در هر کانتینر دیده شد.
- **`scripts/deploy/install-smart-org.sh`** ← `scripts/deploy/install-bazaar.sh` (۲۱۳ خط، راستی‌آزمایی شد).
- **اسکریپت مدیریت و مهاجرت‌های شماره‌گذاری‌شده** ← `docs/mizban/deployment/deploy-kit/mizban-manage.sh` (۱۱۶ خط) و `docs/mizban/deployment/deploy-kit/native/db-migrations/` (فایل‌های `01_…sql` تا `07_…sql`). **مسیر تثبیت‌شده `deploy-kit` میزبان است** (ت۸).
- **ردیف bake** ← `target "vakil-yar"` در `docker/docker-bake.hcl` (خطوط ۱۵۰–۱۶۳): «Schema dir matches APP_NAME exactly, so PRISMA_APP is left at its default» — برای `smart-org` هم همین صادق است.
- **بلاک سرویس prod** ← بلاک `mizban` در `docker-compose.prod.yml` (خطوط ۱۵۲–۱۹۴).

**مهم:**
- **⚠️ تلهٔ ۳ PLAN §۴ — این‌جا واقعاً می‌ترکد، نه در dev.** پکیج‌های `packages/core` که `main` را به سورس `.ts` می‌دهند در dev کار می‌کنند و در ایمیج پروداکشن با Node خالی می‌شکنند. `@atlas/workspace` (کارت ۴) دقیقاً از این نوع است. **اولین بیلد پروداکشن این اپ، اولین جایی است که این کشف می‌شود.** در دیپلوی کالاپیکس پنج کرش پشت سر هم از همین ریشه بود. اگر ایمیج بالا نیامد، ریشه را همین‌جا بگرد: `transpilePackages` در `next.config.ts` و `outputFileTracingIncludes` برای `@prisma/smart-org-client`.
- **هویت نصب (ت۲۲) — این بند تازه است و در هیچ مرجعی نیست.** هر اپ ما لایسنس دارد و بررسی می‌شود؛ نصب on-prem هم «کاملاً مشخص است کی و چیست» و با شناسهٔ ملی و اطلاعات ثبت شرکتی دقیق‌تر شناخته می‌شود. پس:
  - اسکریپت نصب یک `SMART_ORG_INSTALLATION_ID` یکتا تولید (یا از اپراتور می‌گیرد) و در `.env.smart-org` می‌نویسد؛ compose آن را به کانتینر پاس می‌دهد.
  - نصب، هنگام اولین بالا آمدن، یک ردیف `Installation` با همان کلید + `orgLegalName` + `orgNationalId` + `orgRegistrationNo` (که نصب‌کننده وارد می‌کند) می‌سازد. جدول‌هایش را کارت ۲ ساخته.
  - همین شناسه است که `UsageRecord.installationId` (کارت ۹) را پر می‌کند و **تنها کانال بازگشتیِ طراحی‌شده تا امروز** است.
  - **هیچ تأیید آنلاین لایسنس در این فاز ساخته نمی‌شود** — نصب باید بدون اینترنت هم کامل بالا بیاید. دلیل ت۲۲ این است که اتصال **به‌هرحال هست** (مدیریت شبکه‌های اجتماعی و سایت)، نه اینکه نبودش باید کار را بخواباند.
- **«هیچ وابستگی فقط‑ابری» (چک‌لیست ۹.۵-۵ سند استخراج):** `Workspace`/`Membership`/`Document`/`Task` فقط Postgres ✅ · `Attachment` روی MinIO محلی ✅ (از قبل در compose on-prem etebar هست) · کانال اعلان `in-app` **باید پیش‌فرض باشد و همیشه کار کند** (`sms`/`bale`/`eitaa` اینترنت می‌خواهند) · `ai-hub` هم **on-prem نصب می‌شود** و `AI_HUB_BASE_URL` به شبکهٔ داخلی اشاره می‌کند، نه به ابر ما.
- **`ai-print` امروز دو سرویس است** — `ai-print` (Next) و `ai-print-api` (Nest، پورت ۴۰۱۰) — و هر دو در compose dev و prod هستند، پس بسته‌بندی on-prem‌اش **همان کاری است که برای etebar شده، نه کار جدید.**
- **پورت‌ها روی `127.0.0.1` بسته شوند، نه `0.0.0.0`** — پایگاه داده نباید از شبکهٔ محلی مشتری در دسترس باشد (الگوی `docker-compose.bazaar-standalone.yml`).
- **`seed.ts` اجرا می‌شود، `seed-demo.ts` نه.** دادهٔ ساختگی روی سرور مشتری نمی‌نشیند (کارت ۳).
- **انتشار قالب مرکزی (ت۱۸)** به‌صورت بستهٔ نسخه‌دار، مثل مهاجرت دیتابیس، از ابر ما pull می‌شود وقتی شبکه هست — الگوی `deploy-kit/native/db-migrations/`. **در فاز ۰ فقط مسیر و ساختار پوشه‌اش گذاشته می‌شود**، خود واکشی فاز ۱ است (تعهد آبان وارش).
- **⚠️ هرگز `rsync --delete` به ریشهٔ پروداکشن.** `.env.production` فقط روی سرور زندگی می‌کند.

**تست پذیرش:** روی **هاست**، روی یک مسیر تمیز (نه روی volumeهای dev):
```bash
docker buildx bake -f docker/docker-bake.hcl smart-org
./scripts/deploy/install-smart-org.sh --help
# نصب واقعی روی volume تازه، با .env.smart-org ساخته‌شدهٔ اسکریپت
docker compose -f docker-compose.smart-org-onprem.yml --env-file .env.smart-org up -d
docker compose -f docker-compose.smart-org-onprem.yml ps
curl -fsS http://127.0.0.1:3019/api/health
docker compose -f docker-compose.smart-org-onprem.yml exec -T db \
  psql -U "$POSTGRES_USER" -d smart_org_db -tAc 'select "installationKey", "orgNationalId" from "Installation"'
docker compose -f docker-compose.smart-org-onprem.yml exec -T smart-org env | grep -E 'AI_HUB_BASE_URL|SMART_ORG_INSTALLATION_ID'
```
**شرط قبولی:** ایمیج **بدون خطا** بیلد شود · کانتینرها `Up` باشند و health کد ۲۰۰ با `{"status":"ok","app":"smart-org"}` بدهد · کوئری `Installation` **یک ردیف** با همان `installationKey` موجود در `.env.smart-org` و شناسهٔ ملی واردشده برگرداند · و `AI_HUB_BASE_URL` به **نام سرویس داخلی** اشاره کند (مثلاً `http://ai-hub:4010`)، **نه به هیچ دامنهٔ عمومی**. این آخری همان چیزی است که ت۱۲ را تضمین می‌کند.

**دامنهٔ کامیت:** فقط مسیرهای بالا، پیشوند `feat(deploy):`
**وضعیت:** ⬜
**انحراف گزارش‌شده:** —

---

## کارت ۱۳ — 🔴 فوری: `AI_PRINT_DATABASE_URL` به پایگاه دادهٔ رهاشده اشاره می‌کند

**مالکیت:** `.env.development` (**فقط** خط ۱۲) · `docs/core/DATABASE_MIGRATIONS.md` (**فقط** افزودن یک بند هشدار)
**مالک نیست:** هیچ چیز دیگر. `.env.development` در `.gitignore` است پس تغییرش کامیت نمی‌شود — **یعنی این کارت باید حتماً بند مستندش را هم بنویسد، وگرنه اثرش روی ماشین بعدی صفر است.**

**مسئله — مستقل راستی‌آزمایی‌شده توسط مدیر، نه ادعای کارگر:**
`.env.development` دو کلید دارد که به دو پایگاه دادهٔ **مختلف** اشاره می‌کنند:
```
خط ۱۲: AI_PRINT_DATABASE_URL=postgresql://atlas:atlas@db:5432/ai_print_db   ← رهاشده
خط ۱۳: AIP_DATABASE_URL=postgresql://atlas:atlas@db:5432/aip_db             ← واقعی
```
و `packages/core/database/prisma.config.ai-print.ts` کلیدِ **اولی** را می‌خواند. شمارش migration (راستی‌آزمایی‌شده روی dev):
```
ai_print_db → 5 migration     (فریزشده، ExchangeRate و ستون‌های margin را ندارد)
aip_db      → 9 migration     (واقعی، دادهٔ Tenant زنده دارد، هم‌خوان با اسکیمای امروز)
```
**پس هر کسی که دستور مستندِ `pnpm --filter @atlas/database db:migrate:ai-print` را خالی اجرا کند، بی‌صدا روی پایگاه دادهٔ غلط و رهاشده migration می‌زند** و فکر می‌کند کارش انجام شده. کارت ۹ فقط به این خاطر سالم ماند که کارگرش URL را inline override کرد — یعنی این تله همین امروز یک بار زد و با دقت کارگر خنثی شد، نه با درستی کانفیگ.

**کار:**
1. خط ۱۲ `.env.development` را به `aip_db` اصلاح کن (یا اگر `ai_print_db` واقعاً باید بماند، کلید را حذف کن و بگذار `prisma.config.ai-print.ts` صریحاً `AIP_DATABASE_URL` بخواند — **ولی آن فایل مال تو نیست، پس اگر این راه را لازم دیدی به مدیر بگو**).
2. یک بند هشدار کوتاه به `docs/core/DATABASE_MIGRATIONS.md` اضافه کن: **نام پایگاه دادهٔ dev هر اپ حتماً از `docker/postgres/init-databases.sh` تأیید شود، نه از حافظه** — و همین مورد `ai_print_db`/`aip_db` را به‌عنوان نمونهٔ واقعی بنویس.
3. **هیچ migration ای روی `ai_print_db` نزن و پاکش هم نکن** — تصمیم حذف یک پایگاه دادهٔ رهاشده با سعید است، نه با این کارت.

**تست پذیرش:**
```bash
grep -n 'AI_PRINT_DATABASE_URL' .env.development          # باید aip_db باشد
grep -c 'ai_print_db' docs/core/DATABASE_MIGRATIONS.md    # بند هشدار نوشته شده باشد (≥۱)
```
**شرط قبولی:** خط ۱۲ به `aip_db` اشاره کند **و** بند هشدار در سند هسته نشسته باشد. فقط اولی کافی نیست — `.env.development` کامیت نمی‌شود، پس بدون بند مستند این تله روی ماشین بعدی دوباره سر جایش است.

**دامنهٔ کامیت:** فقط `docs/core/DATABASE_MIGRATIONS.md` (تنها فایل قابل‌کامیت)، پیشوند `docs(core):`
**وضعیت:** ⬜
**انحراف گزارش‌شده:** —

---

## کارت ۱۲ — دو یافتهٔ راستی‌آزمایی lockfile (افزودهٔ مدیر، ۱۴۰۵/۰۷/۰۵)

**مالکیت:** `AGENTS.md` ریشهٔ مخزن (**فقط** بند «Sanity check»، خط ~۲۴۹) · `pnpm-lock.yaml` (**فقط** ردیف `@atlas/auth` مربوط به `apps/aatilis-panel`)
**مالک نیست:** هیچ چیز دیگری. ⚠️ **هر دو فایل مشترک‌اند و ممکن است نشست دیگری همان لحظه بازشان داشته باشد — قبل از ادیت `git status` بگیر و اگر dirty بودند به مدیر بگو، نه اینکه رویشان بنویسی.**

**یافتهٔ ۱ — عدد ۲۷ در `AGENTS.md` کهنه است؛ واقعیت ۴۷ است.**
بند «Sanity check» می‌گوید «`pnpm-workspace.yaml` است که این را یک workspace ۲۷پروژه‌ای می‌کند» و آستانهٔ هشدار را «N خیلی کمتر از ۲۷» گذاشته. خروجی واقعی امروز `Scope: all 47 workspace projects` است (راستی‌آزمایی‌شده با `pnpm install --frozen-lockfile --lockfile-only`). **این عدد یک آستانهٔ هشدار است، پس کهنه‌بودنش یعنی هشدار دیر می‌رسد:** یک workspace شکسته که ۳۰ پروژه می‌بیند امروز از چک رد می‌شود. عدد را به ۴۷ اصلاح کن و **جمله‌ای اضافه کن که عدد را از خود مخزن بخواند نه از حافظه**، تا دوباره کهنه نشود.

**یافتهٔ ۲ — `apps/aatilis-panel` تنها اپی است که `@atlas/auth` را `file:` می‌گیرد، نه `link:`.**
راستی‌آزمایی‌شده: در `pnpm-lock.yaml` خط ~۴۴۲ ردیف `aatilis-panel` شده `version: file:packages/core/auth(...)` در حالی که **هر پنج اپ دیگر** (`ai-print`, `bazaar`, `etebar`, `kalapix`, `payroll`) همچنان `version: link:../../packages/core/auth` دارند. **و علتش تفاوت اعلان نیست** — هر دو `apps/aatilis-panel/package.json:20` و `apps/etebar/package.json:16` عیناً `"@atlas/auth": "workspace:*"` دارند (راستی‌آزمایی‌شده). پس این یک artifact از **برخورد دو `pnpm install` هم‌زمان** در موج ۱/۲ است (شرح در بند «تلهٔ موازی‌سازی» بالای همین سند).
**چرا مهم است و چرا الان نشکسته:** امروز resolve می‌شود و `diff -rq` نشان داد محتوایش با `packages/core/auth` یکی است، پس چیزی خراب نیست. ولی `file:` یک **کپی hardlink‌شده در store** است نه symlink زنده: **از این به بعد هر ادیتی روی `packages/core/auth` تا `pnpm install` بعدی به `aatilis-panel` نمی‌رسد** — و این واگرایی بی‌صداست، یعنی کسی که `packages/core/auth` را عوض می‌کند فکر می‌کند همهٔ شش اپ گرفتندش.
**کار:** یک `pnpm install` معمولی (نه `--lockfile-only`، نه `--frozen-lockfile`) روی هاست بزن و ببین ردیف `aatilis-panel` به `link:` برمی‌گردد یا نه، بعد **فقط همان ردیف** را کامیت کن. ⚠️ **دو شرط:** (۱) قبلش مطمئن شو هیچ نشست دیگری install در جریان ندارد — `pgrep -af 'pnpm install'` — چون همین برخورد اول ماجرا را ساخت؛ (۲) اگر install ردیف‌های **دیگری** را هم عوض کرد، کامیت نکن و به مدیر گزارش بده. این لپ‌تاپ CPU حرارتی‌محدود دارد و install گران است، پس یک‌بار و درست.

**تست پذیرش:**
```bash
grep -c 'version: file:packages/core/auth' pnpm-lock.yaml     # هدف: ۰
pnpm install --frozen-lockfile --lockfile-only                # باید Already up to date و exit 0
grep -n 'workspace ' AGENTS.md | grep -c 47                   # عدد ۴۷ در بند Sanity check
```
**شرط قبولی:** عدد اول `0`، `--frozen-lockfile` پاک، و عدد ۴۷ در `AGENTS.md` نشسته باشد. اگر `pnpm install` ردیف `file:` را برنگرداند به `link:`، **این را به‌عنوان یافته گزارش کن و دست نزن** — قبولی آن‌وقت یعنی گزارش دقیق، نه عدد صفر.

**دامنهٔ کامیت:** فقط دو مسیر بالا، پیشوند `fix(deps):`
**وضعیت:** ⬜
**انحراف گزارش‌شده:** —

---

## راستی‌آزمایی — خروجی `preflight.sh`

فرمان اجراشده (۴۷ مسیر مبدأ، ۶ مسیر جدید، ۱۲ export، پورت ۳۰۱۹):

```bash
./scripts/ops/preflight.sh --app smart-org \
  --paths 'docs/smart-org/PLAN.md,docs/smart-org/notes/data-model-extraction.md,docker/postgres/init-databases.sh,packages/core/database/prisma.config.mizban.ts,packages/core/database/prisma.config.ai-print.ts,packages/core/database/package.json,packages/core/database/prisma/mizban/seed.ts,packages/core/database/prisma/vakil-yar/schema.prisma,packages/core/database/prisma/ai-print/schema.prisma,packages/core/database/prisma/bazaar/schema.prisma,apps/etebar/app/api/health/route.ts,apps/mizban/lib/db.ts,apps/mizban/lib/auth.ts,apps/mizban/next.config.ts,apps/mizban/tsconfig.json,apps/vakil-yar/lib/auth.ts,apps/vakil-yar/package.json,apps/vakil-yar/config/settings.config.ts,apps/vakil-yar/config/branding.ts,apps/payroll/config/branding.ts,apps/vakil-yar/components/layouts/bottom-nav/bottom-nav.tsx,apps/vakil-yar/components/layouts/sidebar/sidebar.tsx,apps/bazaar/app/api/invoices/route.ts,apps/bazaar/components/layouts/layout-14/components/org-switcher.tsx,packages/core/ui/index.ts,packages/core/ui/components/layouts/sidebar.tsx,packages/core/ui/components/common/coming-soon.tsx,packages/core/entitlements/package.json,packages/core/entitlements/src/__checks__/plan-model.check.ts,services/ai-print-api/src/auth/tenant-auth.guard.ts,services/ai-print-api/src/auth/current-tenant.decorator.ts,services/ai-print-api/src/pricing/pricing.service.ts,services/ai-print-api/src/prisma/prisma.service.ts,services/ai-print-api/src/app.module.ts,docker-compose.dev.yml,docker-compose.prod.yml,docker-compose.etebar-onprem.yml,docker-compose.bazaar-standalone.yml,docker/docker-bake.hcl,docker/prod/Dockerfile,scripts/deploy/install-bazaar.sh,docs/mizban/deployment/deploy-kit/mizban-manage.sh,docs/mizban/deployment/deploy-kit/native/db-migrations,.claude/launch.json,package.json,.env.development,vendor/metronic/metronic-tailwind-react-demos/app/components/layouts/demo1/components/sidebar-header.tsx' \
  --new 'apps/smart-org,packages/core/workspace,packages/core/database/prisma/smart-org/schema.prisma,packages/core/database/prisma.config.smart-org.ts,packages/core/ui/components/workspace,docs/smart-org/tasks/phase-0/PACK.md' \
  --export 'packages/core/ui/index.ts:Sidebar' \
  --export 'packages/core/ui/index.ts:HeaderUserMenu' \
  --export 'packages/core/ui/index.ts:HeaderBreadcrumb' \
  --export 'packages/core/ui/index.ts:Footer' \
  --export 'packages/core/ui/index.ts:UserAvatar' \
  --export 'packages/core/ui/components/common/coming-soon.tsx:ComingSoon' \
  --export 'packages/core/ui/components/common/coming-soon.tsx:SampleDataNotice' \
  --export 'packages/core/auth/lib/types.ts:AtlasRole' \
  --export 'services/ai-print-api/src/auth/tenant-auth.guard.ts:TenantAuthGuard' \
  --export 'services/ai-print-api/src/auth/current-tenant.decorator.ts:CurrentTenant' \
  --export 'services/ai-print-api/src/pricing/pricing.service.ts:PricingService' \
  --export 'services/ai-print-api/src/prisma/prisma.service.ts:PrismaService' \
  --port 3019
```

**نتیجه: ۶۶ از ۶۷ چک سبز.** تنها شکست:

```
app:
  ✗ neither apps/smart-org nor services/smart-org exists — wrong app name?
```

**این شکست انتظارِ فاز ۰ است** — کارت ۵ هنوز اجرا نشده و `apps/smart-org` عمداً وجود ندارد. **هر چک دیگری سبز است**، از جمله:

- هر ۴۷ مسیر مبدأ که کارت‌ها از آن‌ها کپی می‌کنند وجود دارند.
- هر ۶ مسیری که کارت‌ها **می‌سازند** هنوز آزادند (`apps/smart-org`, `packages/core/workspace`, `prisma/smart-org/schema.prisma`, `prisma.config.smart-org.ts`, `packages/core/ui/components/workspace`).
- هر ۱۲ export نام‌برده واقعاً export شده‌اند — پنج قطعهٔ پوستهٔ `@atlas/ui` از طریق باربل، `ComingSoon:89`، `SampleDataNotice:179`، `AtlasRole:1`، `TenantAuthGuard:10`، `CurrentTenant:10`، `PricingService:49`، `PrismaService:12`.
- **پورت ۳۰۱۹ آزاد است، هم در compose و هم روی هاست.**

---

**آخرین به‌روزرسانی:** ۱۴۰۵/۰۷/۰۱
