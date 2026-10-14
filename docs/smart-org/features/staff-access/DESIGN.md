---
عنوان: طرح دسترسی فقط‌خواندن کارمند (۰۴ و ۰۲) — قلم ۲ بریف SMO-M10
نوع: طرح
وضعیت: ⛔ طرح؛ باز کردن دسترسی فقط بعد از تأیید سعید (شرط بریف)
نویسنده: impl-architect (نوبت SMO-M10/M11)
تاریخ: 1405-07-23
مبنا: بریف `aatilis_ops/سازمان/PMO-دفتر-مدیریت-پروژه/بریف‌ها/SMO-M10-پنل-دستیار.md` قلم ۲ + تصمیم سعید ۱۴۰۵/۰۷/۲۳ («فقط خواندن … کاربر لینوکس جدا که به `~/.ssh` سعید دسترسی ندارد»)
---

# دسترسی فقط‌خواندن کارمند

> تصمیم سعید (نقل): «**فقط خواندن**: Read/Glob/Grep/WebSearch/WebFetch، بی Bash/Edit، cwd جدا، **کاربر لینوکس جدا** که به `~/.ssh` سعید دسترسی ندارد».
> شرط بریف: «مرز واقعی «کاربر لینوکس جدا»ست، نه فهرست ابزار. طرح دسترسی را پیش از باز کردن برای ۰۴ و ۰۲ به سعید نشان بده.»

## ۱. خلاصه‌ی تصمیم

| # | تصمیم | چرا |
|---|---|---|
| ۱ | **یک کاربر لینوکس به‌ازای هر نفر**، نه یک کاربر مشترک `staff`. `tech04` **هست**؛ `tech02` ساخته شود | AGENT_ORG §۷ همین را قاعده کرده؛ سهمیه و مسئولیت تفکیک‌پذیر می‌شود، و لغو دسترسی = قفل یک حساب. کاربر مشترک یعنی transcript و cwd و سهمیه‌ی دو نفر در هم |
| ۲ | **مرز، `--restricted` است نه `allowedTools`** | سنجیده در `claude --help`: `--restricted` ابزارهای اجرای فرمان و `WebFetch` را **حذف** می‌کند، فایل‌ها را به دایرکتوری‌های کاری محدود می‌کند، فایل‌های تنظیمات کاربر/پروژه/local را **نادیده می‌گیرد** و `bypassPermissions` را **رد** می‌کند. یک فهرست مجاز دستی هیچ‌کدام از این چهار را نمی‌دهد |
| ۳ | **سیاست، per-instance و env-محور** (`CLAUDE_RUNNER_PROFILE=owner\|readonly`)، نه ویرایش `config.js` ی مشترک | `config.js` پیش‌فرض مالک است و دست‌نخورده می‌ماند (قاعده‌ی PACK)؛ یک کد، دو پروفایل، بی شاخه‌ی دوم |
| ۴ | **cwd = یک کلون تازه، نه چک‌اوت سعید**: `/srv/claude/<user>/atlas-platform` از `/srv/git/atlas-platform.git` (موجود، گروه `devshare`) | کلون تازه هیچ `.env*`، `.runtime/*.pid|log`، یا توکنی ندارد (همه gitignore‌اند) ⇒ «فقط‌خواندنِ کد» بی «خواندنِ رمزها». چک‌اوت سعید در `/home/saeed` (مود `0700`) است و اصلاً دیده نمی‌شود |
| ۵ | **WebFetch در v1 خاموش** (سؤال ۳) و اگر روشن شد، فقط با **سیاست خروجی بر پایه‌ی uid** | WebFetch از این ماشین به `192.168.2.0/24` و `…:8006` (API پروکسمکس) می‌رسد ⇒ SSRF با uid کارمند. `WebSearch` این مشکل را ندارد (از سمت Anthropic اجرا می‌شود) |
| ۶ | **مسیر پنل ≠ سشن CLI ی خودِ کارمند.** «فقط خواندن» سیاست **مسیر پنل** است | `tech04` همین حالا سشن CLI ی خودش را با `claude --bg` و حالت `default` و ابزار کامل دارد و کار ETB-M1 بی `Bash` نمی‌شود (سؤال ۲) |
| ۷ | **انتساب per-person در پنل** با جدول تازه‌ی `StaffAiAccess` و صفحه‌ی کاربران (کارت ۲۳ ی موجود) | `PermissionGrant` موجود فقط `capability: String` است؛ «کدام ایستگاه» و «کدام مسیر» و «سقف روزانه» را نمی‌گیرد. اعمالش سمت سرور در `lib/ai/stations.ts`/`authz.ts` و در خودِ درگاه |
| ۸ | **مجوز اشتراک، تصمیم باز است.** مسیر ۱ در **کد** مالک-تنهاست (`AI_HUB_OWNER_SUBJECT`؛ PACK بند 🔴) | ⇒ کارمند نمی‌تواند روی مسیر ۱ برود. سه گزینه در سؤال ۱؛ تا جواب سعید، کارت درگاه 🔴 بلاک است |

