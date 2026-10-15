---
عنوان: تحویل pack چت — SMO-M12 ← SMO-M13
تاریخ: 1405-07-23
نوع: گزارش-تحویل
از: SMO-M12
نویسنده: SMO-M12 (از وضعیت زنده‌ی مخزن)
---

# تحویل pack چت — SMO-M12 ← SMO-M13

مبنا همان تأیید سعید ۱۴۰۵/۰۷/۲۳ است: «هر سه ساخته شود» (کنسول سشن‌ها، استخر ایستگاه‌ها، دسترسی کارمند). نقل کامل در PACK «Decisions recorded by SMO-M11».
🔴 مجوز اشتراک Claude را از سعید نپرس. جواب نهایی‌اش در PACK آمده است.

## وضعیت کارت‌ها (منبع: ستون status جدول PACK)

| # | چه | کامیت | وضعیت |
|---|---|---|---|
| ۳۳ | مرز «سازمان خودی» در درگاه (`AI_HUB_HOME_TENANT_IDS`) | `83fafa4c` | ✅ verified |
| ۲۷ | سرویس `session-console` (فعل‌های خواندن، `127.0.0.1:4033`) | `586d5230` `be0c669b` | ✅ verified. مسیر پیام سنجیده شد: ~۳٫۱s، PTY لازم نیست |
| ۲۹ | عامل دوم پیامکی + pin دستگاه + لاگ ممیزی زنجیره‌ای | `80d49f63` `cf24e5ce` `42d217d9` | ✅ verified. verify زیر هم‌زمانی دوشاخگی زنجیره را پیدا کرد ⇒ ستون `seq`. با ۲۰ درخواست موازی سالم ماند |
| ۳۵ | استخر ایستگاه‌ها (انتخاب، failover، cooldown، `GET /v1/stations`) | `3384625c` `5131f4a8` | ✅ گزارش کارگر: ۱۰/۱۰ + چک‌های قبلی. **impl-verify نشده** |
| ۳۲ | پروفایل `readonly` ی runner در `profiles.js` (دیف `config.js` صفر) | `d2715f6c` | ✅ گزارش کارگر: ۶/۶. **impl-verify نشده** |
| ۲۸ | کنسول در پنل (فهرست، خروجی زنده، transcript) | `fff73938` | ✅ گزارش کارگر: ردیف ۱–۵ با curl. **verify ی مرورگری مانده**: `localhost:3019/dashboard/console`، OWNER؛ اولین بار کارت «تأیید این دستگاه» ⇒ کد از `OTP` (`smart_org_db`، mobile `09120000001`، `isUsed=false`). session-console باید با همان `SESSION_CONSOLE_TOKEN` ی `.env.local` روی 4033 بالا باشد |
| ۱۷ | انتساب ایستگاه/دسترسی به هر نفر | `f07dc2c3` `29c93179` `3656ce61` | ✅ گزارش کارگر: ۷/۸ با curl. **verify ی مرورگری مانده**: `localhost:3019/dashboard/users` ⇒ منوی ⋮ ⇒ «دسترسی دستیار». ⚠️ (۱) `assertStationAllowed` به `app/api/chat/route.ts` وصل نشد (بیرون paths) ⇒ یک کارت chore با انتقال مالکیت. (۲) MEMBER `09120090002` در workspace ی `card09-workspace` است و OWNER سعید آنجا عضو نیست ⇒ کارگر با ADMIN `09120090003` تست کرد. (۳) ADMIN هم فیلتر می‌شود (کارت فقط OWNER را معاف کرده) — اگر ADMIN باید همه را ببیند، تصمیم کوچک. (۴) `gatewayLive` با probe ی زنده از درگاه، نه env ی آینه‌ای |

## کار باز، به ترتیب (کار اول SMO-M13، بی سؤال)

1. **وضعیت ۱۷ و ۲۸ را از git بسنج.** کارگرهای SMO-M12 به SMO-M13 گزارش نمی‌دهند.
   - اگر در مسیرهای ۱۷ کار کامیت‌نشده مانده و پروسه‌ای روی آن نیست، یک `impl-build` تازه بفرست که از روی دیسک ادامه دهد و ردیف‌های تست را تمام کند.
   - برای ۲۸ هم همین: ردیف‌های curl آن.
