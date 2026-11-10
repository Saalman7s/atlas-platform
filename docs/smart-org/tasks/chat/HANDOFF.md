---
عنوان: تحویل pack چت — SMO-M19 ← SMO-M20
تاریخ: 1405-08-06
نوع: گزارش-تحویل
از: SMO-M19
---

# تحویل SMO-M19 (1405-08-06) — موج C بسته، طرح ۵۱+، موج D در جریان

تحویل‌های قبلی (SMO-M15..M18) و پیام‌های رسیده‌ی ۰۸/۰۵ (همه تکلیف‌شده) عین متن در [`HANDOFF-archive.md`](./HANDOFF-archive.md).
وضعیت هر کارت: `python3 scripts/ops/pack.py docs/smart-org/tasks/chat/PACK.md row <N>` — PACK را کامل باز نکن.
قواعد پایدار: مجوز اشتراک Claude را نپرس؛ push ممنوع؛ `config.js` ی runner دست نخورد؛ سقف ۲ کارگر؛ 🔴 4033 (session-console) و 3019 (پنل سعید) سرویس واقعی‌اند — هیچ systemctl/pkill -f/restart، فقط PID دقیق روی پورت scratch (در هر پرامپت کارگر + بودجه‌ی نوبت + «زود کامیت کن»).

## تصمیم‌های سعید در این نوبت (نقل کامل در PACK، بخش «تصمیم‌های سعید روی طرح ۵۱+») — 🔴 دوباره نپرس
- **۱۴** ساخت ۵۱+: «حداقل پنل، بعد ۵۳» ⇒ MVP = ۵۱/۵۲/۵۴/۵۵/۵۶/۵۷، بعد ۵۳.
- **۱۵** «این را درست کن همین حالا، تبلت هم منوی کناری را اجباری می بره به دکمه، می خوام مثل دسکتاپ قابلیت نمایش یا عدم نمایش داشته باشه و اون حالت فقط برای موبایل باشه» ⇒ کارت ۵۰ب ✅.
- **۱۶** roles.json: «دستورش را بده بدم به exec» ⇒ [`EXC-ROLES-BRIEF.md`](./EXC-ROLES-BRIEF.md) ⇒ **EXC ساخت**: `docs/core/ops/ledger/roles.json` + `ledger.sh roles` (`6d581f20` `759b081f`). ⇒ ۵۴–۵۷ دیگر بند نیستند.
- **۱۷** پاسخ به سشن blocked: «بله، همین ابزار سوال و اینا و غیره کامل در پنل باید پیاده سازی بشه، ابزار تست مرورگری نمی خوام، ابزاری که فایل ارسال می کنه در چت فایل ها را باید به صورت یک دکمه نمایش بده که بزنی روش دانلود بشه و بقیه ابزارهای کاربردی باید در پنل باشه» ⇒ بسته‌ی «۳۰-ب»، طراحی معمار پس از MVP.
- **۱۸** «تست مرورگری را بگذار آخر کار و با تست توکن اضافی مصرف نکن» ⇒ بین موج‌ها فقط `card-audit.sh`؛ **یک** تست مرورگری در پایان کل کار. جای «یک بار در هر موج» ی IMPL §۶ را برای این پاکت می‌گیرد.
- زمان‌بندی‌های سعید: شروع ۳:۱۵ و ادامه ۱۳:۳۵ (اجرا شدند).

## انجام‌شده (sha)
| چه | sha | وضعیت |
|---|---|---|
| audit ی `fd460e6f` (فقط آلودگی شناخته‌ی AGENT_ORG)، `931652cd`، `0b271390` | — | پاک |
| verify ی مستقل ۴۸ | `abcfe4dc` | ۱/۲/۶ ✅؛ ۴ نیمه (`429`)؛ ۷ = تست پایانی |
| کارت ۵۰ رابط پل | `5a3f1421` | audit/tsc/eslint پاک |
| تست موج روی 3029 + دفتر مرورگر | `00be7043` | ریل ✅، حلقه‌ی رندر ۰ ✅، MEMBER ۴۰۴ ✅ |
| sync ی 3019 (CORE-M34) | `464f73de` | — |
| verify ی 3019 + دفتر | `02346a22` | attach ✅، MEMBER ✅، دکمه‌ی wake روی زنده نیست ✅؛ **۳۶۰px ❌ ۱۰۸۷** ⇒ ۵۰ب |
| PACK ۱۰۵KB ⇒ ~۳۹KB (+`PACK-archive.md`) | `c2138681` | ≤۱۵KB فقط با کوتاه‌کردن خانه‌های جدول |
| طرح ۵۱+ و متن کارت‌های ۵۱/۵۲/۵۴–۵۷ (+ردیف‌ها) | `35b3ff22` `68856045` `5997fed5` `3338c226` `6b353a75` | ⬜ |
| کارت ۵۰ب موبایل/تبلت | `9cc79026` | audit پاک؛ ⚠️ Sidebar در اپ inline شد ⇒ کارت پیگیری |

## در جریان هنگام تحویل
موج D: **۵۱** (impl-feature، `components/session-rail/**` + `lib/rail/**`) و **۵۲** (impl-metronic، `components/layouts/dashboard-layout.tsx`، `app/dashboard/chat/**`). نتیجه را با `git log -- apps/smart-org` ببین؛ اگر کامیت نکرده بود `git status` روی همان مسیرها.

**به‌روزرسانی پس از تحویل:** ۵۱ = `530a6b9e` (۷ فایل داخل مسیر، checks ۴۹/۴۹، tsc/eslint پاک، audit ی SMO-M19 پاک) — فقط status ی PACK مانده. ۵۲ = `639e24ab` + `b2d72c3b` (فقط تورفتگی)، audit پاک، check ۱۳/۱۳، tsc پاک؛ eslint ی مسیرهای کارت پاک (۶ خطای قدیمی در users/console). ⇒ **موج D بسته؛ فقط status ی PACK ردیف ۵۱/۵۲.** پیگیری: دکمه‌ی برگشت `session-detail.tsx` (فایل ۴۸) هنوز `lg:hidden` ⇒ باید `md:hidden` شود (یک کلمه، کارت chore). selector های تست پایانی در گزارش ۵۲: `[data-slot="workshop-rail"]`، `[data-slot="workshop-thread"]`، toggle با `aria-label="پنهان کردن فهرست"`/`"نمایش فهرست"`.

## کار باز به ترتیب
1. audit ی ۵۱ و ۵۲ (`card-audit.sh --commit` جدا برای هر کامیت) ⇒ status ی PACK.
2. موج E: **۵۴** (impl-build، سرویس؛ `roles.json` حالا هست — مسیرش را از کامیت EXC بگیر) + **کارت پیگیری Sidebar**: breakpoint ی Sidebar در `packages/core/ui` پارامتری و اپ به آن برگردد (قاعده‌ی تمرکز؛ مسیر با ۵۴ هم‌پوشانی ندارد). ۵۳ بعد از MVP.
3. موج F: ۵۵ + ۵۶ ⇒ موج G: ۵۷. بین موج‌ها فقط audit؛ sync ی 3019 پس از هر موج از مدیر زنده‌ی سرور دفتر (امروز CORE-M34).
4. پس از ۵۷: **یک** تست مرورگری پایانی (impl-tester، روی 3019 پس از sync — Origin مجاز فقط 3019/3919): ۵۰ب (۳۶۰ ⇒ `scrollWidth` ≤ ۳۶۰، ۷۶۸ سایدبار کنار + toggle)، ۵۱/۵۲، دکمه‌ی «جدید»، و نسنجیده‌های موج C: رشد پاسخ در حباب (۰/۵/۱۵/۳۰s)، «جداکردن» + UsageRecord، جمله‌ی سهمیه‌ی wake. پیش از آن سهمیه‌ی wake (۵/روز) و OTP (۵/ساعت) را با verify های دیگر خرج نکن.
5. بعد ۵۳، بعد طراحی «۳۰-ب» (تصمیم ۱۷) با impl-architect دو مرحله‌ای. تصمیم ۱۳ (مستند+نسخه) طرح یک‌پاراگرافی در `DESIGN-51.md`.

## تله‌ها
- سقف نوبت: verify/tester ۶۰، کارگر ~۸۰ (هوک worker-guard). هر سه verify/tester این نوبت به سقف خوردند — بودجه و ترتیب اولویت را از اول در پرامپت بده.
- `next dev` ی کارگر verify فقط پدر را می‌کشد و `next-server` ی فرزند روی پورت می‌ماند ⇒ «PID پدر و فرزند».
- مرورگر روی 3029 فعل نوشتنی کنسول نمی‌زند (`SESSION_CONSOLE_ORIGINS` = 3019/3919) ⇒ تست پایانی روی 3019. `flow-check --gate-only` روی 3019 cwd ی `svc-smart-org` را نمی‌خواند ⇒ sha را از CORE بگیر.
- سشن آزمایشی فقط `45c440a2` (`TSTW-M1`)؛ بی سهمیه‌ی wake با `claude respawn 45c440a2` زنده می‌شود.
- session-console (4033) زیر کاربر `saeed` اجرا می‌شود ⇒ `ledger.sh claim` از سرویس روی dev مجوز دارد؛ روی سرور دفتر (کارت ۳۱) باید سنجیده شود.
- SMO-M14 (هماهنگ‌کننده) روی هیچ حسابی زنده نیست و PMO هم نه ⇒ گزارش‌ها در کارتابل PMO.

## کار اول جانشین (SMO-M20)
audit ی ۵۱ و ۵۲ ⇒ PACK ⇒ موج E (۵۴ + کارت پیگیری Sidebar). شرط: بین موج‌ها هیچ تست زنده (تصمیم ۱۸).

## پیام‌های رسیده
| تاریخ | از | خلاصه | تکلیف |
|---|---|---|---|
| ۰۸/۰۶ | CORE-M34 | 3019 sync شد به `464f73de`، فقط پنل restart، 4033 دست‌نخورده | ✅ |
| ۰۸/۰۶ | PMO-M26 | roles.json (`6d581f20` `759b081f`) ۱۸ ردیف؛ `ledger.sh roles --check` سه هشدار (BRD/HKM/NET در `apps.tsv` کامیت‌نشده)؛ مدل را نمی‌سنجد؛ ۶ نقش unverified (AAT، AIP، BZR، MZB، PAY، UZF) | کارت ۵۴: نقش‌های unverified/هشدار‌دار را در پنل نشان نده یا برچسب بزن؛ مدل را خودش اعتبارسنجی کند |
| ۰۸/۰۶ | SMO-M19 (نقل سعید) | (۱) «یوزر منشی را هم بده که بدم بهش روی پر کردن فرم پارک علم و فناوری کار کنه که در اسناد موسسه شریف برای دانش بنیان هست» (۲) «با توجه به پر شدن کانتکست در مدیر جدید ادامه بده، می خوام با همین چت سازمان هوشمند انجام بده» (۳) «رابط کاربری را مرتب کن و بعد یوزر پس بده» | SMO-M20: **اول** MVP (E/F/G + تست پایانی)، **بعد** حساب منشی `sec01` (خانم رضوی، `aatilis_ops/سازمان/نام‌گذاری-و-کدها.md:131`) روی 3019 + دسترسی چت به پوشه‌ی اسناد شریف (scout با بودجه‌ی بالا) ⇒ به سعید آدرس + شناسه + روال ورود (رمز در چت نه) |

## SMO-M20 (۱۴۰۵/۰۸/۰۶)
- `2f2bdf3b`: PACK ۵۱/۵۲ ✅، کارت تازه‌ی **۵۰پ** (Sidebar ی core پارامتری + `md:hidden` ی session-detail)، کارت ۵۴ با پیام PMO-M26.
- موج E (۵۴ + ۵۰پ) بار اول با قطع سشن از دست رفت (بی تغییر)؛ دوباره فرستاده شد.