## ۲. سنجیده‌ها — بخش بزرگی از زیرساخت **از قبل هست**

| چه چیزی | وضعیت امروز |
|---|---|
| کاربر `tech04` | `uid=1001 gid=1001 groups=1001(tech04),1002(devshare)` — **نه** در `docker`، **نه** در `sudo` ✅ |
| کاربر برای ۰۲ | **نیست**. فقط `saeed` (1000) و `tech04` (1001) روی ماشین‌اند |
| خانه‌ها | `/home/saeed` و `/home/tech04` هر دو `0700`؛ `/home/saeed/.ssh` مود `0700` ⇒ `tech04` به کلید root ی پروکسمکس نمی‌رسد ✅ |
| کلون مشترک | `/srv/git/atlas-platform.git` (مالک `saeed`، گروه `devshare` با `rws`)، `/srv/handoff/tech04/` برای تحویل داده‌ی محرمانه. **mirror کهنه است**: آخرین کامیتش `a3bd20b3` (۱۴۰۵/۰۷/۲۱) در حالی که `main` روی `a6c8d5cc` است ⇒ طرح به یک sync دوره‌ای نیاز دارد |
| محیط Claude ی `tech04` | **از قبل راه افتاده** (بریف `ETB-M1-tech04.md`): `~/projects/atlas-platform` با remote ی `shared`، docker ی rootless (پروژه‌ی `atlas-t04`، پورت‌های ۱۵۴۳۲/۱۶۳۷۹/۱۹۰۰۰)، `~/.claude/CLAUDE.md` ی خودش، حالت مجوز `default`، و `claude --bg` مستقیم. **یعنی کارمند امروز Claude Code دارد — بی Bash نیست** |
| کدام حساب Claude در `~tech04/.claude` | **قابل سنجش نیست** (مود `0700`). اگر حساب سعید باشد، قید اشتراک همین امروز نقض است ⇒ سؤال ۱ |
| نگهبان پورت loopback | `/etc/dev-localport-guard.conf`: `9222:9229 1000`، `9230:9239 1001` با `iptables -m owner --uid-owner` ⇒ مکانیسم آماده برای پورت runnerها |
| runnerهای مالک | `172.17.0.1:4030/4031/4032`. سنجیده: `--uid-owner` روی زنجیره‌ی OUTPUT جلوی `tech04` را می‌گیرد، ولی ترافیک **کانتینر** از bridge می‌آید (INPUT/FORWARD) و owner-match آن را نمی‌گیرد ⇒ قاعده باید فقط بسته‌های محلی uid≠1000 را رد کند، نه کل پورت |
| ابزارها | `claude --restricted` و `--tools`/`--allowedTools`/`--disallowedTools` و `--add-dir` در `--help` سنجیده شدند. `--permission-prompts none` هم هست: «هر چیزی که prompt بخواهد خودکار رد می‌شود» — مکمل مناسب برای یک runner بی‌انسان |
| هویت کارمند در پنل | `Membership.staffCode` با الگوی «تیم/01..04» و `@@unique([workspaceId, staffCode])` ⇒ ۰۴ و ۰۲ همین‌جا شناخته می‌شوند. صفحه‌ی کاربران و `GET/POST /api/users` (کارت ۲۳) آماده‌اند و فقط `OWNER|ADMIN` را می‌پذیرند |
| سقف و سنجش | `AiQuota` در درگاه per-tenant است؛ `UsageRecord.subjectRef` گزارش per-user را بی migration ممکن می‌کند (PACK، سؤال باز ۷) |

