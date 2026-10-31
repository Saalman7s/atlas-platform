---
عنوان: طرح — هر کاربر پنل روی کاربر لینوکس خودش (تصمیم ۲۰)
تاریخ: 1405-08-09 · از: impl-architect ی SMO-M22
نوع: مرحله‌ی ۱ — تصمیم معماری + فهرست کارت (متن کارت‌ها مرحله‌ی ۲)
مرجع: `tasks/chat/PACK.md` §تصمیم‌های ۱۴۰۵/۰۸/۰۹ · `features/staff-access/{DESIGN,PROPOSAL_OWN_USER,WORKSTATION}.md`
---

> هر «سنجیده» را همین نوبت روی LXC 103 `dev` خواندم؛ هیچ تغییری روی ماشین/سرویس/کد ندادم.

## ۰. وضع موجود (سنجیده ۰۸/۰۹)

| چیز | سنجیده |
|---|---|
| پنل | `smart-org-panel.service`، `User=svc-smart-org` = **uid 999**، پورت 3019 |
| کنسول | `smart-org-session-console.service`، `User=saeed`، `127.0.0.1:4033` — **یک نمونه، ۳ ایستگاه، همه config-dir زیر `/home/saeed`** |
| runner مالک | ۳ نمونه `172.17.0.1`+`127.0.0.1` روی 4030/31/32، پروفایل `owner` |
| **runner tech01** | `claude-runner-tech01.service` **زنده**: `User=tech01`، cwd `/srv/claude/tech01/atlas-platform/services/claude-runner`، `HOST=172.17.0.1`، env از `/etc/atlas/claude-runner-tech01.env` (ناخواندنی). `4034` LISTEN است ولی از uid 1000 **refused**. یونیت sec01 هست و **inactive** |
| نگهبان‌ها | `/etc/dev-localport-guard.conf`: `3019 1000,999,33` · `4033 1000,999` · `4036 1000,999` · `9230:9239 1001` (برای 4034 خطی نیست — loopback نیست) · `dev-egress-guard.service` **active** |
| کاربرها | saeed(1000) · tech01(1001؛ `tech01`,`devshare` — بی sudo/docker) · sec01(1002)؛ خانه‌ها و `/srv/claude/tech01` مود 0700 |
| پورت | 4035 رزرو sec01 · **4043 آزاد** |
| ❗ | **هیچ‌یک از دو سرویس `/health` ندارد** ⇒ پذیرشِ ردیف ۵ ی handoff ۰۷/۲۷ غلط است |

**نتیجه:** الگوی «یک runner per کاربر لینوکس با `User=` همان کاربر» از CORE-M28 زنده است. تصمیم ۲۰ فقط دو چیز اضافه می‌کند: پروفایل آن نمونه `readonly`⇒bypass با cwd ی `/home/tech01/projects`؛ و **یک کنسول per کاربر لینوکس** (چون `claude agents` فقط config-dir خودش را می‌بیند و `~tech01` مود 0700 است).

## ۱. معماری

```
کاربر پنل (3019، uid 999) ─ U.linuxUser (ستون DB) ─▶ کاربر لینوکس
  کاربر لینوکس ─┬─ runner (چت/مسیر ۱)  172.17.0.1:403x  User=<همان>
                └─ session-console     127.0.0.1:40xx   User=<همان>
```

| کاربر لینوکس | ایستگاه چت | runner | کنسول | CLAUDE_CONFIG_DIR |
|---|---|---|---|---|
| saeed | saeed,redman,zeynali | 4030/31/32 ✓ | 4033 ✓ | `/home/saeed/.claude{,-redman,-zeynali}` |
| tech01 | tech01 | **4034 ✓ (پروفایل عوض)** | **4043 (تازه)** | `/home/tech01/.claude-saeed` |
| sec01 | sec01 | 4035 رزرو | 4045 رزرو | خارج از این فاز |