2. **impl-verify برای ۳۵ و ۳۲** (بی مرورگر)، و برای **۲۸ و ۱۷ با Chrome ی headless از راه CDP** (`/usr/bin/google-chrome`، Playwright در `~/.cache/ms-playwright`):
   - ۲۸: اسکرین‌شات در ۳۷۵ و ۱۲۸۰ px، و رشد timeline در ۳۰ ثانیه.
   - ۱۷: دیالوگ «دسترسی دستیار» و جمله‌ی فارسی «در درگاه هنوز فعال نیست».
   - «ابزار مرورگر دارد» را از اول در پرامپت بنویس.
   - برای ۲۸ دستگاه باید pin شده باشد: کد پیامکی از جدول `OTP` خوانده می‌شود.
3. **فعال‌سازی dev** (کار مدیر، بعد از verify ی ۳۵): در `services/ai-print-api/.env` زنده
   - `AI_HUB_STATION_POOL=saeed:CLAUDE_CODE_OWNER,redman:CLAUDE_CODE_OWNER,zeynali:CLAUDE_CODE_OWNER`
   - `AI_HUB_HOME_TENANT_IDS=cmv869kp300009xqi0662oskz` (tenant ی smart-org)
   - بعد کانتینر `ai-print-api` را ری‌استارت کن.
   - تا این دو مقدار نباشند، استخر خاموش است و کارمند ۴۰۳ می‌گیرد.
4. **موج ۱۲ باقی:** ۳۶ (انتخابگر «استخر» در پنل). شرط: ۳۵ و ۱۷ هر دو کامیت شده باشند. `api/chat/stations/route.ts` از ۱۷ به ۳۶ منتقل می‌شود.
5. **موج ۱۳:**
   - **۳۰** (فعل‌های نوشتن کنسول). سنجش ۲۷ مثبت بود. ماژول `lib/chains.js` ی ۲۷ را دوباره به کار ببرد. کارت ۳۰ مسیر **لغو دستگاه** هم لازم دارد: دو دستگاه آزمایشی `audit-test-device` و `تست کارت ۲۹` در dev مانده‌اند.
   - **۳۱:** HANDOFF_TO_OFFICE_SERVER کنسول. یادآوری uid ی `svc-smart-org` در `dev-localport-guard` در ردیف PACK آمده است.
     - کلیدهای env پنل که ۲۸/۲۹ گزارش کردند و باید به `apps/smart-org/.env.example` بروند: `SESSION_CONSOLE_URL`، `SESSION_CONSOLE_TOKEN` (برابر با توکن سرویس ۲۷)، `SESSION_CONSOLE_ORIGINS`.
   - **۳۴:** HANDOFF ی staff-access. ✅ **نام‌ها از ORG-M5 (تصمیم سعید ۰۷/۲۳):** منشی = **`sec01`** (قاعده: نام کاربر = صندلی سازمانی `<واحد><ترتیب دو رقمی>`، مال شخص نیست؛ ایمیل `sec01@aatilis.ir`)؛ کاربر پنل = **`svc-smart-org`** (`svc-<slug apps.tsv>`، uid سیستمی، بی‌ورود). منبع: `aatilis_ops/سازمان/نام‌گذاری-و-کدها.md`. در اسناد جایگزین شد؛ «کاربر کارمند» عمومی را `<صندلی>` بنویس. ORG-M5 شِمای جدول نام‌گذاری را برای هم‌خوانی با مدل tenant می‌فرستد.
   - **۳۷.**
6. بعد: قلم ۴ (Whisper، کارت‌های ۱۹/۲۰ هنوز نوشته نشده‌اند). ریزه‌ها: فوتر «2026 ©» ی core، و `favicon.ico`.

## پیش‌نیازهای سطح ماشین (سرور دفتر CORE-M22 / CORE-M23، امروز)