## ۳. مدل تهدید

| # | تهدید | کنترل طرح | مالک اجرا |
|---|---|---|---|
| S1 | کارمند به کلید root ی پروکسمکس برسد | `/home/saeed` مود `0700` (هست ✅) + کارمند در گروه `docker` نباشد (هست ✅) + بی `sudo` (هست ✅، ولی `sudo -l -U tech04` بی رمز قابل تأیید نبود ⇒ سرور دفتر تأیید کند) | سرور دفتر (تأیید) |
| S2 | کارمند با `Bash` از مسیر پنل فرمان بزند | runner ی کارمند با `--restricted --tools Read,Glob,Grep,WebSearch --permission-mode default --permission-prompts none --add-dir <کلونش>` | کارت ۳۲ |
| S3 | SSRF از `WebFetch` به `192.168.2.x` یا `…:8006` | v1: `WebFetch` حذف (ذاتِ `--restricted`). اگر سعید بخواهد: قاعده‌ی خروجی بر پایه‌ی uid که `10/8`، `172.16/12`، `192.168/16`، `169.254.169.254` و loopback را برای uid کارمند رد می‌کند | کارت ۳۴ (سند) + سرور دفتر |
| S4 | خواندن رمز از cwd | cwd یک کلون تازه است (بی `.env*`، بی `.runtime`)؛ `/srv/handoff/<user>/` فقط چیزی که عمداً گذاشته شده | کارت ۳۴ |
| S5 | کارمند با توکن runner به runner **مالک** بزند | توکن runner کارمند جدا؛ توکن مالک فقط در `services/ai-print-api/.env` داخل `/home/saeed` (`0700`) ✅؛ به‌علاوه قاعده‌ی owner-match روی `4030-4032` برای بسته‌های محلی | سرور دفتر |
| S6 | کارمند سهمیه‌ی اشتراک سعید را بسوزاند | حساب Claude جدا (سؤال ۱) + هم‌زمانی ۱ به‌ازای ایستگاه (در runner هست) + سقف روزانه در `StaffAiAccess.maxDailyMessages` | کارت ۱۷ + ۳۳ |
| S7 | کارمند گفتگوی سعید را ببیند | `lib/ai/authz.ts` موجود: غیرمالکِ غیر-OWNER/ADMIN ⇒ `not_found` ✅ (سنجیده). کارت ۱۷ فقط **ایستگاه‌ها** را فیلتر می‌کند و همین قاعده را نمی‌شکند | کارت ۱۷ |
| S8 | کارمند ایستگاه نامنتسب را با دست‌کاری بدنه‌ی درخواست بگیرد | انتساب سمت سرور خوانده می‌شود (`Membership` از session، هرگز از بدنه)، و `POST /api/chat` ایستگاه را با فهرست انتساب **و** درگاه هر دو چک می‌کند | کارت ۱۷ + ۳۳ |
| S9 | لغو دسترسی که عملاً اعمال نشود | `StaffAiAccess.revokedAt` + `Membership.isActive=false` (کارت ۲۴ ثابت کرد عضو غیرفعال اصلاً session نمی‌گیرد ✅) + قطع runner ی همان کاربر | کارت ۱۷ |
| S10 | تغییر سطح ماشین بی ردپا | هر تغییر کاربر/یونیت/قاعده‌ی nft با «مدیر — سرور دفتر» و ثبت در گزارش همان نقش؛ **این طرح کاربر لینوکس نمی‌سازد** | سرور دفتر |