## SMO-M21 (۱۴۰۵/۰۸/۰۹) — tech01 روی ایستگاه saeed (فوری، از PMO-M26)
- سنجیده: پنل 3019 (`svc-smart-org`) و runner ی `saeed` (`172.17.0.1:4030`، `CLAUDE_CONFIG_DIR=/home/saeed/.claude`) زنده‌اند و `saeed` در `SMART_ORG_CLAUDE_STATIONS` هست. ولی در `smart_org_db` هیچ کاربری برای tech01 نیست. MEMBER فقط ایستگاه grant‌شده را می‌بیند (`lib/ai/staff-access.ts`). cwd ی مسیر ۱ پوشه‌ی خود runner است، پس چت به worktree های `/home/tech01` نمی‌رسد.
- **تصمیم سعید:** «در همون فولدر خودش با CWD مربوط به فولدرش با ssh بتونه وصل بشه ایستگاه سعید و کار کنه با همون یوزر و پروژه در tech01، نخواد هی جابجا کنیم حساب ها را». یعنی راه چت پنل نیست، ورود جداگانه‌ی CLI در خانه‌ی خود tech01 است.
- روال (کاربر tech01 در خانه‌ی خودش، بی root): `mkdir -m700 ~/.claude-saeed` ⇒ `cp ~/.claude/{settings.json,CLAUDE.md} ~/.claude-saeed/` (اگر هست) ⇒ `CLAUDE_CONFIG_DIR=~/.claude-saeed claude auth login` (سعید در مرورگر با حساب saeed تأیید می‌کند) ⇒ `alias claude-saeed='CLAUDE_CONFIG_DIR=$HOME/.claude-saeed claude'` در `~/.bashrc`. سنجش: `claude-saeed auth status` ⇒ `orgId` = `c85831a4-…`. برگشت: `claude-saeed auth logout && rm -rf ~/.claude-saeed` و حذف alias. اختیاری، برای دیدن همان تاریخچه با `--resume` روی هر دو ایستگاه: `ln -s ~/.claude/projects ~/.claude-saeed/projects` پیش از نخستین اجرا.
- اجرا نشد: من به `/home/tech01` دسترسی ندارم (0700) و تغییر روی کاربر دیگر فقط با CORE است. ورود هم تعاملی است.
- **پیگیری همان روز (به دستور سعید):**
  - (۱) کاربر پنل tech01 در `smart_org_db` ساخته شد، با اطلاعات قرارداد emp04 (`aatilis_ops/تیم/04-…/قرارداد`):
    - موبایل `09123774226`، MEMBER محیط «آتیلیس»، staffCode `tech01`.
    - grant فقط `(saeed, CLAUDE_CODE_OWNER)` = `c6bb0571ae7ccf9e1eadac40e`. membership: `c040eb781266e6b9a7f118ded`.
    - رمز در `~saeed/.config/smart-org-secrets/tech01-panel.txt` (0600)، در چت نه.
    - سنجش روی 3019: ورود ۲۰۰ و `/api/chat/stations` ⇒ فقط «ایستگاه سعید» + Ollama. پیام واقعی هنوز فرستاده نشده.
    - برگشت: `revokedAt` روی grant.
  - (۲) «کارت‌های ظاهر پنل»: همه‌ی MVP (۵۰ب/۵۰پ/۵۱/۵۲/۵۴–۵۷) ✅ و 3019 روی `eb2b7176` بود.
    - کارت ۵۳ نوشته شد (`234ae832`)، ساخته شد و audit شد (ردیف PACK).
    - از CORE-M41 sync ی 3019 به `ff9e4ab8` خواسته شد.
- **کار باز به ترتیب:**
  1. خبر sync از CORE.
  2. **یک** تست مرورگری پایانی (impl-tester روی 3019، فهرست بند ۴ ی «کار باز» ی SMO-M19 + پنل کناری ۵۳: `[data-slot="workshop-side-panel"]`، `aria-label` «پنهان کردن پنل»/«نمایش پنل»، Sheet موبایل).
  3. پیگیری‌ها: مهاجرت `session-detail.tsx` به `useConsoleTimeline`؛ حساب منشی `sec01` (خواسته‌ی SMO-M19)؛ طراحی «۳۰-ب».

## SMO-M22 (۱۴۰۵/۰۸/۰۹) — sync ی 3019 و تست پایانی
- sync: CORE-M41 ⇒ 3019 روی `ff9e4ab8`. ورود ۲۰۰ روی 127.0.0.1 و 192.168.2.11، db:generate لازم نشد، فقط پنل restart شد (خبر از راه PMO-M26).
- **تست مرورگری پایانی** (impl-tester روی 3019، دفترچه `761e2e38` `3c479a37`):
  - tech01 فقط «ایستگاه سعید» + Ollama را می‌بیند (UI و `/api/chat/stations`)، و «سشن‌های کنسول» برایش نیست. ✅
  - پنل کناری ۵۳: دسکتاپ toggle، موبایل Sheet. ✅
  - ۵۰ب: در ۳۶۰، `scrollWidth`=۳۶۰ (قبلاً ۱۰۸۷). در ۷۶۸ سایدبار کنار با toggle. ✅
  - ۵۱/۵۲ (ریل، thread، «گفتگوی تازه»): ✅
  - ۳۰ ثانیه بی خطای کنسول. ✅
  - **نسنجیده: موج C** (رشد پاسخ در حباب، «جداکردن» + UsageRecord، جمله‌ی سهمیه‌ی wake). tester به سقف ۶۰ نوبت خورد.
- **تصمیم سعید ۱۹** (پاسخ به AskUserQuestion: «۳۰-ب» حالا ساخته شود؟): «فعلا با سوال به صورت فلت در چت پیش ببره، بعدا این موضوعات را پیاده می کنیم — الان منتظره».
  ⇒ `services/claude-runner/CLAUDE.md` (cwd ی runner، `2ef4e582`): AskUserQuestion/ExitPlanMode صدا زده نشود، سؤال با متن ساده و گزینه‌های شماره‌دار پرسیده شود. «۳۰-ب» برای بعد ماند.
- ⚠️ برای سعید گفته شد: runner با `-p --permission-mode default` و cwd ی پوشه‌ی خودش اجرا می‌شود. پس ابزارهای نوشتنی (Edit/Bash) در چت پنل بی‌پرسش رد می‌شوند و چت به پروژه‌های tech01 نمی‌رسد. سؤال باز ۳ ی PACK (cwd و ابزار مسیر ۱) هنوز بی‌جواب است. کار واقعی tech01 روی پروژه از راه CLI (روال SMO-M21) است.
- **کار باز به ترتیب:**
  1. موج C نسنجیده: فقط با تأیید سعید و یک verify ی کوتاه (OTP ≤۵/ساعت، wake ≤۵/روز).
  2. پیگیری‌ها، فقط با تأیید سعید: مهاجرت `session-detail.tsx` به `useConsoleTimeline`، حساب `sec01`، «۳۰-ب» (تصمیم ۱۹: بعداً)، سؤال باز ۳ (cwd/ابزار مسیر ۱).
- دروازه‌ی جانشین (PMO-M26): **منتظر سعید** — SMO-M23 ساخته نشد.

### SMO-M22 ادامه — تصمیم ۲۰ (per-user)، پیش از restart برای RC
- بعد از «منتظر سعید»، سعید کار تازه داد. تصمیم‌های ۲۰ تا ۲۰-ث در PACK آمده‌اند (`ba51ea55` `a68cbbdc`).
  - طرح: `DESIGN-PERUSER.md` (`7e642512`).
  - کارت‌ها: `cards/58.md`–`65.md` (`20dfdc80`).
  - CORE: `CORE-REQ-PERUSER.md` (§۱ انجام شد، و تصمیم‌های ۱-۸ = بستن 5432 و ۱-۹ = disable ی sec01: `edb2d3e2`).
- موج A ✅ (audit پاک):
  - ۵۸ = `d1d46707` `eeb4c8de` (check ۱۰/۱۰).
  - ۶۰ = `ea0ed609`. migration روی `smart_org_db` اعمال شد. ⚠️ پذیرش ۳ اجرا نشد (check ی `normalizeLinuxUser`) ⇒ کارت chore ی کوچک: `apps/smart-org/app/api/staff-access/__checks__/linux-user.check.ts`.
- CORE-M42 (`role_addr.py CORE`): login ی tech01 منتظر کد سعید است (tmux `core41login`). §۲ پس از ۵۸ قابل شروع است.
- **ادامه:**
  1. خبر §۲ به CORE.
  2. موج B: ۶۱ (impl-build) ‖ ۶۳ (impl-feature)، با wave-runner. wave-runner نمی‌تواند کارگر را resume کند ⇒ اگر قطع شد، مدیر مستقیم به شناسه‌ی کارگر SendMessage می‌زند.
  3. موج C: ۶۲ ‖ ۵۹.
  4. کارت تازه‌ی **۶۶** (UI ی چندنمونه‌ای کنسول در `app/dashboard/**`، از گزارش ۶۲). بدون آن tech01 کنسولش را در پنل نمی‌بیند.
  5. موج D: ۶۴ ‖ ۶۵.
  6. CORE §۳ ⇒ یک تست مرورگری پایانی ⇒ تحویل tech01.

### SMO-M22 — تحویل به SMO-M23 (کانتکس ~۲۰۰k)
- **انجام‌شده، audit پاک، روی main:**
  - ۵۸ = `d1d46707` `eeb4c8de`
  - ۶۰ = `ea0ed609`
  - ۶۳ = `7d4cd0b9`. گیت مسیر ۱ تا وقتی `SMART_ORG_STATION_LINUX_USERS` خالی است خاموش است، و OWNER را هم می‌گیرد.
  - ۶۱ = `08cd72d0`
  - **۶۷ (تازه)** = `a9ea4aca`. توکن هر ایستگاه در درگاه: `CLAUDE_RUNNER_STATION_TOKENS`.
  - ۵۹ = `d45320e5` `94940bbf`. pidfile های آزمایشی پاک شدند.
- **در جریان هنگام تحویل: کارت ۶۲** (گیت کنسول per کاربر لینوکس، impl-build). نتیجه را با `git log -- apps/smart-org/lib/console/auth apps/smart-org/app/api/console` ببین. اگر کامیت نکرده بود، `git status` روی همان مسیرها را بخوان. audit: `card-audit.sh --commit <sha> --paths "apps/smart-org/lib/console/auth/,apps/smart-org/app/api/console/" --app smart-org`. گزارش ۶۲ فهرست فایل‌های UI برای ۶۶ را دارد. اگر گم شد، impl-scout بفرست.
- **CORE-M42** (`role_addr.py CORE`):
  - ✅ ۱-۱ (login ی tech01)، ۱-۸ (5432 بسته)، ۱-۹ (sec01 disabled).
  - ✅ ۲-۱ تا ۲-۳: runner ی tech01 با bypass روی 4034. egress-guard برای پاسخ به درگاه گسترده شد.
  - ⏳ ۲-۴ را دارد: env ی ۶۷ + ردیف tech01 + restart ی `atlas-ai-print-api-dev` (watch نیست).
  - به CORE گفته شد: در §۳، **اول** `User.linuxUser` را برای سعید `'saeed'` و برای tech01 `'tech01'` پر کند، بعد `SMART_ORG_STATION_LINUX_USERS` را بگذارد؛ وگرنه چت سعید بسته می‌شود.
- **ادامه، بی سؤال (پیام PMO از قول سعید: «پیش ببر تا کارش تمام بشه»):**
  1. audit ی ۶۲.
  2. کارت **۶۶**: UI ی چندنمونه‌ای کنسول (`app/dashboard/**`، فهرست از گزارش ۶۲)، با impl-feature. tech01 باید هر دو ایستگاه `tech01` و `tech01-redman` را ببیند.
  3. کارت chore ی کوچک: check ی `normalizeLinuxUser` (پذیرش ۳ ی کارت ۶۰).
  4. موج D: ۶۴ ‖ ۶۵. در ۶۴ env ی ۶۷ (`CLAUDE_RUNNER_STATION_TOKENS`) و `SMART_ORG_STATION_LINUX_USERS` ی ۶۳ را هم بیاور.
  5. §۳ ی CORE-REQ-PERUSER را به CORE بده.
  6. **یک** تست مرورگری پایانی روی 3019 (impl-tester): ورود tech01 ⇒ چت روی `~/projects` با bypass، و کنسول هر دو ایستگاهش. سعید چت خودش را روی saeed دارد.
  7. تحویل به سعید: آدرس، شناسه، روال ورود. رمز در چت نه.
  8. سپس موج C ی نسنجیده و مهاجرت `session-detail` ⇒ `useConsoleTimeline`.
- تله: wave-runner نمی‌تواند کارگر قطع‌شده را resume کند. در این نوبت کارگرها را مستقیم و دوتادوتا فرستادم و قطع‌شده را با SendMessage به شناسه‌اش ادامه دادم.

## SMO-M23 (۱۴۰۵/۰۸/۱۰) — تحویل به SMO-M24 (کانتکس ~۲۰۰k)
- **انجام‌شده، audit ی مدیر، روی main** (worktree `smo-m23` ادغام شد):
  - ۶۲ = `a9fb5627` (از SMO-M22).
  - ۶۸ (تازه) = `612f846d` `d5d87e93`: `normalizeLinuxUser` از `route.ts` به `lib/staff-access/` رفت. export ی غیرمجاز در route، `next build` را می‌شکست. check ۲۱/۲۱.
  - ۶۴ = `11d2fbb9` + اصلاح مدیر `1035c81b`: env های per-user در `.env.example` خالی‌اند و فقط نمونه کامنت شده است. addendum ی `claude-runner/HANDOFF_TO_OFFICE_SERVER.md` همه‌ی ردیف‌ها و ترتیب درست را دارد.
  - **۶۹ (تازه، امنیتی)** = `4aed1dcf` `63cd94c0` `412cb512` `bda13961`. حفره‌ی پس از ۶۲: `chat/[id]/attach` و شاخه‌ی کنسول `messages` بی نمونه به 4033 ی سعید می‌رفتند. حالا ستون `ChatConversation.consoleInstance` (migration `20261101110131_add_chat_console_instance` روی `smart_org_db`) اضافه شده و `assertInstanceInScope` اعمال می‌شود. `sse.ts`/timeline per-instance شد.
  - ۶۶ = `f1ca24bc` `992e2dcd` `d0bb4a42` + کامنت دم دیالوگ‌ها (`git log --oneline -3 -- apps/smart-org/app/dashboard/console/_actions`).