runner ها روی `172.17.0.1` (درگاه در کانتینر است)؛ کنسول‌ها فقط loopback — حد سختِ `session-console/config.js`، عوض نمی‌شود. احراز: `Bearer` + `timingSafeEqual`.

🔴 **توکن به‌ازای هر نمونه، اجباری:** پردازه‌ی tech01 با uid خودش اجرا می‌شود ⇒ `/proc/self/environ` خودش را می‌خواند؛ توکن مشترک یعنی توکن نمونه‌های saeed را هم دارد.

**چهار نگاشت، عمداً چهار جا:**

| نگاشت | کجا | چرا |
|---|---|---|
| کاربر پنل ⇒ کاربر لینوکس | **ستون تازه `User.linuxUser String?`** + فیلد در `ai-access-dialog.tsx` | داده‌ی شخص است؛ کارمند تازه نباید درخواست CORE باشد. `null` = بی دستگاه |
| ایستگاه ⇒ کاربر لینوکس | env پنل `SMART_ORG_STATION_LINUX_USERS=saeed=saeed,redman=saeed,zeynali=saeed,tech01=tech01` | نیمه‌ی دیگرش (`SMART_ORG_CLAUDE_STATIONS`) env است؛ نصف-DB یعنی drift. n→۱ است، از نام قابل حدس نیست |
| کاربر لینوکس ⇒ کنسول | env پنل `SMART_ORG_CONSOLE_INSTANCES=…` + `…_TOKENS` (دو map، یک کلید) | شکل `CLAUDE_RUNNER_STATIONS`؛ توکن‌ها جدا است |
| کاربر لینوکس ⇒ runner | **بی تغییر کد:** ردیف `tech01=http://172.17.0.1:4034` در `CLAUDE_RUNNER_STATIONS` | پارسر از قبل عمومی است |

**قاعده‌ی اعمال (هر دو مسیر):** درخواست کاربر U فقط به نمونه‌ای می‌رسد که کاربر لینوکسش `U.linuxUser` است. `OWNER` تنها نقشی است که نمونه‌ی دیگران را می‌بیند، و فقط خواندن + RC ی کنسول — **هرگز مسیر ۱** (۲۰-پ).

## ۲. حساب هر نمونه

`CLAUDE_CONFIG_DIR` تنها تعیین‌کننده است و `server.js` صریحاً روی env فرزند می‌نشاندش. طبق SMO-M21، tech01 با **حساب saeed** از ورود جدا: `/home/tech01/.claude-saeed`. `~tech01/.claude` (redman، سشن‌های بازار/onboarding) دست‌نخورده. کنسول tech01: `SESSION_CONSOLE_STATIONS=tech01=/home/tech01/.claude-saeed`. ساخت پوشه + `claude auth login` تعاملی ⇒ CORE ۱.

## ۳. مرز امنیتی

جلوی رسیدن tech01 به saeed (به ترتیب اتکا): ۱) **uid + مود 0700 خانه‌ها** (سنجیده) — دارایی پشتش `~saeed/.ssh/claude_agent_ed25519` = root میزبان Proxmox. ۲) **بی sudo/docker**. ۳) **نگهبان پورت** — 3019/4033/4036 فقط uid 1000/999/33. ۴) **قاعده‌ی `--uid-owner` روی 4030-4032** (ردیف ۸ ی ۰۷/۲۷) — از uid 1000 تأییدش ممکن نبود، ولی **عکسش سنجیده شد**: 4034 از uid 1000 هم refused است، پس قاعده‌ای هست؛ معنای دقیق ⇒ CORE ۶. ۵) **egress guard** — مرزِ `WebFetch`/`curl` همین است، نه فهرست ابزار.

bypass یعنی Bash/Edit آزاد **در حد همان uid**؛ پس «نباید»ها فهرست مسیر نیست، فهرست دسترسی‌های uid 1001 است:

