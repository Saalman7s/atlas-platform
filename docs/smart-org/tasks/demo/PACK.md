# smart-org / demo — بسته‌ی پرزنت مشتری ۱۴۰۵/۰۸/۱۴ (`SMO-M26`)

spec: [`READINESS.md`](./READINESS.md) (یافته‌ها + تصمیم سعید، ۱۴۰۵/۰۸/۱۳) · دفترچه‌ی مرورگر: [`../../testing/BROWSER_NOTES.md`](../../testing/BROWSER_NOTES.md)
status: **فقط جدول مالکیت همین فایل.** کارت بعد از dispatch عوض نمی‌شود.
copy reference: `packages/core/database/prisma/smart-org/seed-demo.ts` (سبک seed) · `apps/smart-org/app/dashboard/overview/page.tsx` (سبک صفحه) · `services/ai-print-api/src/aihub/adapters/claude-runner/__checks__/stream-json.check.ts` (سبک check)
parallel sessions: ۵ (موج A). Commit prefix: `feat(smart-org):` مگر کارت چیز دیگری بگوید.
**migration لازم نیست** — هیچ کارتی `schema.prisma` را دست نمی‌زند؛ هر چهار رفع با مدل‌های موجود انجام می‌شود (سنجیده: `Workspace`/`User`/`Membership`/`MembershipUnit`/`StaffAiAccess`/`WorkspaceAiTenantLink`/`ChatConversation`/`ChatMessage` همه از قبل هستند).

## قاعده‌های خانه — در هر پرامپت واگذاری تکرار شود

1. **`git add -A` / `git add .` ممنوع** — مسیر صریح، و `git status` پیش از هر کامیت.
2. **`push` ممنوع.** کارگر در worktree ی خودش روی `main` کامیت می‌کند؛ ادغام کار مدیر است.
3. **۳۰۱۹، ۴۰۳۰–۴۰۳۲، ۴۰۳۳/۴۰۳۶/۴۰۴۳/۴۰۴۵ سرویس زنده‌اند.** هیچ کارتی `restart`، `kill`، `pkill -f` یا `docker restart` ندارد. هیچ کارگری `next dev` بالا نمی‌آورد.
4. 🔴 **`services/claude-runner/config.js` دست نخورد** — تصمیم سعید؛ `git diff -- services/claude-runner/config.js` باید خالی بماند.
5. **هیچ داده‌ی واقعی وارد دمو نشود** — نه نام همکار، نه نام/مبلغ/شناسه‌ی وارش یا موسسه شریف، نه متن عین قراردادهای واقعی. سازمان دمو یک شرکت **ساختگی** هم‌صنف است (تجهیزات صنعتی).
6. **DB ی dev**: `postgresql://atlas:atlas@127.0.0.1:5432/smart_org_db` (کانتینر `atlas-postgres-dev`، پورت ۵۴۳۲ روی هاست map شده — `docker-compose.dev.yml:443`). `docker exec atlas-postgres-dev psql -U atlas -d smart_org_db` از همین‌جا کار می‌کند (`saeed` در گروه `docker` است).
7. 🟢 **worktree ی تازه `node_modules` ندارد و `pnpm install` ممنوع است.** یک بار، در ریشه‌ی worktree ی خودت (سنجیده‌ی من، ۱۴۰۵/۰۸/۱۳ — کار می‌کند):
   ```bash
   ln -sfn /home/saeed/projects/atlas-platform/node_modules node_modules
   ln -sfn /home/saeed/projects/atlas-platform/packages/core/database/node_modules packages/core/database/node_modules
   ```
   بعد از آن `packages/core/database/node_modules/.bin/tsx <فایل>` درست اجرا می‌شود. ⚠️ `tsx` این‌جا CJS است: **top-level await کار نمی‌کند** — الگوی `main().then(...)` ی `seed.ts` را نگه دار.

## سازمان دمو — تصمیم‌های تثبیت‌شده (همه‌ی کارت‌ها یک‌جور بنویسند)

| چیز | مقدار |
|---|---|
| نام | «گروه صنعتی نیلوفر پارس» (ساختگی) |
| `Workspace.slug` | `demo-niloofar-pars` |
| برچسب دمو (ماشین‌خوان) | `Workspace.partnerNote = 'DEMO'` |
| موبایل‌ها | `09120007001` … `09120007012` (بازه‌ی رزرو دمو؛ با فیکسچرهای `09120000001`/`09120090002` تداخل ندارد) |
| ایمیل‌ها | `<latin>@niloofarpars.demo` (TLD ی ناموجود ⇒ ایمیل واقعی نمی‌رود) |
| رمز ورود | `atlas1234` (همان رمز مستند فیکسچرهای dev — رمز تازه‌ای ساخته نمی‌شود) |
| کاربر ورود دمو | `09120007001` (مدیرعامل، `WorkspaceRole.OWNER`، `User.linuxUser = 'saeed'`) |
| ایستگاه | فقط `zeynali` (پورت ۴۰۳۲، `CLAUDE_CONFIG_DIR=/home/saeed/.claude-zeynali` — سنجیده روی pid ۵۹۹۵۸۵) |
| یادداشت | نام از آروَن پارس به نیلوفر پارس عوض شد، تصمیم سعید ۱۴۰۵/۰۸/۱۴، SMO-M27 |