- **CORE-M42**: به او گفتم §۳ را تا merge ی ۶۹ نزند. ۶۹ اکنون روی main است ⇒ §۳ آزاد است (بند ۲ پایین). ۲-۴ (env ی ۶۷ + restart ی درگاه) با خودش است.
- **ادامه، بی سؤال:**
  1. ✅ دم ۶۶ = `7adcc16d` (tsc پاک). main = `7adcc16d`.
  2. ✅ فرستاده شد (SMO-M23، پس از merge). نتیجه را CORE به جانشین می‌دهد. متن پیام: «۶۹ روی main است، §۳ آزاد است. جدول env در addendum ی کارت ۶۴ است. اول `User.linuxUser`، بعد env. `SMART_ORG_CONSOLE_INSTANCES` ردیف `saeed` را هم بخواهد. پس از merge باید 3019 sync و restart شود. migration ی ۶۹ پیش‌تر روی DB اعمال شده است.»
  3. کارت ۶۵ (سند استقرار per-user + چک‌لیست دو گیت). اعداد و نام‌های merge‌شده‌ی ۵۸–۶۹ را بنویسد، و یک ردیف هم برای «grant ی `CONSOLE_APPROVE_SUCCESSOR` برای tech01 = گام عملیاتی» داشته باشد.
  4. **یک** تست مرورگری پایانی روی 3019 (impl-tester): tech01 ⇒ چت روی `~/projects` و کنسول هر دو ایستگاه `tech01`/`tech01-redman`. tech01 ⇒ چسباندن به سشن ایستگاه `saeed` رد شود. سعید ⇒ همه‌ی نمونه‌ها با badge.
  5. تحویل به سعید: آدرس، شناسه، روال ورود. رمز در چت نه.
  6. سپس موج C ی نسنجیده، و مهاجرت `session-detail` ⇒ `useConsoleTimeline`.
- **پیگیری‌های کوچک (کارت chore):** حذف overload ی بی‌نمونه‌ی `consoleWriteFetch` در `actions/_lib.ts` (دیگر مصرف‌کننده ندارد). helper ی «خواندن `linuxUser` از DB + `scopeFor`» در `lib/console/auth`، به‌جای سه تکرار در gate/page/layout.
- **تله‌ها:**
  - worktree بی `node_modules` است ⇒ tsc/tsx/prisma نمی‌کنند. در `smo-m23` سه symlink به checkout ی اصلی زدم (`/node_modules` در `.git/info/exclude`).
  - check های `__checks__` با alias `@/` را از `apps/smart-org` اجرا کن (`../../node_modules/.bin/tsx …`).
  - کارگرهای impl-chore در ۳۰ نوبت و impl-feature در ۱۰۰ نوبت قطع می‌شوند ⇒ با SendMessage به شناسه‌شان ادامه بده.

## SMO-M24 (۱۴۰۵/۰۸/۱۰)
- ۶۵ = `5d2e0481` `6db4ea0b` (audit پاک است). سند `features/staff-access/HANDOFF_TO_OFFICE_SERVER_PERUSER.md` جدول ۵۸–۶۹ را با sha دارد، دو گیت، `git pull` ی کلون و ردیف «grant ی CONSOLE_APPROVE_SUCCESSOR برای tech01 = گام عملیاتی». در `HANDOFF_TO_OFFICE_SERVER.md` ردیف‌های ۵ و ۸ دیگر `/health` نمی‌گویند.
- منتظر CORE-M42 برای §۳ هستم. بعد از آن **یک** تست impl-tester روی 3019.

## SMO-M25 (۱۴۰۵/۰۸/۱۲) — per-user برای tech01 و sec01 تمام
- §۳ ی tech01 را CORE-M48 زد (کنسول 4043، env پنل، `linuxUser`). grant ی ایستگاه `tech01` کم بود (فقط `saeed` داشت) ⇒ افزوده شد.
- **روال کارمند تازه** (دستور سعید: «روتین باشه»): `aatilis_ops/اسناد/فنی/سرور دفتر/scripts/smart-org-staff-add.sh` + `docs/02-services/smart-org-کارمند-تازه.md` (`ecb8079`). idempotent است: روی tech01 diff صفر. sec01 با همین اسکریپت بالا آمد: runner 4035 bypass روی `~/.claude-zeynali` (اصلی)، کنسول 4045 با `sec01` و `sec01-redman`، و egress ی 1002 به `172.16.0.0/12`.
- کاربر پنل sec01 = سیده نرگس رضوی (MEMBER، staffCode و linuxUser `sec01`، grant ایستگاه sec01). رمز موقت در `~/داده/smart-org-پنل-ورود.md` است.
- تست (impl-tester + smoke ی API ی مدیر): ایستگاه‌ها per-user ✅، کنسول sec01 فقط نمونه‌ی خودش ✅، attach به saeed ⇒ ۴۰۴ ✅، OWNER هر سه نمونه ✅. چت sec01 ⇒ `/home/sec01/projects` ✅ (curl). چت tech01 فقط در فهرست ایستگاه سنجیده شد، چون رمز tech01 را نداریم.
- **تله‌ها:**
  - gate ی `flow-check.mjs` روی 3019 نمی‌تواند پروسه‌ی svc-smart-org را بخواند ⇒ sha را مدیر با root می‌سنجد و تست با `--flows` تنها اجرا می‌شود.
  - fixture ی User پاک‌شدنی نیست (ConsoleAuditLog append-only است) ⇒ غیرفعال شد.
  - فایل flow ی ورود رمز دارد ⇒ کامیت نشود.
- باز: موج C، مهاجرت `session-detail`، و پیگیری‌های کوچک SMO-M23 (فقط با تأیید سعید). توکن کنسول saeed هنوز نمونه‌ی dev است (CORE).

## SMO-M26 (۱۴۰۵/۰۸/۱۳) — آمادگی پرزنت مشتری ۰۸/۱۴ بعدازظهر (کانتکس ۲۰۰k ⇒ تحویل)
- اسناد: `docs/smart-org/tasks/demo/READINESS.md` (سبز/زرد/قرمز + تصمیم‌های سعید) و `demo/PACK.md` + `cards/01–07`. مخاطب: موسسه شریف (مشتری و معرف) و وارش (مشتری). داده‌ی دمو ساختگی است.
- **تصمیم‌های سعید (🔴 دوباره نپرس):** هر چهار رفع؛ ایستگاه دمو = zeynali؛ tenant ی آتیلیس؛ رمز تصادفی قوی؛ کارت ۶ افزودنی و شرطی؛ restart ی ai-hub؛ **deploy ی 3019 هر بار که کارتی آماده شد، با تگ و dump، بی پرسش دوباره**؛ لندینگ با الگوی etebar و سبک ClickUp.
- **روی main و روی 3019 (HEAD `eb14103d`):** کارت ۴ (`aa1c5b1a`، پیام سقف مصرف؛ ai-hub restart شد و dist را سنجیدم)، کارت ۵ (`6884648b`، allowedDevOrigins؛ chunk با Origin ی smart.aatilis.ir ⇒ ۲۰۰)، کارت ۱ (`53c70d6f`، seed اجرا شد: ۱۲ عضو و ۵ دسترسی AI)، کارت ۰۷ لندینگ (`eb14103d`؛ `/` ⇒ ۲۰۰، بی overflow در ۳۶۰px). رمز دمو در `~/داده/smart-org-پنل-ورود.md`.
- **deploy ی 3019:** `ssh server01 'pct exec 103 -- bash -s <تگ> [restart]' < deploy3019.sh` (متن اسکریپت پایین). اول `git push shared main` و dump ی `smart_org_db` به `~/backups/smart-org/`. svc-smart-org به `/srv/git` دسترسی ندارد ⇒ fetch با root و بعد chown (اسکریپت این را می‌کند). تگ‌ها: `smo-m26-rollback-1` (=`cd36dad6`) و `-2` (=`53c70d6f`)، و در مخزن محلی `smo-m26-pre-aihub`. تغییر `next.config` restart لازم دارد؛ page و proxy نه.
  ```
  set -e; cd /srv/smart-org/atlas-platform; G="git -c safe.directory=*"
  $G tag -f "$1" HEAD; $G fetch -q /srv/git/atlas-platform.git main; $G merge -q --ff-only FETCH_HEAD
  find . -path "*/node_modules" -prune -o -path ./.next -prune -o ! -user svc-smart-org -print0 | xargs -0 -r chown svc-smart-org:svc-smart-org
  chown -R svc-smart-org:svc-smart-org .git; [ "$2" = restart ] && { systemctl restart smart-org-panel; sleep 15; }; systemctl is-active smart-org-panel
  ```
- **در جریان:** کارت ۲ (گفتگوهای seed ی مدیرها + قرارداد ساختگی): کارگر impl-feature روی شاخه‌ی `worktree-agent-a7f27d351edf274b9` است. نتیجه به SMO-M26 برمی‌گردد ⇒ جانشین شاخه را audit کند (`git log main..<شاخه>`)، ادغام کند و `db:seed:demo-chats:smart-org` را بزند. اگر کامیتی نبود، کارت را از نو بفرستد.
- **مانده، به ترتیب:**
  1. کارت ۳: صفحه‌ی `/dashboard/org-chart` (impl-feature).
  2. کارت ۶: `services/claude-runner/demo-materials` (impl-feature).
  3. رفع‌های لندینگ از اسکرین‌شات ۱۲۸۰ (`$CLAUDE_JOB_DIR/tmp/landing-desktop.png` ی SMO-M26): لوگوی شکسته در هدر، نوار سفید خالی زیر hero (mockup ندارد)، و متن‌های «nطرفه» و «BI» در کارت‌های ویژگی. badge ی «N» ی Next dev هم پیداست (چون پنل dev-mode است، CORE-M28).
  4. deploy.
  5. **یک** تست impl-tester روی 3019 با سناریوی READINESS و کاربر دمو 09120007001، روی ایستگاه zeynali، و بسنجد که ریل سشن‌ها برای کاربر دمو خالی از سشن واقعی است.
  6. تحویل به سعید: آدرس و روال ورود (رمز در چت نه).
- ریسک باز: نام ساختگی «آروَن پارس» شبیه برند آروان است. پیشنهاد عوض‌کردن نام به سعید داده شد و هنوز جوابی نیامده.
- **تله‌ها:** worktree ی کارگر `isolation:worktree` از main ی قدیمی ساخته می‌شود (لندینگ کارت ۵ را نداشت) ⇒ در پرامپت بگو «اول `git merge main`». Playwright محلی فقط با `executablePath=~/.cache/ms-playwright/chromium-1243/chrome-linux64/chrome` بالا می‌آید. impl-scout برای تشخیص در ۲۰ نوبت قطع شد؛ تشخیص سنجشی را خود مدیر با چند دستور زد (قاعده‌ی ۱، استثنای تشخیصی).
- SMO-M25 `020d795d` در آغاز این نوبت `working` بود ⇒ بسته نشد. جانشین state را بسنجد و فقط اگر working نبود ببندد. worktree ی `smo-m25` مال اوست.
- **به‌روزرسانی پایان SMO-M26:**
  - کارت ۲ با rate limit ی حساب (`resets 5:20am`) قطع شد. فایل نیمه‌کاره و کامیت‌نشده: `.claude/worktrees/agent-a7f27d351edf274b9/packages/core/database/prisma/smart-org/seed-demo-chats.ts`. worktree را نگه داشتم. جانشین فایل را بخواند و ادامه بدهد، یا کارت را از نو بفرستد.
  - **لوگوی موقت سازمان هوشمند** را سعید در چت SMO-M26 فرستاد: شش‌ضلعی آبی با سه دایره‌ی «آدم» دورش، روی پس‌زمینه‌ی سفید. فایلش روی دیسک ذخیره نشد ⇒ از سعید بخواه دوباره بفرستد، یا آن را در `~/داده/` بگذارد. بعد در هدر و footer ی لندینگ، favicon و هدر داشبورد جای لوگوی شکسته بنشیند (کارت chore).
  - SMO-M25 `020d795d` در state ی `done` بود ⇒ `claude stop` شد.