## ۴. معماری

```
کارمند ۰۴ / ۰۲  ──(مرورگر، LAN)──▶ apps/smart-org :3019
                                     گیت: Membership فعال + StaffAiAccess
                                           ↓ (مسیر از درگاه، نه از پنل)
                                  services/ai-print-api :4010
                                     AiRouteGrant + فهرست مجاز subject
                                           ↓ CLAUDE_RUNNER_STATIONS
            ┌──────────────────────────────┴───────────────────────────┐
   172.17.0.1:4030-4032                                   172.17.0.1:4034 (۰۴)، 4035 (۰۲)
   User=saeed، پروفایل owner                               User=tech04 / tech02، پروفایل readonly
   CLAUDE_CONFIG_DIR=~saeed/.claude*                       CLAUDE_CONFIG_DIR=~<user>/.claude
   cwd: طبق config.js                                      cwd: /srv/claude/<user>/atlas-platform
                                                           claude --restricted
                                                             --tools Read,Glob,Grep,WebSearch
                                                             --permission-mode default
                                                             --permission-prompts none
                                                             --add-dir <همان کلون>
```

**رابطی که از «مدیر — سرور دفتر» می‌خواهیم** (یونیت را خودشان می‌نویسند، ما نه):

| خواسته | جزئیات لازم |
|---|---|
| کاربر `tech02` | مثل `tech04`: گروه خودش + `devshare`؛ **بی** `docker`، **بی** `sudo`؛ خانه `0700` |
| یک instance ی runner به‌ازای هر کارمند | `User=<tech0X>`، `WorkingDirectory=/srv/claude/<tech0X>/atlas-platform`، env: `CLAUDE_RUNNER_BIN=/usr/local/bin/claude`، `CLAUDE_RUNNER_PROFILE=readonly`، `CLAUDE_RUNNER_HOST=172.17.0.1`، `CLAUDE_RUNNER_PORT=4034|4035`، `CLAUDE_CONFIG_DIR=/home/<tech0X>/.claude`، `CLAUDE_RUNNER_TOKEN=<توکن مخصوص همان کارمند>`؛ `Restart=on-failure` |
| sync ی mirror | `/srv/git/atlas-platform.git` ساعتی fetch شود (الان ۲ روز کهنه)، و کلون هر کارمند از آن pull شود |
| قاعده‌ی خروجی per-uid | اگر سؤال ۳ گزینه‌ی (ب) شد: رد شبکه‌های خصوصی برای uid کارمند |
| محافظت پورت‌های مالک | رد بسته‌های **محلی** ی uid≠1000 به `172.17.0.1:4030-4032` (همان ابزار `dev-localport-guard`) |

**مدل داده‌ی انتساب** (در `packages/core/database/prisma/smart-org/schema.prisma`):

```prisma
model StaffAiAccess {
  id               String   @id @default(cuid())
  membershipId     String                     // «کدام نفر» — ۰۴/۰۲ با staffCode شناخته می‌شوند
  station          String                     // کلید SMART_ORG_CLAUDE_STATIONS
  route            AiRoute                    // کدام مسیر مجاز است
  maxDailyMessages Int?                       // سقف روزانه؛ null = بی سقف
  grantedByUserId  String
  createdAt        DateTime @default(now())
  revokedAt        DateTime?                  // لغو، نه حذف — ردپا می‌ماند
  membership Membership @relation(fields: [membershipId], references: [id], onDelete: Cascade)
  @@unique([membershipId, station])
  @@index([membershipId, revokedAt])
}
```