🟢 **چرا `linuxUser = 'saeed'` و چرا این نشتی نمی‌دهد.** `SMART_ORG_STATION_LINUX_USERS` ایستگاه `zeynali` را به کاربر لینوکس `saeed` نگاشت می‌کند، و `requireRouteOneAccess` (`apps/smart-org/lib/ai/staff-access.ts`) بی این مقدار **هر** پیام را رد می‌کند. در عوض، دیده‌شدن سشن‌های واقعی کنسول پشت گیت **دستگاه pin‌شده** است (`getConsoleGate`، `requireDevice` پیش‌فرض `true`؛ دستگاه ناشناخته ⇒ ۴۰۴). کاربر دمو هیچ ردیف `ConsoleDevice` ندارد و نباید بگیرد ⇒ ریل «گفتگوها و سشن‌ها» برای او فقط گفتگوهای seed را نشان می‌دهد. **هیچ کد تازه‌ای برای این لازم نیست** — ولی تست پذیرش کارت ۲ باید آن را ببیند، نه فرض کند.

## جدول مالکیت / وضعیت

| # | مسیرهای مالکیت | موج | agent | چرا این agent | وضعیت | کامیت |
|---|---|---|---|---|---|---|
| [۱](./cards/01.md) | `packages/core/database/prisma/smart-org/seed-demo-org.ts` (**تازه**) · ردیف‌های `db:seed:demo-org:smart-org` و `db:seed:demo-chats:smart-org` در `packages/core/database/package.json` | A | `impl-build` | داده‌ی DB، idempotency، کپی توکن رمزنگاری‌شده‌ی tenant، مسیر purge با تله‌ی `ConsoleAuditLog` — اشتباهش گران است | ⬜ | |
| [۲](./cards/02.md) | `packages/core/database/prisma/smart-org/seed-demo-chats.ts` (**تازه**) | B | `impl-feature` | محتوای فارسی زیاد با قضاوت ریز (شش گفتگو + پیش‌نویس قرارداد)، ولی الگویش از کارت ۱ آماده است | ⬜ | |
| [۳](./cards/03.md) | `apps/smart-org/app/dashboard/org-chart/**` (**تازه**) · `apps/smart-org/config/menu.ts` | A | `impl-feature` | صفحه‌ی لیست سرور-ساید متعارف؛ الگویش عیناً `overview/page.tsx` است | ⬜ | |
| [۴](./cards/04.md) | `services/ai-print-api/src/aihub/adapters/claude-runner/stream-json.ts` · `…/__checks__/quota-exhaustion.check.ts` · `apps/smart-org/app/dashboard/chat/strings.ts` | A | `impl-feature` | مسیر خطای typed ی درگاه؛ پهنای regex قضاوت دارد و باید با متن واقعی سنجیده شود | ⬜ | |
| [۵](./cards/05.md) | `apps/smart-org/proxy.ts` · `apps/smart-org/next.config.ts` (فقط `allowedDevOrigins`) | A | `impl-chore` | دو تغییر چندخطی کاملاً مشخص در یک لایه، بی قضاوت | ⬜ | |
| [۶](./cards/06.md) | `services/claude-runner/demo-materials/**` (**تازه**) · `services/claude-runner/CLAUDE.md` (**فقط افزودنی**) | A | `impl-feature` | نوشتن قالب/دستورالعمل فارسی + یک قاعده‌ی رفتاری که روی سشن‌های واقعی هم اثر دارد ⇒ قضاوت لازم است | ⬜ | |
| ۷ | **گام عملیاتی deploy** — بی کارگر، کار **مدیر** با تأیید سعید (§«گام عملیاتی deploy» پایین) | C | — | روی سرویس زنده، تأیید قابل واگذاری نیست (§۱ پروتکل) | ⬜ | |

🟢 **درخواست `CORE-M52` سوار کارت ۵ شد** (`allowedDevOrigins` + `'10.0.0.11'` و `'smart.aatilis.ir'`): همان لایه و همان موج redirect ی ریشه است. فوری نیست — nginx امروز دورش می‌زند — ولی چون هم‌فایل‌لایه است، کارگر دوم نمی‌خواهد.

### موج‌ها

- **موج A — موازی (۵ کارگر، از `wave-runner`):** ۱، ۳، ۴، ۵، ۶. مسیرهایشان هیچ هم‌پوشانی ندارد.
- **موج B — پس از ادغام ۱:** ۲ (به workspace و کاربرهای کارت ۱ نیاز دارد؛ ردیف `package.json` اش را هم کارت ۱ می‌گذارد).
- **موج C — مدیر:** ۷.

### تست مرورگری