## SMO-M27 (۱۴۰۵/۰۸/۱۳) — جمع‌کردن بسته‌ی پرزنت و رفع‌های زنده‌ی سعید (توقف به خواست سعید، کمبود توکن)
- **روی main و روی 3019** (HEAD `33956486`، تگ‌های `/srv`: `smo-m27-rollback-1`…`-9`؛ dump ها در `~/backups/smart-org/`): کارت ۲ (`71191d8e`)، کارت ۳ چارت سازمانی (`88c78092`)، کارت ۶ مواد دمو (`b6945ec0`)، تغییر نام سازمان دمو به «گروه صنعتی نیلوفر پارس» و slug `demo-niloofar-pars` (`93c7c5f2`؛ workspace ی قدیم purge شد، seed تازه زده شد؛ DB ی 3019 همان `smart_org_db` ی dev است)، لندینگ و لوگو (`a2cc1113`)، و رفع‌های زنده‌ی سعید: پوسته‌ی demo1 همه‌جا (`6891adde`)، **حذف «گفتگو» از UI**؛ محوریت با سشن‌های CLI در بخش «مدیرهای هوشمند» ی سایدبار (`2d522c71`، `48f34169`؛ API و جدول‌های chat دست‌نخورده)، «کنسول سشن‌ها» ⇒ «مدیریت دستگاه‌ها» در منوی کاربر هدر، لوگو با `<img>` ی ساده چون `/_next/image` در مرورگر سعید NS_BINDING می‌داد (`a4dfe381`)، ردیف فشرده و tooltip (`93848074`)، ستون آیکن به سبک ClickUp از الگوی demo4 ی مترونیک (`a8c58aff`)، و «به‌زودی» ی مترونیکی روی اسناد، چت، زمان‌بندی و تقویم (`33956486`).
- **تصمیم‌های سعید (🔴 دوباره نپرس):** پنل فعلاً dev-mode بماند تا رفع‌ها سریع زنده شوند (deploy بی restart؛ HMR). گفتگو (ChatConversation) کلاً از UI حذف. عنوان‌ها: «مدیرهای هوشمند» و «مدیریت دستگاه‌ها». کاربران و چارت سازمانی زیر «بیشتر». الگو از etebar و مترونیک، نه ساخت از صفر. هر کار ⇒ deploy با `deploy3019.sh` بی پرسش.
- **مانده:**
  1. شاخه‌ی `smo-m27-chat-sheet-wip` (`ae84fbb8`، worktree ی `.claude/worktrees/agent-aa3070539b802c295`): نمای مدیر به سبک `vendor/metronic/.../partials/topbar/chat-sheet.tsx` با ورودی ثابت پایین (Enter = ارسال)، باگ «کلیک روی مدیر بعدی نما را عوض نمی‌کند» (`?s=` واکنشی + `key`)، و tooltip ی هم‌رنگ با متن. کارگر پیش از کامیت متوقف شد؛ tsc سبز بود. **audit کن، تست کن، و بعد ادغام.**
  2. کشوی موبایل هنوز منوی متنی قدیم را دارد و ستون آیکن در آن نیست.
  3. کاربر دمو دستگاه pin‌شده ندارد ⇒ «مدیرهای هوشمند» برایش خالی است. سعید با کاربر خودش ارائه می‌کند.
  4. تست impl-tester نیمه‌کاره ماند و قبل از رفع‌های زنده بود؛ یادداشت‌های کامیت‌نشده‌اش در `docs/smart-org/testing/BROWSER_NOTES*.md` و `testing/flows/demo-readiness.json`.
  5. سعید خواست ادامه روی **ایستگاه redman** باشد و در پنل زیر «مدیرهای هوشمند» دیده شود. تعارض: CLAUDE.md (redman مختص tech01) و حافظه (redman ۰۸/۰۶ برای Claude Code مسدود). پرسیده شد و سعید فقط «توقف کارگر» را انتخاب کرد ⇒ **جانشین ساخته نشد**. سازنده‌ی بعدی ایستگاه را از سعید بپرسد.
- **تله‌ها:** کارگرها زود به سقف نوبت می‌خورند ⇒ یک کار در هر کارت، و کارهای مکانیکی با sed. با `TaskStop` کار کامیت‌نشده در worktree می‌ماند. `smart.aatilis.ir` از این ماشین (بیرون از وایرگارد) فقط ۴۰۳ می‌دهد ⇒ با `http://192.168.2.11:3019` بسنج.

## SMO-M28 (1405/08/13) — رفع‌های زنده‌ی پنل، ادامه (ایستگاه redman به خواست صریح سعید)
- شاخه‌ی `smo-m27-chat-sheet-wip` audit شد (diff ۴ فایل، ادغام main بی‌تعارض؛ tsc فقط خطای محیطی `@atlas/sms` در worktree) ⇒ ادغام در main (`46f57a56`) و deploy روی 3019 (تگ `smo-m28-rollback-1`، dump ی `~/backups/smart-org/smart_org_db-pre-smo-m28-deploy-*.sql`). worktree و شاخه حذف شد.
- `deploy3019.sh` روی دیسک نیست ⇒ متن آن در بخش SMO-M26؛ کاربر pg_dump `atlas` است (`docker exec atlas-postgres-dev pg_dump -U atlas smart_org_db`).
- مانده‌های SMO-M27 بندهای ۲ تا ۴ باز است.
- **بعدی‌ها روی main و 3019** (تگ‌های `smo-m28-rollback-2…7`): ترتیب سایدبار با زنده‌ها بالا (`4b8b8f17`)، آیکن «مدیرها» (`cpu` در KeenIcons نیست ⇒ `technology-2`)، «پیشخوان» بالای «مدیرها»، خطای کنسول کاربرهای دیگر به owner نشان داده نمی‌شود، ارسال پیام تا وقتی سشن `stopped` نشده (`done` بسته نیست؛ SSE بعد از `closed` ی غیر stop دوباره وصل می‌شود؛ حباب تکراری step-up حذف شد) (`3c93d8e2`)، نام سشن در breadcrumb ی هدر و حذف ردیف سربرگ chat (`2c4d92ec`)، دکمه‌ی «+» ی کارت ۵۷ در سایدبار (`8283fb43`).
- **منشی (sec01):** کنسولش روی 4045 بود که در bad ports ی Fetch است ⇒ CORE-M56 آن را به 4047 برد. CORE-M57 کپی محدود aatilis_ops و BRD-M9 (`222116b6`) را زیر sec01 ساخت. **باگ ۴۰۱:** توکن unlock با `SESSION_CONSOLE_TOKEN` ی saeed امضا می‌شد و کنسول sec01/tech01 با توکن خودش می‌سنجد ⇒ کارگر `resignUnlockTokenFor` در `consoleWriteFetch` (ادغام و deploy شد، `36b65000`، تگ `smo-m28-rollback-8`؛ جانشین بسنج که در `ConsoleAuditLog` ی کاربر `cd7c31a449d0ab8f886853fed` MESSAGE دیگر 401 نیست).
- **سشن‌های ساخته‌شده** (همه zeynali، جز CEO-M24 روی redman به خواست سعید): CEO-M24 `95affff8` (کاتالوگ وارش)، CORE-M55 `7171ab58` (وایرگارد server02)، CORE-M56، CORE-M57، و «دستیار — سازمان هوشمند / پشتیبانی کاربران پنل» `941000f9` که مشکل ساختاری را با SendMessage به «مدیر — سازمان هوشمند» می‌دهد ⇒ **جانشین باید روی zeynali باشد** (از redman، SendMessage به zeynali نمی‌رسد). SMO اختیار ساختن مدیر سرور دفتر / CORE را از سعید دارد.
- **کار اول جانشین (باگ تازه‌ی سعید، ثبت‌نشده در کد):** در `session-chat.tsx` حباب‌های محلی (`sentMessages`) بعد از همه‌ی `lines` ی timeline رندر می‌شوند ⇒ پیام کاربر پایین می‌چسبد و پاسخ‌ها بالای آن می‌آیند؛ چند پیام پشت هم زیر هم جمع می‌شوند. رفع: پیام کاربر به ترتیب زمانی در timeline بنشیند — حباب محلی وقتی همان متن در timeline (رویداد user) آمد حذف شود، و تا آن موقع بر اساس `at` میان خطوط مرتب شود.
- **تله‌ها:** state ی سشن bg در `claude agents` حتی بین نوبت‌ها `working` می‌ماند ⇒ اسکریپت انتقال خودکار «پس از idle» کار نکرد. پیام‌های سعید از پنل به‌صورت cross-session از `tmp-*` می‌رسند. پورت کنسول تازه را از bad ports ی Fetch دور نگه دار.

## SMO-M29 (۱۴۰۵/۰۸/۱۳) — رفع‌های زنده‌ی پنل، ادامه (تحویل در کانتکس ۲۰۰k؛ از zeynali به redman منتقل شد چون zeynali به سقف ۵ ساعته خورد، آزاد ۲۳:۱۰)
- **روی main و 3019** (تگ‌های `/srv`: `smo-m29-rollback-1…6`، dump ها در `~/backups/smart-org/smart_org_db-pre-smo-m29-deploy-*`): ترتیب زمانی پیام‌ها (`2f2947dd`)؛ پاسخ SendMessage ی سشن به سوکت tmp در transcript (`ff6dac36`)؛ نمایش فایل‌های SendUserFile در چت (`bfd75c3c`، `56d4d57a`؛ endpoint ی `GET …/file?path=` فقط برای مسیری که در transcript همان سشن آمده)؛ زمان کامل transcript (`1bcc2909`)؛ پیوست چند فایل از چت ⇒ `~/داده/پیوست‌ها/<شمسی>/<short>/` (`b105e19a`، `b23d3d98`؛ زنده سنجیده شد)؛ کارت پرسش AskUserQuestion (`3c18bef5` کنسول: `GET …/question` و `POST …/answer` با `claude attach` در pty، `f2058f04` پنل؛ merge `31305048`).
- **🔴 deploy ی کنسول:** تغییر `services/session-console` ⇒ هر سه کنسول restart لازم دارند. sec01 و tech01 از checkout های `/srv/claude/<u>/atlas-platform` اجرا می‌شوند ⇒ `su - <u> -c "git fetch origin main && git merge --ff-only FETCH_HEAD"` و بعد `systemctl restart smart-org-session-console{,-sec01,-tech01}` (اسکریپت: `/home/saeed/.claude-zeynali/jobs/b4b5e501/tmp/cons2.sh`؛ deploy3019.sh کنار آن).
- ۴۰۱ ی منشی سنجیده شد: بعد از `36b65000` همه‌ی MESSAGE ها OK.
- **در جریان:** کارت SMO-M29/7 (impl-feature، worktree ی `agent-a8310276657677d39`): کارت پرسش در اولین استفاده‌ی واقعی (SMO-M29 روی ایستگاه redman) در پنل نیامد و پنل هنگ کرد ⇒ تشخیص (ایستگاه redman در `SESSION_CONSOLE_STATIONS`؟ شرط poll ی blocked؟ حلقه‌ی render؟) و رفع با آزمون زنده. جانشین شاخه را audit، ادغام و deploy کند. اگر کامیتی نبود، کارت را از نو بفرستد. **تا آن وقت با سعید و منشی از AskUserQuestion استفاده نکن.**
- **منشی و BRD-M9 (`222116b6`، sec01):** BRD-M9 پیام‌های tmp-* را پیام هم‌تا می‌دید و با SendMessage جواب می‌داد ⇒ به او گفته شد جواب را در متن عادی، فارسی و کوتاه بدهد و AskUserQuestion نزند. دو بار گیر کرد (بعد از SendUserFile، و روی AskUserQuestion) ⇒ `claude stop` + `claude respawn` (زیر sec01). پیام به سشن sec01: `claude -p … --tools ListAgents,SendMessage,Read` با `CLAUDE_CONFIG_DIR=~/.claude-zeynali` زیر `su - sec01` (اسکریپت `sec6.sh` و متن `/tmp/brd-m29.txt`). کاتالوگ: A4، ۸ صفحه، جزئیات جلسه از منشی.
- **وایرگارد گوشی‌ها (CORE `f90718d2` روی redman):** منشی `10.0.0.7` (`~/داده/wg-گوشی-منشی/`) و tech01 `10.0.0.8` (`~/داده/wg-گوشی-tech01/`). conf و QR برای سعید فرستاده شد. aatilis_ops تا `7e8a505` ادغام شد. مانده: handshake ی اول (هاب: `wg show wg0 latest-handshakes`).
- **باز از سعید:** «ریموت سشن‌هایی که با من صحبت می‌کنی را خاموش کن». پرسیده شد کدام (مدیرهای پنل یا پیام‌رسان‌های tmp-*)، ولی کارت پرسش در پنل نیامد ⇒ جواب نگرفت. دوباره در **متن** بپرس. بعد: «اصلاحات تکمیلی» ی سعید (منتظر است بگویی آماده‌ای).
- **تله‌ها:** حساب zeynali در ساعت شلوغ به سقف ۵ ساعته می‌خورد و کارگرها وسط کار قطع می‌شوند ⇒ کار کامیت‌نشده در worktree می‌ماند و کارگر تازه می‌تواند از همان مسیر ادامه بدهد. پیام از redman به دستیار پنل (941000f9، zeynali) نمی‌رسد. `uds:` در isPanelSocket پاسخ به هم‌تای uds را هم پاسخ پنل حساب می‌کند (کم‌خطر).