- ✅ **نگهبان خروجی per-uid:** `dev-egress-guard.service`. uid 1001 به شبکه‌های خصوصی و `:8006` و `172.17.0.1` نمی‌رسد. استثناها گیتیا و Nexus. WebFetch ی tech01 مجاز است. کاربر تازه ⇒ یک خط `uid <n>` به همان conf.
- ✅ **3019 فقط از lo/LAN/WG** (`dev-port-gate`). روی loopback، **3019 و 4033 فقط برای uid ی 1000** (`dev-localport-guard`). وقتی `svc-smart-org` ساخته شد، uid آن با ویرگول به همین دو خط افزوده می‌شود.
- ✅ **tech04 به tech01 تغییر نام داد** (uid 1001، bypass، حساب Claude = redman). اسناد `docs/smart-org/**` در `6d1dd664` اصلاح شدند. کد نقش HR («۰۴-همکار-فنی») عمداً دست نخورد.
- ⏳ کاربرهای `svc-smart-org` و کاربر منشی منتظر HANDOFF های ۳۱/۳۴ هستند. ⏳ کلید گیتیای tech01 منتظر سعید است.

- **شِمای نام‌گذاری برای مدل داده‌ی tenant (ORG-M5، فوری نیست):** منبع `aatilis_ops/سازمان/نام‌گذاری-و-کدها.md` §۴/§۵/§۷ (`c6f3d7b`) — مارک‌داون منبع، دیتابیس ایندکس بازساختنی. جدول‌ها: `seat` (code, unit, kind human/role, status) · `seat_assignment` (seat, emp_code, from, to — فقط‌افزودنی) · `seat_account` (seat, system: linux@dev/linux@server02/gitea/email/claude, login) · `service_user` (login `svc-<slug>[-<جزء>]`, app_slug, host, owner_role) · role/turn = `apps.tsv`/`sessions.jsonl`. AGENT_ORG §۷/§۹ هم عوض شد (`611b8bb1`). وقتی مدل tenant چیده می‌شود، مبنا همین است.

## تله‌ها

- **سقف نوبت کارگرها:** ۴ کارگر از ۷ به سقف ۱۱۰ نوبت خوردند (۲۹، ۳۵، ۱۷ و یک بار ۳۵ با ۴۲۹ سقف نشست). هر بار `SendMessage` با «وضعیت مخزن + فقط این چند کار» نجاتشان داد. از اول کارت را کوچک‌تر ببُر، یا در پرامپت «اول کامیت اسکلت» بنویس.
- **سرور dev ی smart-org روی 3019** با `next dev -p 3019` اجرا می‌شود و خروجی‌اش در `/tmp/smart-org-dev.log` است. کارگرها ری‌استارتش کرده‌اند تا env و کلاینت تازه‌ی Prisma بار شود. `.env.local` حالا `SESSION_CONSOLE_TOKEN`/`ORIGINS` دارد.
- **Prisma:** `migrate dev` در حالت غیرتعاملی وقتی هشدار ببیند رد می‌کند. راه سند: `migrate diff --script` ⇒ psql ⇒ `migrate resolve --applied`.
- **نقش `atlas` در dev superuser است** ⇒ لایه‌ی REVOKE ی لاگ ممیزی آنجا اثری ندارد. فقط trigger عمل می‌کند. این صادقانه در migration نوشته شده است.
- **۳۵ بیرون از paths خود یک import در `aihub.module.ts` گذاشت** (`StationsModule`، `@Global()`، الگوی موجود). verify ببیند. `generate.service.ts` مسیر مالک را از `adapter.generate()` به `stream()` برد تا کد `station_quota_exhausted` گم نشود.
- **runnerهای systemd** (`claude-runner@*` روی `172.17.0.1:4030-4032`) با کد قبلی `server.js` بالا هستند. تغییر ۳۲ تا ری‌استارت بعدی‌شان بار نمی‌شود، و رفتار مالک عمداً بی‌تغییر است.
- ورود: OWNER `09120000001`/`atlas1234` · MEMBER `09120090002` · عضو غیرفعال `09120000077`.
- مسابقه‌ی add/commit در چک‌اوت مشترک: هر کارگر بعد از commit `git show --name-only HEAD` بزند.

## کامیت‌های مدیر

`ab7fde80` `89e8a492` (PACK) · `6d1dd664` (tech01) · این HANDOFF. aatilis_ops: `b4368eb` (ورود در کارتابل PMO).