هیچ کارگری مرورگر باز نمی‌کند. پس از ادغام موج A+B، **یک** اجرای `impl-tester` روی ۳۰۱۹ با سناریوی §«آمادگی» ی `READINESS.md`، و دو سنجش تازه: (الف) جدول `/dashboard/users` و ریل گفتگو برای کاربر `09120007001` هیچ نام/موبایل/مسیر worktree واقعی ندارد؛ (ب) `/dashboard/org-chart` سیزده واحد و دوازده عضو ساختگی را نشان می‌دهد.

## گام عملیاتی deploy (کارت ۷ — مدیر، با تأیید سعید)

🔴 **پیش از هر کاری، به این ترتیب:**

1. **تگ rollback** روی چک‌اوت `/srv`: `git -C /srv/smart-org/atlas-platform tag smo-demo-pre-$(date +%Y%m%d-%H%M)` و ثبت sha در دفتر.
2. **dump ی DB**: `docker exec atlas-postgres-dev pg_dump -U atlas smart_org_db > ~/backups/smart_org_db-pre-demo-$(date +%Y%m%d-%H%M).sql` و سنجش اندازه‌ی فایل (نه صفر).
3. **sync منبع** به `/srv/smart-org/atlas-platform` (بی `rsync --delete` روی ریشه — `.env.production`/`.env.local` فقط روی سرور است)، بعد `build`، بعد restart ی `smart-org-panel.service`. **با تأیید سعید.**
4. **seed**: `SMART_ORG_DATABASE_URL=postgresql://atlas:atlas@127.0.0.1:5432/smart_org_db` ⇒ اول `db:seed:demo-org:smart-org`، بعد `db:seed:demo-chats:smart-org`. idempotent است؛ دوباره‌اجرا بی‌خطر.
5. **migration لازم نیست** (بالا). `prisma migrate deploy` زده نشود.
6. **اثر کارت ۴** تا سرویس ai-hub (`services/ai-print-api`) از نو ساخته و restart نشود دیده نمی‌شود ⇒ ❓ سؤال باز ۱ پایین.
7. **اثر کارت ۶ با ادغام به `main` فوری زنده می‌شود**، بی restart: runner ی ۴۰۳۲ از `/home/saeed/projects/atlas-platform/services/claude-runner` اجرا می‌شود (PWD ی سنجیده‌ی pid ۵۹۹۵۸۵) و `claude` فایل `CLAUDE.md` را در هر spawn تازه می‌خواند.

**rollback:** `git -C /srv/… checkout <تگ>` + build + restart؛ و برای داده `db:seed:demo-org:smart-org -- --purge` (یا `--disable` اگر پاک‌کردن به `ConsoleAuditLog` خورد).

## سؤال‌های باز — تصمیم سعید لازم است

1. ❓ **restart ی ai-hub.** کارت ۴ کد `services/ai-print-api` را عوض می‌کند؛ کدام سرویس/کانتینر `AI_HUB_BASE_URL` ی ۳۰۱۹ را سرو می‌کند و اجازه‌ی build+restart اش تا فردا صبح هست؟ اگر نه، پیام فارسی سقف مصرف فردا روی صفحه نمی‌آید و فقط باید مطمئن شد حساب `zeynali` در ساعت دمو خالی نیست.
2. ❓ **اشتراک tenant ی ai-hub.** کارت ۱ ردیف `WorkspaceAiTenantLink` ی workspace ی `aatilis` را (همان `aiTenantId` و `apiTokenEnc`) برای workspace ی دمو کپی می‌کند — تنها راه بی‌لمسِ درگاه برای اینکه چت دمو کار کند. نتیجه: مصرف دمو روی همان tenant سنجیده می‌شود. تأیید، یا tenant ی جدا؟
3. ❓ **کاربر ورود دمو** `09120007001` / `atlas1234` — تأیید، یا موبایل/رمز دیگری؟
4. ❓ **`services/claude-runner/CLAUDE.md`** مشترک همه‌ی ایستگاه‌هاست؛ افزوده‌ی کارت ۶ با ادغام روی سشن‌های واقعی تیم هم اثر می‌گذارد (فقط افزودنی و مشروط، ولی اثرش واقعی است).

## تصمیم سعید روی سؤال‌های باز (AskUserQuestion ی SMO-M26، ۱۴۰۵/۰۸/۱۳) — 🔴 دوباره نپرس
1. build+restart ی ai-hub (`atlas-ai-print-api-dev`): «بله، همین الان»، پس از ادغام کارت ۴ و با تگ rollback.
2. tenant: همان tenant ی آتیلیس (کپی `WorkspaceAiTenantLink`).
3. رمز ورود دمو: **تصادفی قوی**. کارت ۱ آن را از env می‌خواند و هیچ‌جا هارد‌کد نمی‌شود. مدیر رمز را می‌سازد و در `~/داده/smart-org-پنل-ورود.md` می‌نویسد. رمز در چت یا git نمی‌آید.
4. کارت ۶: بله، افزودنی و شرطی.
- اجرا: سقف ۲ کارگر هم‌زمان ⇒ جفت‌ها: (۱‖۴) ⇒ (۳‖۵) ⇒ (۶‖۲).