## SMO-M30 (۱۴۰۵/۰۸/۱۳–۱۴) — رفع‌های زنده‌ی پنل، ادامه (b10cd3de، redman؛ تحویل در کانتکس ۲۰۰k)
- **روی main و 3019** (تگ‌های `/srv`: `smo-m30-rollback-1…8`، dump ها `~/backups/smart-org/smart_org_db-*smo-m30*`): کارت پرسش AskUserQuestion (`ad3c8218`: CLI برای پرسش باز `state=working,status=waiting` می‌دهد نه blocked؛ زنده روی redman و zeynali سنجیده شد)؛ RC از کنسول حذف (`4b87174f`، `87580595`: `SESSION_CONSOLE_REMOTE_CONTROL` پیش‌فرض off؛ wake همیشه اول respawn)؛ جهت rtl/ltr هر بلوک با یک حرف فارسی (`text-dir.ts`)؛ markdown با react-markdown+remark-gfm+remark-breaks و callout (`0796142a`)؛ نمایش فارسی تگ‌های ماشینی (`b3d46342`)؛ کنسول: یکی‌کردن «در حال کار»، «منتظر پاسخ»، افکت تایپ (`80cc2318`)؛ ورود ۲مرحله‌ای رمز+OTP و خروج پس از ۳۰ دقیقه بی‌کاری، بی OTP ی میان‌کار (`b1cd5f00`، `362daccd`؛ `SMART_ORG_IDLE_TIMEOUT_MIN`؛ کد dev از جدول OTP — `docs/smart-org/testing/DEV_LOGIN.md`). کنسول‌ها با cons2.sh restart شدند (برای RC).
- **🔴 وابستگی تازه روی /srv:** deploy3019.sh نصب نمی‌کند. بعد از تغییر lockfile: `su svc-smart-org -s /bin/bash -c "cd /srv/smart-org/atlas-platform && HOME=/srv/smart-org pnpm install --frozen-lockfile --store-dir /srv/smart-org/.local/share/pnpm/store/v11 --filter @atlas/smart-org..."` (بی `--store-dir` همه را از نو می‌کشد و شکست می‌خورد). checkout ی اصلی react-markdown ندارد ⇒ tsc در main خطای محیطی react-markdown می‌دهد.
- **دمو حذف شد** به دستور سعید (`seed-demo-org.ts --purge`؛ dump ی `smart_org_db-pre-demo-purge-*`).
- **RC ی سشن‌های زنده:** `scripts/ops/rc-off.sh` (attach + `/remote-control` ⇒ Disconnect + پاک‌کردن respawnFlags). ۷ سشن saeed خاموش شد. مانده: `f90718d2` (redman، دو بار FAIL)، `95affff8` (CEO-M24، پرسش باز)، b10cd3de (همین سشن)، و سشن‌های sec01/tech01 (کار PMO).
- **در جریان:** کارگر SMO-M30/9 (worktree `agent-af5b74978e7972367`): پیام پنل مستقیم با `claude attach` + bracketed paste (`92150373`، `SESSION_CONSOLE_MESSAGE_MODE=attach|messenger`، messenger با `--model haiku`)؛ پیگیری: آزمون HTTP روی پورت موقت + checks، بعد کارت ۱۰ (گزینه‌ی «دیگر» در کارت پرسش). وضع نهایی کارگر: idle، stopped (wake خودکار) و پرسش باز (۴۰۹) روی پورت موقت ۴۹۹۹ با HTTP سبز شد؛ checks در `48e91c08`. **باگ باز:** پیامی که وسط working می‌رسد در CLI صف می‌شود (`inFlight.queued: 1`)، ولی اگر نوبت جاری پیش از detach تمام نشود تحویل نمی‌شود و `delivered` اشتباه گزارش می‌شود ⇒ پیش از ادغام کارت 9b لازم است (drain ی تطبیقی یا attach دوباره و تأیید، و استخراج تصمیم وضعیت از `handleMessageViaAttach` برای check). کارت ۱۰ («دیگر») شروع نشده. **ادغام نشده است.** جانشین: 9b ⇒ ادغام ⇒ deploy3019 + **cons2.sh** (کنسول عوض شده). علت مصرف توکن redman همین messenger بود.
- **CORE `a36edc9b` (zeynali):** جداسازی production: smart.aatilis.ir ⇒ prod ی تازه (checkout و DB ی جدا `smart_org_prod`، next build)، nightly.smart.aatilis.ir ⇒ 3019. سعید تأیید کرد. گزارشش به SMO می‌آید.
- **باز:** ۵۰۲ ی گاه‌به‌گاه کنسول (۴۰۳۳) در آزمون زنده؛ لیست تودرتو در markdown حالا باید کار کند (بسنج)؛ highlight.js از Nexus دانلود نشد (tokenizer داخلی).

## SMO-M31 (۱۴۰۵/۰۸/۱۴) — رفع‌های زنده‌ی پنل، ادامه (2afb38be، zeynali؛ تحویل در کانتکس ۲۰۰k)
- **روی main و 3019** (تگ‌های `/srv`: `smo-m31-rollback-1…9`؛ dump ها `~/backups/smart-org/smart_org_db-smo-m31-*`):
  - 9b `7b2b8419`: «تحویل شد» فقط با شاهد `message_matched` گزارش می‌شود؛ پیامی که وسط working می‌رسد گم نمی‌شود، CLI بعد از نوبت می‌فرستدش.
  - 9c `99968673`: پیام به سشن blocked ی بی پروسه و بی پرسش باز ⇒ wake. بنر «منتظر پیام شما» در برابر «جواب را در کارت پرسش بدهید».
  - ۱۲ و 12b: composer با Enter/Ctrl+Enter، دکمه‌ها داخل کادر.
  - 11a: یک اندیکاتور «در حال کار» پایین گفتگو.
  - 11b/11c/11d: فهرست تسک‌ها (`GET /sessions/:st/:short/tasks`؛ id ی TaskCreate فقط در tool_result است) در ستون «جزئیات و وضعیت کار»، که حالا واقعاً رندر می‌شود؛ ردیف توقف و جانشین در همان ستون؛ کارت تسک موبایل بالای composer.
  - `5bcfe277`: سقف خواندن کنسول پیش‌فرض ۲۴۰. علت خطای sec01 در prod همین 429 بود.
  - `5ed38f9b`: متن blockedHint.
- **production:** `smo-prod-3` (=`5ed38f9b`، تأیید سعید). اسکریپت: `aatilis_ops/.claude/worktrees/core-m59/اسناد/فنی/سرور دفتر/scripts/smart-org-prod-deploy.sh` با `bash -s <تگ>`. 9c و 11d و بعد از آن روی prod **نیست** ⇒ `smo-prod-4` با تأیید سعید.
- **کارت ۱۰ («دیگر» در کارت پرسش) — ادغام نشده،** worktree `agent-a4ef4e87831203523`:
  - کامیت‌ها: `3860857e`، `0ab6649f`، `815f7891`، `1616cd87`، `de14a72a`، `d507ca0a`.
  - 🔴 یافته: تا پرسش باز است، transcript ردیف AskUserQuestion ندارد و state.json `multiSelect` ندارد ⇒ main ی فعلی هر multiSelect را تک‌گزینه‌ای حساب می‌کند.
  - 10f: شکل را از صفحه‌ی TUI می‌خواند (`[]` فقط در multiSelect)؛ با شکل نامعلوم ⇒ 409 `question_shape_unknown`.
  - **مانده:** پذیرش زنده روی 4998 (روش 10d: `SESSION_CONSOLE_STATE_FILE` موقت، توکن HMAC ی `lib/unlock-token.js`): یک پرسش تک‌گزینه‌ای و یک multiSelect با «دیگر» و متن فارسی، شاهد tool_result. بعد ادغام + deploy3019 + cons2.sh. چند پرسش هم‌زمان هنوز fail-closed است.
- **کارت ۱۳** `e8ba3e73`: فوتر از layout برداشته شد؛ «درباره‌ی سازمان هوشمند» (دیالوگ، `MenuItem.action`) در منوی کناری. روی 3019.
- **RC:** b10cd3de و f90718d2 خاموش و stop شدند. 95affff8 (CEO-M24، redman) پرسش باز دارد ⇒ دست نخورد. سشن منشی 222116b6 (sec01) را بی `--remote-control` respawn کردم (پشتیبان: `state.json.bak-smo-m31`).
- **CORE:** جداسازی prod انجام شد (CORE-M59 `b135f8a0` redman، blocked: رکورد A ی `nightly.smart` در آروان با سعید). کار SMO از آن: `nightly.smart.aatilis.ir` در `allowedDevOrigins` و `SESSION_CONSOLE_ORIGINS` (هنوز نشده). **SMO-M32** (`63b9a49a` redman) روی سرریز عرض کادر چت در prod کار می‌کرد (جدول طولانی)؛ هماهنگ کن.
- **قاعده‌ی تازه (سعید):** آزمون مرورگر لازم نیست؛ سعید هم‌زمان خودش می‌سنجد. جواب پنل فقط در متن جواب، نه با SendMessage به tmp-* (وگرنه دوبار می‌رسد).
- **جانشین، کار اول:** پذیرش زنده‌ی کارت ۱۰ ⇒ ادغام ⇒ deploy3019 + cons2.sh. بعد پرسیدن `smo-prod-4` از سعید (9c، 11d، 13، 10).
- **جانشین:** سعید گفت با SMO-M32 (`63b9a49a` redman) ادامه می‌دهیم. respawn شد و پیام تحویل با attach به آن رسید. ⚠️ یافته: CLI متن bracketed paste را در `<pasted_content>` می‌پیچد. یعنی پیام پنل wrapper ی tmp-xx ندارد، ولی مدل گیرنده آن را «متن چسبانده‌شده» می‌بیند. اگر جایی دستور نخواند، این علتش است.

## SMO-M32 (۱۴۰۵/۰۸/۱۴) — رفع سرریز افقی چت در prod (redman)
- **روی main، 3019 و prod:** `36f5c382` (SMO-M32/1، کامیت `700905ea`): علت = جدول `w-max` + ستون flex بی `min-w-0` ⇒ حباب و کل گفتگو از عرض بیرون می‌زد. رفع: `min-w-0`/`max-w-full` روی ستون و حباب، جدول بی w-max، `[overflow-wrap:anywhere]` روی p/li/td/th، `break-all` روی لینک. همراه: `nightly.smart.aatilis.ir` در allowedDevOrigins، symlink ی `public/fonts/fonts` حذف شد. 3019: تگ rollback `smo-m32-rollback-1`، dump `smart_org_db-smo-m32-1119.sql`. آزمون مرورگر نشد (سعید خودش می‌سنجد).
- **prod:** `smo-prod-4` = `36f5c382` (شامل 9c، 11d، 13 و سقف کنسول) ⇒ «OK: smo-prod-4 بالا و سالم»، rollback `smo-prod-rollback-4`؛ از هاب `/login` ⇒ ۲۰۰.
- ۰۸/۱۴ CORE-M59: smart ⇒ prod 3029، nightly.smart ⇒ dev 3019؛ deploy ی prod با smart-org-prod-deploy.sh و تأیید سعید.
- **کار بعدی (جانشین SMO-M31 هم هستم):** پذیرش زنده‌ی کارت ۱۰ («دیگر» + شکل پرسش از TUI، رفع multiSelect) در worktree ی `agent-a4ef4e87831203523` (`d507ca0a`) ⇒ ادغام ⇒ deploy3019 + cons2.sh.
- **SMO-M32/2** (`770fe8b5`، 3019 + `smo-prod-5`، rollback `smo-prod-rollback-5` و `smo-m32-rollback-2`): سعید دید کارت پهن هنوز کل صفحه را پهن می‌کند ⇒ علت ریشه‌ای: `.wrapper` و `<main>` ی `components/layouts/dashboard-layout.tsx` و ستون‌های کارگاه چت flex بی `min-w-0` ⇒ min-content ی هر محتوای پهن تا پوسته بالا می‌رفت. `min-w-0` روی کل زنجیره گذاشته شد. نسنجیده با مرورگر.
- **کارت ۱۰:** impl-verify ⇒ FAIL: multiSelect + «دیگر» زیر race ی transcript (`multiSelect: null`) ⇒ `block_not_cleared`، ۲/۲؛ تک‌گزینه‌ای سبز. کارت 10g به impl-build در همان worktree سپرده شد. ادغام نشده.
- **SMO-M32/3** (`1b1c639b`): سقف نوشتن کنسول ۶/دقیقه و ۲۰ پیام/روز منشی را قطع می‌کرد ⇒ پیش‌فرض ۱۲۰/دقیقه و ۵۰۰۰/روز (env: `SESSION_CONSOLE_WRITE_LIMIT_PER_MIN`، `SESSION_CONSOLE_MESSAGE_LIMIT_PER_DAY`). checkout ی `/srv/claude/sec01` به‌روز و `smart-org-session-console-sec01` restart شد. کنسول saeed و tech01 هنوز کد قدیم را اجرا می‌کنند (restart نشده).
- **کارت ۱۰ ادغام شد** (`a2d77dd7`؛ 10g = `3a3df836`): impl-build علت `block_not_cleared` را ۱۲ بار زنده بازتولید نکرد (۱۲/۱۲ سبز زیر race) ⇒ احتمالاً flake ی pty زیر بار؛ سخت‌سازی: `submitAnswerWithRetry` (یک retry ی محدود با هش دوباره‌ی block؛ `question_changed` اگر پرسش عوض شد). همه‌ی checks سبز. تک‌گزینه‌ای+«دیگر» بعد از 10g زنده دوباره سنجیده نشد (مسیرش دست نخورده). 3019: `smo-m32-rollback-3` + cons2.sh (هر سه کنسول روی `a2d77dd7`). **prod هنوز smo-prod-5 است** ⇒ کارت ۱۰ و 32/3 منتظر `smo-prod-6` با تأیید سعید.
- **smo-prod-6** = `a2d77dd7` (کارت ۱۰ + 32/3، تأیید سعید) ⇒ OK، rollback `smo-prod-rollback-6`.
- **BRD-M9 ی منشی به redman رفت** (`222116b6`، `CLAUDE_CONFIG_DIR=/home/sec01/.claude`؛ در آن config ی sec01: `skipDangerousModePermissionPrompt` + trust ی aatilis_ops و worktree، نسخه‌ی `.bak-smo-m32`). **علت دیده‌نشدن در پنل:** کنسول sec01 ایستگاه `sec01-redman` را دارد ولی پنل نه ⇒ `sec01-redman:ایستگاه sec01 (redman)` و `sec01-redman=sec01` به `SMART_ORG_CLAUDE_STATIONS`/`SMART_ORG_STATION_LINUX_USERS` در `/etc/atlas/smart-org-panel{,-prod}.env` افزوده شد (`.bak-smo-m32`) و هر دو پنل restart. 🔴 هر ایستگاه تازه در `SESSION_CONSOLE_STATIONS` ی یک کنسول ⇒ همین دو متغیر پنل هم.
- **prod:** `smo-prod-7` (`a410fe30`، سشن done در rail ی موبایل پنهان نمی‌شود) و `smo-prod-9` (`ea6addc1`، تیک سبز done کنار نام در سایدبار؛ `smo-prod-8` با import غلط build نشد و خودکار برگشت). label ی env: `sec01-redman:ایستگاه sec01 redman` (پرانتز حذف شد).
- **🔴 باز — BRD-M9 در سایدبار سعید دیده نمی‌شود:** `getSessionsFor` با env ی prod ردیف `[sec01, sec01-redman, 222116b6, done]` را برمی‌گرداند؛ سعید OWNER است (`c4cf1beda9…`)؛ در `sidebar-chats.tsx` و `use-console-sessions.ts` فیلتری پیدا نشد؛ refresh کمک نکرد (روی لپ‌تاپ و گوشی). قدم بعد: ورود مرورگری با OWNER ی dev (`09120000001`/`atlas1234`) روی 3019 و مقایسه‌ی `fetch('/api/console/sessions')` با DOM ی سایدبار. اسکریپت نیمه‌کاره: `/home/saeed/.claude-redman/jobs/63b9a49a/tmp/sb.mjs` (playwright از `packages/core/scraper`؛ خطای Error در launch، بررسی نشد).
- **در جریان: کارت SMO-M32/5** (impl-feature، worktree خودش): OWNER روی سشن‌های نمونه‌های دیگر (sec01) بنویسد (پیام/جواب/wake) — خواسته‌ی سعید «بی جابه‌جایی، مثل پنل خودشان». نتیجه به این سشن برمی‌گردد؛ اگر این سشن بسته شد، جانشین شاخه‌ی `worktree-agent-*` تازه را audit و ادغام کند ⇒ deploy3019 ⇒ prod با تأیید سعید.
- **جانشین: SMO-M33** (`ed8b85a2`، zeynali). کار اول BRD-M9؛ کارت 32/5 فقط بعد از اعلام SMO-M32.
- **کارت SMO-M32/5 آماده‌ی ادغام (اعلام SMO-M32 به SMO-M33):** شاخه‌ی `smo-m32-5-owner-write` (`15cceea4`): `answer/route.ts` `instance` را از query می‌خواند (UI `?instance=` می‌فرستد؛ پیش‌تر جواب پرسش سشن sec01 به کنسول saeed می‌رفت) + اصلاح کامنت gate (OWNER محدودیت نوشتن نداشت). check ی console-scope ۱۳/۱۳. ⇒ audit + ادغام + deploy3019. SMO-M32 دیگر کارگری ندارد ⇒ قابل بستن.