| نباید | وضع |
|---|---|
| `/home/saeed` (کلید Proxmox) | ✅ 0700 سنجیده |
| `/etc/atlas/*.env` (توکن‌ها، اتصال DB) · `/srv/smart-org/**` | ❓ CORE ۷ |
| `127.0.0.1:{4033,3019,4036}` | ✅ نگهبان پورت |
| `172.17.0.1:4030-4032` | ❓ CORE ۶ |
| پورت postgres/redis ی dev | ❓ **سنجیده نشد** — tech01 در گروه docker نیست، ولی اگر DB روی `0.0.0.0` منتشر باشد `psql` از uid 1001 کار می‌کند. CORE ۷ |
| `~tech01/.claude-saeed`، `~tech01/.ssh` | **عمداً باز** — همان نمایشِ CLI ی خود tech01؛ uid مرز است نه cwd (سؤال ۱) |

**تله:** چت پنل رابط تأیید ابزار ندارد (تصمیم ۱۹)، پس bypass یعنی بی تأیید انسانی در حلقه. `services/claude-runner/CLAUDE.md` در پوشه‌ی سرویس است و با cwd تازه **بار نمی‌شود** — کارت ۵۸ باید حلش کند.

## ۴. owner روی کاربرهای دیگر (۲۰-پ)

owner چت/کد را با کاربر saeed اجرا می‌کند. روی دیگران فقط سه فعل، و **هیچ‌کدام از uid 1000 ممکن نیست** (0700) ⇒ همه از راه میزبان: `ssh server01 'pct exec 103 -- su - tech01 -c "bash -s"'` (استثنای کارسپاری، `~/.claude/CLAUDE.md`، سعید ۰۷/۲۷).

۱) روشن کردن RC: `claude respawn` / `--bg --resume … --remote-control`. ۲) گیت در کلون آن کاربر: `git -C /srv/claude/tech01/atlas-platform …`. ۳) تست dev: `dev-ctl`/`curl` — **با کاربر خودِ saeed**، به uid کارمند نیازی ندارد.

در پنل: کنسول OWNER همه‌ی نمونه‌ها را می‌بیند و RC/wake دارد؛ ولی **مسیر ۱ ی OWNER هرگز به runner کاربر دیگر نمی‌رود** — تنها جایی که OWNER محدودتر از امروز می‌شود، عمدی (کارت ۶۳).

## ۵. درخواست‌ها به CORE (کارت repo نیست)

| # | خواسته | تأیید دیدنی |
|---|---|---|
| ۱ | 🔴 **تعاملی:** `mkdir -m700 ~tech01/.claude-saeed` ⇒ به‌عنوان tech01 `CLAUDE_CONFIG_DIR=~/.claude-saeed claude auth login`؛ سعید در مرورگر با حساب saeed تأیید کند | `claude auth status` ⇒ `orgId=c85831a4-…` |
| ۲ | `/home/tech01/projects` باشد، مالک tech01 (۲۰-الف) | `stat -c "%a %U"` |
| ۳ | یونیت runner tech01: `PROFILE=bypass`، `CWD=/home/tech01/projects`، `CONFIG_DIR=…/.claude-saeed`، توکن مخصوص؛ `User=tech01` و پورت 4034 دست‌نخورده | لاگ: `profile=bypass, cwd=/home/tech01/projects` |
| ۴ | 🔴 یونیت از **کلون** `/srv/claude/tech01/…` اجرا می‌شود نه checkout اصلی ⇒ بعد از merge ی ۵۸ `git pull` لازم است وگرنه «پروفایل ناشناخته» و بالا نمی‌آید | `git -C … log -1` شامل کامیت ۵۸ |
| ۵ | یونیت تازه `…-session-console-tech01`: `User=tech01`، `127.0.0.1:4043`، `STATIONS=tech01=…/.claude-saeed`، توکن مخصوص (≠ توکن runner — سرویس چک می‌کند)، همان state-file سراسری | `curl …:4043/sessions` ⇒ 401؛ `ps -o user=` ⇒ tech01. **`/health` نخواه** |
| ۶ | خط `4043:4043 1001,999` در نگهبان پورت؛ + تأیید کتبی معنای نگهبان و اینکه کدام قاعده 4034 را از uid 1000 refused می‌کند | از uid 1001 به 4030-4033/3019 ⇒ reject؛ از uid 999 به 4043 ⇒ 401 نه refused |
| ۷ | سنجش «نباید»های §۳ از uid 1001: مود `/etc/atlas/*`، `/srv/smart-org/**`، پورت DB | `su -s /bin/sh tech01 -c '…'` |
| ۸ | `sudo -l -U tech01` خالی (باز از ۰۷/۲۷) · ۹: sync ی mirror `/srv/git/atlas-platform.git` (وضع نامعلوم) · ۱۰: sec01 در این فاز خاموش | خروجی خالی · `log -1` تازه · `is-active` ⇒ inactive |