اعمال: `GET /api/chat/stations` (موجود) برای غیرمالک فقط ایستگاه‌های `revokedAt: null` ی خودش را برمی‌گرداند؛ `POST /api/chat` ایستگاهِ بی‌انتساب را `403` می‌کند. هر grant/revoke در `AccessLog` با `entity: 'StaffAiAccess'` ثبت می‌شود (جدول موجود).

## ۵. دامنه‌ی v1

**هست:** `StaffAiAccess` + migration · UI انتساب در صفحه‌ی کاربران · فیلتر سمت سرور ایستگاه‌ها · پروفایل `readonly` ی runner · سند تحویل سطح-ماشین (کاربر `tech02`، یونیت‌ها، sync، قواعد شبکه) · ثبت در `AccessLog`.

**نیست:** ساخت کاربر لینوکس یا یونیت systemd (کار «مدیر — سرور دفتر») · `WebFetch` (سؤال ۳) · دسترسی کارمند به کنسول سشن‌ها (مالک-تنها، و `0700` هم اجازه نمی‌دهد) · تغییر سیاست سشن CLI ی خودِ `tech04` (سؤال ۲) · سقف ریالی per-user در درگاه (per-tenant می‌ماند، PACK سؤال ۷).

## ۶. سؤال‌های سعید

۱. **مجوز/حساب Claude برای کارمند؟** مسیر ۱ در کد مالک-تنهاست. (الف) هر کارمند **حساب اشتراک خودش**؛ یک مسیر تازه‌ی `CLAUDE_CODE_STAFF` با grant و سهمیه‌ی خودش ✅ **پیشنهاد** (AGENT_ORG §۷ هم همین را می‌گوید) · (ب) کارمند فقط **Ollama** (مسیر ۳) بگیرد؛ هیچ Claude ای از پنل — ارزان و بی قید مجوز · (ج) فعلاً هیچ؛ قلم ۲ تا تصمیم مجوز متوقف بماند.
۲. **«فقط خواندن» شامل سشن CLI ی خودِ ۰۴ هم هست؟** (الف) نه — فقط مسیر پنل؛ سشن CLI ی ۰۴ مثل امروز (ETB-M1 بی `Bash` نمی‌شود) ✅ **پیشنهاد** · (ب) بله، هر دو؛ آن وقت ETB-M1 متوقف یا بازتعریف می‌شود.
۳. **`WebFetch` برای کارمند؟** (الف) در v1 خاموش؛ فقط `WebSearch` ✅ **پیشنهاد** · (ب) روشن، به‌شرط قاعده‌ی خروجی per-uid که `192.168.x`/`10.x`/`172.16.x` و `:8006` را ببندد · (ج) روشن و بی محدودیت (**توصیه نمی‌شود** — SSRF به API پروکسمکس).
۴. **cwd ی کارمند؟** (الف) کلون تازه در `/srv/claude/<user>/` با sync ساعتی از `/srv/git` ✅ **پیشنهاد** (بی `.env`، بی توکن) · (ب) همان `~/projects/atlas-platform` ی خودش که امروز دارد (ساده‌تر، ولی `.env.local` های خودش داخلش است) · (ج) فقط `docs/**` به‌صورت کپی فقط‌خواندنی (محدودترین، ولی «کد را بخوان» را نمی‌دهد).

## ۷. آنچه از این مخزن جواب نگرفت

- کدام حساب Claude در `~tech04/.claude` لاگین است (`0700`) — پیش از هر تصمیمِ مجوز، سرور دفتر یا خود ۰۴ باید بگوید.
- `sudo -l -U tech04` بی رمز قابل اجرا نبود ⇒ «بی sudo» از عضویت گروه استنباط شده، نه از sudoers. سرور دفتر تأیید کند.
- نفر «۰۲» در `aatilis_ops/سازمان/README.md` نام و `staffCode` دارد؛ نام کاربر لینوکسش (`tech02`؟) تصمیم سرور دفتر است.