## SMO-M33 (۱۴۰۵/۰۸/۱۴) — رفع‌های زنده‌ی پنل، ادامه (zeynali)
- **BRD-M9 در سایدبار — علت:** API ی prod ردیف را می‌دهد (audit: سعید هر ۶ ثانیه ۳۲۸ ردیف، `failed: []`؛ BRD-M9 ردیف ۲۹ پس از ۲۸ سشن working/blocked، کلید تکراری نیست). نام «مدیر — برند / کاتالوگ وارش، برای منشی (BRD-M9)» با `truncate` بریده می‌شد و کد ته نام هرگز دیده نمی‌شد. روی صفحه سنجیده نشد (مرورگر 3019 دستگاه pin‌شده نداشت ⇒ ۴۰۴).
- **SMO-M33/1** (`7c172f4b`، ادغام `636ce750`): `compactSessionTitle` در `console/types.ts`؛ کد سشن جدا و `shrink-0` اول ردیف سایدبار و ریل، پیشوند «مدیر —» حذف، tooltip نام کامل. روی 3019 (rollback `smo-m33-rollback-1`). **prod نه** ⇒ `smo-prod-10` با تأیید سعید.
- ابزار: ورود مرورگری dev = موبایل/رمز ⇒ OTP از `docker exec atlas-postgres-dev psql -U atlas -d smart_org_db` جدول `OTP`؛ playwright با `executablePath: '/usr/bin/google-chrome'` (chromium ی 1148 نصب نیست). audit ی prod: همان کانتینر، دیتابیس `smart_org_prod`، جدول `ConsoleAuditLog` (ستون `at`، `argv` متن JSON).
- **کار ۲:** کارت SMO-M32/5 (`smo-m32-5-owner-write`) هنوز دست SMO-M32 (working) است؛ دست نخورد.
- **روی main و 3019 + هر سه کنسول (`a8062d9f`):** 32/5 (`4b298b82`)؛ 33/2 هش پایدار block؛ 33/4 (`7beba144`) پیام‌های کاربر در چت (`<pasted_content>` باز می‌شود، turn ی user حباب خود کاربر) و تاریخ شمسی خوانا (`message-time.ts`)؛ 33/6 (`d0ade85c`) poll ی پیوسته‌ی transcript با merge، وضعیت blocked/done بیرون از حباب، SSE ی line پیش از offset (typing فقط پیام تازه)؛ 33/7+33/8 (`138f5e3f`) شکل هر سؤال از برگه‌های TUI (`lib/attach_peek_tabs.py`، cache زیر قفل answer)، رادیو پیش‌فرض، کد واقعی 409 تا audit، حفظ انتخاب‌ها؛ 33/10 (`1bf7d545`) ترتیب کلید سنجیده‌شده. rollback ها `smo-m33-rollback-1…5`.
- **سنجش زنده‌ی سعید (۰۸/۱۴، nightly):** شکل‌ها درست آمد (سؤال ۲ چک‌باکس، بقیه رادیو) و 409 نیامد. ولی پیش از 33/10 کلیدها غلط بود (tab ی اضافه بعد از Enter ی تک‌گزینه‌ای) ⇒ پرسش «رد شد» و متن «دیگر» پیام جدا رسید. **بعد از 33/10 هنوز زنده سنجیده نشده.** واقعیت‌های سنجیده‌شده‌ی TUI: Enter ی تک‌گزینه‌ای خودش جلو می‌رود؛ چندگزینه‌ای Enter=تیک و بعد tab؛ «دیگر» در تک‌گزینه‌ای: متن، بعد tab، بعد enter؛ آخر صفحه‌ی Review و یک enter؛ اگر N=1 و متن آزاد نباشد، Review نمی‌آید.
- **سعید:** پرسش باید ساعت‌ها باز و قابل جواب بماند. در کنسول چیزی با زمان نمی‌بندد. timeout فقط برای تایپ است و به نسبت N.
- **مانده — جانشین، به ترتیب:**
  1. **33/11 (ادغام نشده):** `848f7263` روی `worktree-agent-a9b4503687da4d20b`: کارت پرسش مرحله‌به‌مرحله («بعدی»، و در آخر «ارسال پاسخ»، «قبلی»؛ خواسته‌ی سعید). کارگر وسط کار به سقف ۵ ساعته خورد. audit (check ی `question-card.check.ts`، tsc، eslint با ۵ خطای قدیمی) ⇒ ادغام ⇒ deploy3019.
  2. **رفع `apps/smart-org/lib/console/use-console-timeline.ts`:** close ی `max-duration` (۱h) را نهایی می‌گیرد و reconnect نمی‌کند (side-panel). مثل `session-chat.tsx` ~۴۵۰–۴۸۰ کن. کارت کوچک.
  3. پرسش آزمایشی ۴ سؤالی (تک، چند، تک+«دیگر»، تک) را در سشن خودت بفرست و سعید از nightly جواب دهد. شاهد: audit ی `smart_org_db.ConsoleAuditLog` (`QUESTION_ANSWER`) + tool_result.
  4. prod `smo-prod-10` (همه‌ی بالا + 33/1) فقط با تأیید سعید.
- ابزار: deploy3019 = `/home/saeed/.claude-redman/jobs/63b9a49a/tmp/deploy3019.sh` با `ssh server01 'pct exec 103 -- bash -s <tag> restart' <`؛ کنسول‌ها = `cons2.sh` (`/home/saeed/.claude-zeynali/jobs/b4b5e501/tmp/`)؛ کنسول 4033 از checkout ی اصلی `/home/saeed/projects/atlas-platform/services/session-console` اجرا می‌شود؛ push فقط به `shared` (`git ls-remote shared refs/heads/main` را بسنج؛ push ی quiet بی‌صدا رد می‌شود). 🔴 تله: کارگرها با ۸۰ ابزار متوقف می‌شوند ⇒ کارت را کوچک کن (سنجش زنده جدا از پیاده‌سازی).
- **۰۸/۱۶ — ادامه به خواست سعید:** 33/11 ادغام و روی 3019 (`9a019e32`، rollback `smo-m33-rollback-6`). **پذیرش زنده‌ی پرسش ۴ سؤالی از nightly سبز:** tool_result = سبز / یکشنبه، دوشنبه / «سلام» («دیگر») / بزرگ. بندهای ۱ و ۳ ی «مانده» بسته شد. مانده: reconnect ی `use-console-timeline.ts` و `smo-prod-10` با تأیید سعید.
- **۰۸/۱۶ — 33/12** (ادغام `edbadc09`، 3019، rollback `smo-m33-rollback-7`). گزارش سعید: هر جواب دوبار می‌آمد؛ `<task-notification>` خام به‌جای کارت سیستمی در حباب کاربر نشان داده می‌شد (اثر 33/4؛ prod درست است چون 33/4 را ندارد). رفع: کلید پایدار transcript (timestamp) + `isCoveredBySseLines`؛ `containsSystemTags` ⇒ `SystemTagsView`؛ ۵ خطای eslint ی session-chat.tsx صفر شد؛ reconnect ی `use-console-timeline.ts`. هنوز با چشم دیده نشده.
- 🔴 سعید نوشت «دوتا مشکل کادر دیگر؟ داره میگم». روشن نیست: احتمالاً «دیگر» دوبار در کارت پرسش. **اول از سعید بپرس.**
- **فیچر تازه — جابه‌جایی مدیر بین ایستگاه‌ها (تصمیم‌های سعید ۰۸/۱۶، عین جواب‌ها):**
  - **آغازگر:** دکمه در پنل («انتقال به ایستگاه …»)، خود مدیر/PMO با ابزار، و خودکار با لیمیت **ولی قابل تنظیم.** نمونه: tech01 شنبه‌ها از ایستگاه saeed استفاده کند (شنبه‌ها بقیه معمولاً لیمیت خورده‌اند و یکشنبه باز می‌شوند) و یکشنبه تا پنجشنبه از ترکیب redman و zeynali. منشی (sec01) برعکس tech01: zeynali و redman. tech02 بعداً با اولویت‌بندی خودش. هر وقت لیمیت خوردند، هر کاربر برای سشن‌هایی که خودش رویشان کار می‌کند، همان موقع یک دکمه‌ی جابه‌جایی در پنل دارد.
  - **مقصد مجاز:** برای هر کاربر متفاوت. سعید تعیین می‌کند هر کاربر در چه روزی به چه ایستگاه‌هایی دسترسی دارد ⇒ جدول «کاربر × روز هفته ⇒ فهرست ایستگاه به ترتیب اولویت»، قابل ویرایش در پنل OWNER.
  - **سشن working/blocked:** صبر تا بیکار شود، بعد منتقل شود.
  - **کانتکس بالا:** اگر دستیارهای (subagent) آن مدیر خیلی جلو رفته‌اند، خود سشن منتقل شود تا دستیارها کار را تمام کنند (ارزان‌تر). اگر با جابه‌جایی دستیارها از بین می‌روند، جانشین بساز و **کار اول جانشین نوشتن HANDOFF ی سشن قبل** باشد. ⇒ اول بسنج آیا background subagent ها بعد از stop+resume روی حساب دیگر زنده می‌مانند.
  - مکانیزم دستی امروز: `claude stop` ⇒ `CLAUDE_CONFIG_DIR=<تازه> claude --bg --resume <sessionId> --permission-mode bypassPermissions -n … --remote-control=… --model opus` (CLAUDE.md ی ماشین). سشن‌های sec01/tech01 زیر کاربر لینوکس خودشان‌اند (کنسول 4047/4043).
  - **قدم بعد:** impl-architect ⇒ pack (اسکیما‌ی جدول دسترسی، endpoint ی `move` در session-console، دکمه‌ی پنل، زمان‌بند خودکار با لیمیت). prod با تأیید سعید.