## ۶. سؤال‌های باز

**۱) bypass بیرون cwd هم بخواند؟** بی `--restricted` کل uid 1001 خوانده می‌شود، از جمله اعتبارنامه و `~/.ssh`. ۱ باز بماند · ۲ فقط cwd (با bypass ناسازگار ⇒ برگشت به پروفایل محدود) · ۳ باز ولی `.ssh` خالی. **پیشنهاد ۱** — ۲ خودِ تصمیم ۲۰ را نقض می‌کند، ۳ نمایشی است.

**۲) کدام فعل نوشتنی کنسول برای tech01؟** «کامل» شامل `successor` (سهمیه می‌سوزاند) و `stop` هم می‌شود. ۱ همه · ۲ همه جز successor · ۳ خواندن+message+wake. **پیشنهاد ۱، با نگه‌داشتن unlock ی OTP+دستگاه** (عامل دوم است نه امتیاز OWNER؛ سطل‌های نرخ از قبل per-user اند).

**۳) نگاشت کاربر پنل ⇒ کاربر لینوکس کجا؟** ۱ ستون DB + فیلد UI · ۲ env (هر کارمند = درخواست CORE) · ۳ استنتاج از `staffCode`. **پیشنهاد ۱** — ۳ هویت امنیتی را به کد نمایشی گره می‌زند.

**۴) کنسول tech01 سشن‌های redman او را هم نشان بدهد؟** کار امروزش (بازار/onboarding) روی `~tech01/.claude` است. ۱ نه · ۲ بله، ردیف دوم ایستگاه. **پیشنهاد ۲** اگر هدف دیدن کار امروزش از پنل است؛ از تصمیم‌ها درنمی‌آید.

**۵) کلون tech01 را بعد از merge کی pull می‌کند؟** ۱ sync ساعتی CORE (نامعلوم) · ۲ گام صریح در چک‌لیست تحویل. **پیشنهاد ۲ به‌عنوان گیت، ۱ موازی.**

## ۷. کارت‌ها (۵۸–۶۵) — مسیرها مجزا، سقف ۲ کارگر هم‌زمان

متن کارت‌ها مرحله‌ی ۲ است، **پس از جواب سؤال ۱/۲/۳** (۴ و ۵ فقط env و چک‌لیست را عوض می‌کنند).