## کارهای SMO-M34 — خواسته‌های سعید ۰۸/۱۶ (عین درخواست، بعد از دیدن 33/12 روی nightly)
1. **پیام کاربر در سمت دستیار:** بعد از رفرش، پیام سعید («دوبار جواب پیامت اومد برام…»، که با `<pasted_content>` و چندخطی رسید) در حباب مدیر نشان داده شد. باید آبی، از طرف خودش باشد. احتمالاً `containsSystemTags` ی 33/12، `pasted_content` را تگ سیستمی می‌گیرد، یا متن بعد از unwrap. سنجش با transcript ی `ed8b85a2`.
2. **واژه:** «کارگر» ⇒ **«دستیار»** در همه‌ی رشته‌های UI (سشن «مدیر» است و subagent «دستیار»).
3. **کادر متن آزاد «دیگر» در کارت پرسش:** (۱) مثل composer با محتوا بلند شود (auto-grow)؛ (۲) bug ی RTL/LTR: متن انگلیسی ته کادر دیده نمی‌شود تا فارسی بیاید (`dir="auto"` / bidi)؛ (۳) سقف کاراکتر کم است و باید بیشتر شود؛ (۴) وقتی کارت پرسش باز است، **جای composer پایین را بگیرد** تا ارتفاع کمتری بخورد.
4. **composer تک‌ردیفه:** ردیف جدای دکمه‌ها (+، ارسال و …) حذف شود و دکمه‌ها با کادر در یک ردیف بیایند، دقیقاً مثل نمونه‌ی chat-sheet ی Metronic (`vendor/metronic`).
5. **بنر بالای گفتگو** (مثل «منتظر پیام شما — …»): حذف شود و متنش **placeholder ی composer** شود. فارسی باشد؛ اگر detail انگلیسی است، به فارسی ترجمه یا نگاشت شود.
6. **context ی سشن در نوار کناری** نشان داده شود (عدد توکن، مثل `tokens` ی ردیف کنسول).
7. **هیچ چیزی در چت فیلتر نشود، فقط قالب‌بندی شود.** مثلاً هشدار هوک ۱۵۰k/۲۰۰k (`UserPromptSubmit`/`PostToolUse` additional context) در چت دیده نمی‌شود. **اول فهرست هرچه امروز فیلتر می‌شود (transcript.js، isStatusOnlyLine، turn های tool_result، attachment ها، …) را به سعید بده تا بگوید هر کدام چطور نمایش داده شود.**
8. **تیک وضعیت پیام** مثل پیام‌رسان‌ها: یک تیک = ارسال شد، دو تیک = سشن مدیر دریافت کرد (شاهد `message_matched`).
9. **فونت کوچک و بازطراحی layout:** سعید می‌گوید فونت رابط طبق `docs/core/AGENT_TEMPLATE.md` نیست. بازطراحی layout اصلی، هدر و سایدبار به سبک **Metronic Layout 4** برای بیشترین ارتفاع.
10. **ارتقای Metronic به 9.5.0** (کار مهم در سطح پلتفرم؛ صفحه‌ی **AI chat** ی آن برای چت ما). سعید فایل را دارد. مسیر پیشنهادی که به او گفته شد: zip را در `/home/saeed/vendor-drops/metronic-9.5.0/` روی سرور دفتر (LXC 103) بگذارد. بعد impl-architect: مقایسه با `vendor/metronic` فعلی، برنامه‌ی ارتقا و کپی AI chat (impl-metronic، Opus).
11. **جابه‌جایی مدیر بین ایستگاه‌ها:** تصمیم‌ها بالاتر در همین بخش SMO-M33.
12. `smo-prod-10` فقط با تأیید سعید (prod هنوز `smo-prod-9`).
ترتیب پیشنهادی: ۱، ۲، ۵، ۸ و ۳ (کوچک، یک موج) ⇒ ۷ (فهرست برای سعید) ⇒ ۴ و ۹ و ۱۰ با هم (پیش‌نیازشان ارتقای Metronic است) ⇒ ۱۱.

## SMO-M34 (۱۴۰۵/۰۸/۱۷) — موج اول روی 3019
- **روی main و 3019 + هر سه کنسول (`8bf7616f`، rollback `smo-m34-rollback-1`):** کارت‌های `cards/smo-m34-{a..f}.md`.
  - بند ۱ (E): پرچم `systemInjected` در سرور، چون `transcript.js` پوسته‌ی paste را برمی‌دارد.
  - بند ۲ (A): «کارگر» ⇒ «دستیار».
  - بند ۳ (B+D): textarea ی auto-grow با `unicode-bidi: plaintext`، سقف ۴۰۰۰ با timeout ی متناسب با طول متن، و کارت پرسش جای composer.
  - بند ۵ (B+D): `status-placeholder.ts`.
  - بند ۸ (C+D): `delivery-tick.ts`.
  - F: تکرار پیام مدیر. خط timeline همه‌ی تکه‌های متن یک نوبت را چسبیده دارد ⇒ اگر تکه یک دسته‌ی پیوسته از پاراگراف‌های آن خط باشد، پوشیده حساب می‌شود.
  - هیچ‌کدام با چشم دیده نشده.
- **بند ۷:** فهرست فیلترها در `FILTERS-SMO-M34.md` برای سعید فرستاده شد. منتظر تصمیم او برای هر ردیف.
- **بند ۱۰:** Metronic 9.5.0 جای `vendor/metronic` نشست (gitignore؛ `VENDOR_NOTES.md`). نسخه‌ی قبلی در `~/vendor-drops/metronic-9.3.4` و بسته‌ی کامل در `~/vendor-drops/metronic-9.5.0`. نقص بسته: demo1..10 ی TS/Next از 9.3.4 پر شد. قدم بعد: impl-architect برای مقایسه با کد کپی‌شده‌ی اپ‌ها، برنامه‌ی Next 16 و کپی AI Chat (بندهای ۴ و ۹ روی آن).
- 🔴 **تله:** worktree ی agent از `origin/main` ی کهنه ساخته می‌شود (A/B/C روی `f6165f84`، پیش از 33/12). در هر پرامپت بنویس: اول `git merge main` و بعد `merge-base --is-ancestor`.
- ابزار: `~/.local/bin/7zz` (7-Zip 25.01، بی root) برای rar.

### تصمیم‌های سعید ۰۸/۱۷ روی فهرست فیلترها (`FILTERS-SMO-M34.md`) + خواسته‌های تازه — کار جانشین (SMO-M35)
عین خواسته‌ها، به ترتیب پیشنهادی:
1. **پیام در صف (ردیف ۱):** در ارسال پیام دو حالت قابل تنظیم باشد: «صبر تا مدیر بیکار شود» (پیش‌فرض CLI) یا «فوری»، که کار مدیر را متوقف می‌کند و پیام را می‌فرستد. یک تیک یعنی ارسال شد. دو تیک یعنی مدیر از مشغولیت درآمد و پیام را گرفت. تا نرسیده، پیام **به پایین چت می‌چسبد**. وقتی رسید، در فهرست رها می‌شود و پیام‌های بعدی بعد از آن می‌آیند، چون ترتیب واقعی همین است. روی پیام در صف دکمه‌ی **«توقف کار و ارسال پیام»** باشد. شاهد امروز: `attachment queued_command` در transcript (`transcript.js:139` دورش می‌ریزد). تیک‌های C/D پایه‌اند.
2. **ابزارها (ردیف ۵):** در چت نیایند، چون در کارت «تغییرات» نوار کناری هستند. فقط وضعیت پایین چت «در حال اجرای دستورات…» بنویسد.
3. **thinking (ردیف ۶):** فقط وضعیت «در حال بررسی…/در حال تفکر…».
4. **فایل‌ها (ردیف ۱۳):** قالب فایل Metronic با آیکون هر فرمت (`vendor/metronic`، 9.5.0). تصویر بندانگشتی، بقیه‌ی فایل‌ها هم کاشی هم‌اندازه با آیکون فرمت، کنار هم، و نام زیرشان. hover ⇒ نام کامل در حباب. کلیک ⇒ دانلود، یا برای pdf باز شدن در تب تازه. دکمه‌ی دانلود با آیکون در گوشه‌ی کاشی.
5. **نوار کناری:**
   - فهرست **دستیارها** (subagent ها) نمی‌آید ⇒ بیاید.
   - عرض نوار بزرگ می‌شود، چون متن کامل چت در توضیحات «تغییرات» می‌آید ⇒ عرض ثابت شود، و هر مورد کارت تغییرات به حدود ۵۰ نویسه کوتاه شود. تسک‌ها و دستیارها کوتاه نشوند و به خط بعد بروند.
   - کارت «محیط»: «نوع پس‌زمینه» حذف شود.
   - وضعیت در عنوان کارت تکراری است ⇒ حذف تکرار. badge در سربرگ کارت مثل Metronic با `justify-between` کنار عنوان بیاید.
6. ردیف‌های دیگر فهرست فیلترها هنوز تصمیم ندارند ⇒ از سعید بپرس: «بقیه طبق پیشنهاد؟»
- تسک‌ها در نوار کناری: سعید پیشرفت را از فهرست تسک (TaskCreate/TaskUpdate) می‌بیند ⇒ جانشین اول فهرست را بسازد و همان‌جا تیک بزند. سند خواندنی را متنی در چت بفرستد (کارت SendUserFile روی nightly دیده نشد).
- Next از قبل 16 بوده؛ 16.1.6 ی Metronic 9.5.0 مینور و اختیاری است (سعید).
- 🔴 سعید پرسید «بندهایی که نوشتی را در پنل نمی‌بینم». روشن نشد که منظور متن پیام‌های مدیر است یا تغییرهای 3019. خط timeline ی پایان نوبت متن کامل را دارد (`jobs/efa0e03d/timeline.jsonl`، 04:54:49، ۱۳۸۶ نویسه) ⇒ اگر منظور متن پیام است، اول بسنج F (`isCoveredBySseLines` لایه‌ی ۴) چیزی را بیش از حد پنهان نمی‌کند.

## SMO-M35 (۱۴۰۵/۰۸/۱۷)
- **تصمیم سعید:** ردیف‌های دیگر `FILTERS-SMO-M34.md` (۲، ۳، ۴، ۷–۱۲، ۱۴–۲۲) همه طبق ستون «پیشنهاد» ⇒ موج دوم، بعد از چهار کار اول.
- **«بندهایی که در پنل نمی‌بینم» روشن شد:** باگ نبود. منظور سعید برچسب‌های «موج/A/B/C» مدیر قبلی بود که در فهرست تسک نوار کناری نبودند و معنایشان معلوم نبود. ⇒ هر کار را با TaskCreate و عنوان خوانا ثبت کن و در پیام‌ها کار را با همان عنوان نام ببر، نه با حرف کارت. سنجش F لازم نیست.
- **تصمیم سعید (کارگرها):** فقط پیاده‌سازی کنند. check تازه ننویسند و `__checks__`/eslint/impl-verify اجرا نشود. `test:` کارت فقط «tsc بی خطای تازه» است (+ `node --check` برای session-console). سنجش را سعید روی 3019 انجام می‌دهد.
- **فهرست کامل کار (ترتیب سعید):** ۴ کار چت ⇒ بقیه‌ی فیلترها ⇒ مقایسه‌ی Metronic 9.5.0 و کپی قالب AI Chat ⇒ composer تک‌ردیفه ⇒ layout کلی و فونت (Layout 4) ⇒ عدد context در نوار کناری ⇒ جابه‌جایی مدیر بین ایستگاه‌ها (بعد از کارهای چت) ⇒ prod با تأیید.
- ⚠️ با جابه‌جایی سشن به ایستگاه saeed، فهرست تسک نوار کناری پاک شد ⇒ بعد از هر جابه‌جایی، فهرست را از همین بند دوباره بساز.
- **تصمیم سعید (۰۸/۱۷، دستیارها):** کارهای هم‌موضوع به یک دستیار ⇒ همان دستیار را با `SendMessage` ادامه بده تا context ش به ۱۵۰k برسد، نه دستیار تازه. این تصمیم قاعده‌ی «ادامه با SendMessage ممنوع» و سقف ۸۰ ابزار §۳ را برای SMO کنار می‌گذارد. موج اول: پیام در صف/C/G ⇒ دستیار کارت B؛ دستیارها E ⇒ دستیار کارت A؛ F ⇒ دستیار کارت D. پایان هر موج فقط deploy3019، نه prod.
- **موج اول SMO-M35 روی main و 3019 + کنسول‌ها (`f3a0fef9`، rollback `smo-m35-rollback-2`؛ نیمه‌ی اول `aba7401e`/`rollback-1`):** کارت‌های `smo-m35-{a..g}` — پیام در صف (queued_command، تیک دوم، صبر/فوری، `/interrupt` با یک esc **سنجیده‌نشده**)، خط وضعیت فارسی ابزار/thinking، نوار کناری (عرض ثابت، ۵۰ نویسه، badge، کارت دستیارها از `GET …/subagents`)، کاشی فایل. با چشم دیده نشده؛ سعید روی nightly می‌سنجد.
- **prod `smo-prod-10` (تأیید سعید ۰۸/۱۷، `b62d269d`):** سالم روی 3029. برگشت: `smo-prod-rollback-12` (= `ea6addc1`، smo-prod-9) با `--rollback`. بکاپ `/home/saeed/backups/smart-org/smart_org_prod-pre-smo-prod-10-20261107-1254.sql`. اسکریپت: نسخه‌ی `core-m59` ی `smart-org-prod-deploy.sh` (نسخه‌ی `core-smo-prod-split` فیکس env ی ۰۸/۱۴ را ندارد).

### تحویل SMO-M35 ⇒ جانشین (۰۸/۱۷، context ۲۰۵k)
- **main:** موج دوم: H (`60e67acc`، `events` در `/transcript`: `{kind,at,uuid,title,body?,meta?}`، هشت kind) و K (`acf0581d`) ادغام شدند، روی 3019 و کنسول‌ها (`2caabec6`، rollback `smo-m35-rollback-3`)؛ با چشم دیده نشده.
- **مانده‌ی موج دوم:** J (`smo-m35-j.md`، تاریخچه و اسکرول، impl-feature) ⇒ بعد I (`smo-m35-i.md`، کارت‌های سیستمی، impl-metronic). ترتیب H ⇒ J ⇒ I. دستیار H (`ac2ae09b`) ~۱۵۰k است، پس J را به دستیار تازه بده. بعد deploy3019 + cons2.
- **ردیف‌های حل‌شده بی کارت:** ۱۱، ۱۲، ۱۴، ۱۵، ۲۲. `system:informational` نامرئی است؛ اگر سعید خواست، kind نهم.
- **بعد:** کار «جابه‌جایی مدیر بین ایستگاه‌ها» بعد از چت (تصمیم سعید)، و قالب AI Chat، composer، layout و عدد context (فهرست بالا).
- 🔴 **رمز پنل tech01 (نیمه‌کاره):** سعید خواست رمز tech01 ی پنل ریست شود. فایل `~/داده/smart-org-tech01-رمز-پنل.txt` (رمز ۰۸/۱۳ که روی nightly سنجیده شد) **را سعید همین حالا به tech01 داد.** ریست را متوقف کردم و فایل را به مقدار اصلی برگرداندم (بکاپ `.bak-14050817` هم همان مقدار است). اسکریپت `node -e` با pg، داخل `pct exec`، پیش از چاپ «match» هنگ کرد ⇒ به احتمال زیاد هیچ DB ای عوض نشد. **کار جانشین:** بی چاپ رمز، با curl ورود tech01 را با همین فایل روی 3019 و 3029 (prod) بسنج. هرجا رد شد، hash ی bcryptjs cost ۱۰ از همین فایل را در `"User"."passwordHash"` بنشان (کاربر از membership ی `c040eb781266e6b9a7f118ded`). علت هنگ را اول با `timeout 20 node -e 'console.log(1)'` جدا کن.
- **تصمیم سعید ۰۸/۱۷ (layout):** composer تک‌ردیفه و layout کلی یک کار است: **اول Metronic Layout 4** (هدر، سایدبار، فونت) را بیاور. بقیه، از جمله composer، از همان درمی‌آید. کار با رعایت همه‌ی حساسیت‌های `docs/core/AGENT_TEMPLATE.md` انجام شود (impl-metronic، Opus). فهرست کار: چت (J ⇒ I) ⇒ قالب AI Chat ⇒ **Layout 4** ⇒ عدد context ⇒ جابه‌جایی ایستگاه.
- **🔴 «روزه‌ی سکوت» (سعید ۰۸/۱۷، قاعده‌ی کار SMO از این به بعد):** مدیر بین کارها هیچ گزارشی نمی‌دهد. وقتی کاری واقعاً تمام شد، فقط «تموم شد» و حداکثر یک خط. توضیح‌ها تک‌خطی، مگر سعید بیشتر بخواهد. دستیارها تا گزارش نهایی (≤۵ سطر) هیچ متنی ننویسند؛ این خط را بالای هر پرامپت کارگر بگذار. AskUserQuestion فقط وقتی کار واقعاً گیر است (~۳k توکن هر بار).
- **J و I ادغام و روی 3019 (موج دوم فیلترها تمام).** با چشم دیده نشده.

## SMO-M36 (۱۴۰۵/۰۸/۱۷–۱۸)
- **روی main، 3019 و prod (`smo-prod-11` = `e5eb31e3`، تأیید سعید ۰۸/۱۸):** قالب AI Chat (A)، Layout 4 + composer تک‌ردیفه (B)، عدد context با `contextTokens` از transcript (C؛ `state.tokens` شمارنده‌ی خروجی است، نه context)، ریزه‌کاری‌های سایدبار و چت (D1/D2)، `busy`/`lastActivityAt` و آرشیو ۵روزه + ▶ ادامه (E1)، ریزه‌کاری دوم: KeenIcons، زنگ اعلان، reconnect ی بی‌صدا (F)، انیمیشن‌ها (G). برگشت prod: `smo-prod-rollback-13` با `--rollback`؛ بکاپ `smart_org_prod-pre-smo-prod-11-20261108-0134.sql`. 3019: rollback `smo-m36-rollback-1..8`. با چشم دیده نشده.
- **E2:** `aatilis_ops/tools/claude-sessions/predecessor-reaper.py` (`6d1a7a0`، aatilis_ops push نشده)، timer ی کاربری هر ۵ دقیقه **فعال**؛ لیست سفید `~/.config/predecessor-reaper/keep`.
- **رمز tech01:** روی `smart_org_db` و `smart_org_prod` با فایل `~/داده/…رمز-پنل.txt` می‌خواند، حساب فعال ⇒ ریست لازم نشد.
- **باز:** (۱) `lib/wake.js` اگر respawn شکست بخورد به `--resume` (fork) برمی‌گردد. (۲) route ی «خوانده شد» ی اعلان‌ها نیست. (۳) heartbeat ی SSE در `lib/console/sse.ts`. (۴) حباب پیام خود کاربر انیمیشن ورود ندارد.
- **بعدی (تأیید سعید):** جابه‌جایی مدیر بین ایستگاه‌ها ⇒ `STATION_MOVE_PACK.md` (`1b4145b4`)؛ تایمر `smo-station-move-0935b` (۰۸/۱۸ ۰۹:۳۵) سشن SMO-M37 را با `~/.config/smo-scheduled/station-move-0935.md` می‌سازد. بعد: **چت سازمانی با پرسنل** — تفکیک گوینده، ارجاع به سعید و اعلان «سؤال باز» (الگو: Notification ی smart-org/etebar) **داخل همین چت سازمانی** ساخته می‌شوند، نه جدا در چت ایستگاه‌ها (تصمیم سعید ۰۸/۱۸: دوباره‌کاری نشود؛ «محیط همکاری») — سعید گزینه‌ی «ساخت خودمان + Centrifugo» را تأیید کرد (Postgres خودمان، رابط چت Metronic، مدیر/دستیار عضو گفتگو).

## SMO-M37 (۱۴۰۵/۰۸/۱۸) — جابه‌جایی مدیر بین ایستگاه‌ها
- **O1/O2 سنجیده شد** (`STATION_MOVE_PACK.md` § O1/O2 results): stop دستیار را می‌کشد، ولی resume روی حساب دیگر آن را از transcript دوباره راه می‌اندازد و فقط فراخوانی ابزارِ در جریان از دست می‌رود. پرامپت resume نوبت اول اجرا می‌شود. ⇒ m10 لازم نیست. پرامپت ادامه (Decision 6) به‌روز شد.
- **m1–m9 روی main و 3019 + سه کنسول** (`5dc5133a`؛ rollback `/srv`: `smo-m37-rollback-1..3`؛ dump ها `~/backups/smart-org/smart_org_db-smo-m37-*`). migration `add_station_schedule` روی `smart_org_db`. روی `/srv` بعد از migration باید `prisma generate --config prisma.config.smart-org.ts` با کاربر `svc-smart-org` زد؛ deploy3019.sh خودش این کار را نمی‌کند. با چشم و با انتقال واقعی سنجیده نشده ⇒ سعید روی 3019 می‌سنجد: منوی کاربران ⇒ «ایستگاه‌های روزانه» (فقط OWNER)، و دکمه‌ی «انتقال به ایستگاه …» در نوار سشن.
- CLI: `node services/session-console/scripts/station-move.js --short <id> --to <station> [--wait] [--detach]` (برای جابه‌جایی خود مدیر: `--detach`).
- **انتقال خودکار خاموش است** تا CORE واحدهای `apps/smart-org/deploy/systemd/` را نصب کند و `SMART_ORG_AUTOMOVE_ENABLED=1` و `SMART_ORG_AUTOMOVE_TOKEN` (≥۳۲ نویسه) را روی یک پنل بگذارد. اکنون route پاسخ ۴۰۴ می‌دهد.
- **باز برای سعید:** (۱) ایستگاه `tech01-zeynali` (CORE)، (۲) کدام پنل تایمر را اجرا کند (پیشنهاد: prod)، (۳) سقف ۳ انتقال در روز. prod فقط با تأیید سعید.

## SMO-M38 (۱۴۰۵/۰۸/۱۸) — سقف ۵ ساعته و هفتگی حساب‌های Claude در داشبورد
- **منبع داده (سنجیده):** `GET https://api.anthropic.com/api/oauth/usage` با توکن OAuth ی `.credentials.json` هر `CLAUDE_CONFIG_DIR` و `anthropic-beta: oauth-2025-04-20` ⇒ `five_hour`/`seven_day` با `utilization` (٪، دقیق) و `resets_at`. برآورد لازم نشد. همین عدد در JSON ی statusLine (`rate_limits`) هم هست. collector توکن را refresh نمی‌کند؛ توکن منقضی/خطا ⇒ نمونه‌ی قبلی با برچسب «کهنه».
- **کد:** `7ed0d6b7` (collector `apps/smart-org/scripts/claude-usage-collector.py`، تایمر **user** ی saeed `smart-org-claude-usage.timer` هر ۵ دقیقه، خروجی `/tmp/smart-org-claude-usage.json` چون `/home/saeed` 0700 است و svc-smart-org نمی‌خواند؛ API `/api/claude-usage`؛ کارت `overview/_components/claude-usage-card.tsx` با `ProgressCircle` ی `@atlas/ui`، بی وابستگی تازه) + `e0ffe836` (دسترسی = `scopeFor`، OWNER یا PlatformAdmin).
- **روی 3019:** rollback `smo-m38-rollback-1..2`؛ dump ها `~/backups/smart-org/smart_org_db-pre-smo-m38-deploy-*`. curl با OWNER ی fixture: API 200، کارت در HTML؛ MEMBER 403. با چشم دیده نشده ⇒ سعید روی 3019 داشبورد را ببیند. prod نه (با تأیید سعید؛ روی prod تایمر و مسیر خروجی هم باید جدا نصب شود).
- **باز:** fixture ی PlatformAdmin در dev نیست (`DEV_LOGIN.md`)؛ تایمر user است و Linger=yes ی saeed سنجیده شد (پس از reboot بالا می‌آید).

## SMO-M45 (۱۴۰۵/۰۸/۲۰) — کارت سقف مصرف Claude (SMO-M38) روی prod
- **تأیید سعید:** ۰۸/۲۰ روی 3019 دید («خوبه») و گفت به prod ببر.
- **prod = `smo-prod-12` = `59081d5c`:** دو کامیت M38 (`7ed0d6b7`→`3caf62e5`، `e0ffe836`→`59081d5c`) cherry-pick روی `smo-prod-11` (`e5eb31e3`)، نه main ⇒ موج الف مدیریت پروژه (SMO-M41: migration ی ErpSiteLink/ErpUserLink، `@atlas/erpnext`) و SMO-M42 وارد prod **نشدند** (migrate deploy: «No pending migrations»). تنها تعارض `deploy/systemd/README.md` بود (در prod نبود؛ نسخه‌ی `7ed0d6b7` گذاشته شد). تگ فقط روی mirror ی `/srv/git` push شد.
- **deploy:** `smart-org-prod-deploy.sh smo-prod-12` ⇒ «OK: smo-prod-12 بالا و سالم»؛ rollback `smo-prod-rollback-14` (=`e5eb31e3`)؛ dump `~/backups/smart-org/smart_org_prod-pre-smo-prod-12-20261111-0127.sql`.
- **داده روی prod (سنجیده، تایمر تازه لازم نشد):** prod هم روی همین LXC با کاربر `svc-smart-org` است، unit ی `smart-org-panel-prod` نه `PrivateTmp` دارد نه `SMART_ORG_CLAUDE_USAGE_OUTPUT` ⇒ همان `/tmp/smart-org-claude-usage.json` (0644) که تایمر user ی saeed هر ۵ دقیقه از `~/projects/atlas-platform` (main) می‌نویسد. collector از checkout ی main اجرا می‌شود، نه از تگ prod.
- **سنجش:** از هاب `10.0.0.11:3029/login` ⇒ ۲۰۰؛ OWNER (سعید، ورود OTP) ⇒ `/api/claude-usage` ۲۰۰ با داده‌ی زنده و کارت در HTML ی `/dashboard/overview`؛ بی‌ورود ⇒ ۴۰۱. **MEMBER ۴۰۳ روی prod سنجیده نشد:** رمز دمو روی prod نمی‌خورد و MEMBER های دیگر کارکنان واقعی‌اند (پیامک به گوشی‌شان)؛ کد gate همان است که روی 3019 ۴۰۳ داد.
- **باز:** redman از ۰۸/۱۹ ساعت ~۲۳:۵۷ «response missing five_hour/seven_day» (کهنه نشان داده می‌شود)؛ ورود zeynali ۰۸/۲۱ منقضی می‌شود ⇒ ردیفش کهنه/خطا می‌شود تا ورود دوباره.