| # | عنوان · کارگر (دلیل) | مسیرهای مالک | پذیرش دیدنی | موج |
|---|---|---|---|---|
| ۵۸ | پروفایل `bypass` + حل `CLAUDE.md` ی cwd تازه · **impl-build** (ساخت argv و «راه نیفت و حدس نزن» امنیتی است) | `services/claude-runner/{profiles.js,.env.example,README.md,__checks__/}`؛ `docs/smart-org/features/claude-runner/BYPASS_PROFILE.md` | بی `CWD` ⇒ exit 1؛ cwd زیر `/home/saeed` ⇒ exit 1؛ درست ⇒ لاگ `profile=bypass` و argv (از `fake-claude-print-args.sh`) شامل `bypassPermissions`+`--add-dir`. 🔴 `config.js` بی تغییر. host | A |
| ۵۹ | نمونه‌ی کنسول به‌ازای کاربر لینوکس · **impl-feature** (کد عوض نمی‌شود، ولی توکن/state-file/مالکیت چند قضاوت است، نه sed) | `services/session-console/{scripts/start.sh,.env.example,README.md}` | نمونه‌ی دوم روی 4043 بالا می‌آید؛ بی توکن ⇒ 401؛ با توکن نمونه‌ی اول ⇒ 401. host | C |
| ۶۰ | ستون `User.linuxUser` + migration + فیلد UI · **impl-build** (migration واقعی Prisma) | `packages/core/database/prisma/smart-org/{schema.prisma,migrations/**}`؛ `apps/smart-org/app/dashboard/users/_components/ai-access-dialog.tsx` | `db:migrate`+`db:generate` پاس؛ مقدار `tech01` در پنل ذخیره/بازخوانی شود | A |
| ۶۱ | کلاینت چندنمونه‌ای کنسول · **impl-build** (یک اشتباه = توکن یک نمونه به نمونه‌ی دیگر) | `apps/smart-org/lib/console/{instances.ts (تازه),client.ts,__checks__/ (تازه)}` | دو نمونه ⇒ هر درخواست با توکن خودش؛ کلید ناشناخته ⇒ خطای نام‌دار نه fallback؛ env خالی ⇒ رفتار امروز | B |
| ۶۲ | محدودسازی دروازه‌ی کنسول به کاربر لینوکس خودش · **impl-build** (همین کارت OWNER-only بودن را باز می‌کند؛ گیت امنیتی) | `apps/smart-org/lib/console/auth/{gate.ts,capabilities.ts,__checks__/}`؛ `app/api/console/sessions/route.ts` | غیر-OWNER با `linuxUser=tech01` ⇒ فقط نمونه‌ی خودش؛ `null` ⇒ همان `consoleNotFound()`؛ OWNER ⇒ همه؛ یک ردیف audit به ازای هر درخواست | C |
| ۶۳ | گیت «ایستگاه مسیر ۱ = کاربر لینوکس خودت» (شامل OWNER) · **impl-feature** (الگو هست — `requireRouteOneAccess`؛ کار وفادار دنبال‌کردنش است) | `apps/smart-org/lib/ai/{stations.ts,staff-access.ts,__checks__/}` | `saeed`+ایستگاه `tech01` ⇒ رد **حتی برای OWNER**؛ `tech01`+`tech01` ⇒ قبول؛ env خالی ⇒ بی رگرسیون | B |
| ۶۴ | ثبت ایستگاه tech01 در env درگاه و پنل · **impl-chore** (پارسرها عمومی‌اند؛ افزودن ردیف و یک جدول) | `services/ai-print-api/.env.example`؛ `apps/smart-org/.env.example`؛ `docs/smart-org/features/claude-runner/HANDOFF_TO_OFFICE_SERVER.md` | `grep tech01` در هر سه؛ typecheck پاس | D |
| ۶۵ | handoff ی CORE + چک‌لیست تحویل tech01 (۲۰-ب) · **impl-feature** (رابط CORE با اعداد سنجیده؛ فهرست قضاوت است نه سند ساده — درس فاز ۱۶) | `docs/smart-org/features/staff-access/HANDOFF_TO_OFFICE_SERVER_PERUSER.md` (تازه)؛ `docs/smart-org/tasks/chat/HANDOFF.md` (فقط بخش SMO-M22) | ده ردیف §۵ با تأیید دیدنی؛ چک‌لیست **دو** گیت (چت 4034 و کنسول 4043)؛ هیچ ردیفی `/health` نگوید | D |

**موج‌ها:** A = ۵۸ ‖ ۶۰ · B = ۶۱ ‖ ۶۳ · C = ۶۲ ‖ ۵۹ · D = ۶۴ ‖ ۶۵. (۶۲ ← ۶۰+۶۱؛ ۶۳ ← ۶۰ فقط.) بعد از D: درخواست‌های CORE، و در پایان **یک** تست مرورگری روی 3019 — نه به‌ازای هر موج.
