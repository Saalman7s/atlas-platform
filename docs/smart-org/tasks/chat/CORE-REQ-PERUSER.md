---
عنوان: درخواست‌های CORE — دسترسی هر کاربر پنل روی کاربر لینوکس خودش (تصمیم ۲۰)
تاریخ: ۱۴۰۵/۰۸/۰۹ · از: impl-architect ی SMO-M22 · به: مدیر «سرور دفتر» (CORE)
دامنه: LXC 103 `dev` ی سرور دفتر · هدفِ این فاز: **فقط tech01** (sec01 عمداً خارج)
---

این فایل **خودبسنده** است: برای اجرایش نیازی به خواندن `DESIGN-PERUSER.md` یا `PACK.md` نیست.
منبع یگانه‌ی درخواست‌های CORE همین فایل است؛ سندهای دیگر فقط به آن ارجاع می‌دهند.

## ۰. چه چیزی ساخته می‌شود، در یک بند

کاربر پنل سازمان هوشمند (پورت ۳۰۱۹، uid 999) از این پس به یک **کاربر لینوکس** نگاشت می‌شود
(ستون `User.linuxUser` در DB ی پنل). چت (مسیر ۱) و کنسول سشن‌های او **با همان uid** اجرا می‌شوند،
با `bypassPermissions`، و **فقط** روی همان کاربر. کاربر لینوکسِ هدف در این فاز `tech01` (uid 1001) است.

کارِ repo (کارت‌های ۵۸–۶۵، شاخه‌ی `worktree-smo-m22-b`) کد و env ی نمونه را می‌دهد.
کارِ CORE **یونیت‌ها، پوشه‌ها، ورود حساب، و نگهبان پورت** است — هیچ‌کدام در مخزن نیست.

🔴 **پذیرش هیچ ردیفی `/health` نیست.** نه `claude-runner` نه `session-console` مسیر `/health` ندارد
(سنجیده ۱۴۰۵/۰۸/۰۹). پذیرشِ «سرویس بالاست» = درخواست بی توکن ⇒ `401`، به‌علاوه‌ی `ps -o user=`.

## ۱. پیش از موج A — سنجش و آماده‌سازی (کارت‌ها به این‌ها وابسته نیستند، ولی طرح را تأیید یا رد می‌کنند)

| # | خواسته | تأیید دیدنی | برگشت |
|---|---|---|---|
| ۱-۱ | 🔴 **تعاملی — تأیید مرورگری سعید لازم است.** `mkdir -m 700 /home/tech01/.claude-saeed` (مالک tech01)، سپس **به‌عنوان tech01**: `CLAUDE_CONFIG_DIR=/home/tech01/.claude-saeed claude auth login`. لینک OAuth را سعید در مرورگر **با حساب saeed** باز و تأیید می‌کند (نه حساب redman). `~tech01/.claude` (حساب redman، کار امروز بازار/onboarding) **دست‌نخورده** بماند | `CLAUDE_CONFIG_DIR=/home/tech01/.claude-saeed claude auth status` ⇒ `orgId=c85831a4-…` · `stat -c '%a %U' /home/tech01/.claude-saeed` ⇒ `700 tech01` | `rm -rf /home/tech01/.claude-saeed` — بی اثر روی `~tech01/.claude` |
| ۱-۲ | پوشه‌ی `/home/tech01/projects` بسازد، مالک tech01، مود 0700 (تصمیم ۲۰-الف: cwd ی چت همین است) | `stat -c '%a %U' /home/tech01/projects` ⇒ `700 tech01` | `rmdir` |
| ۱-۳ | **سنجش «نباید»ها از uid 1001** — `su -s /bin/sh tech01 -c '…'`: مود و خواندنی‌بودن `/etc/atlas/*.env` و `/srv/smart-org/**`؛ و اینکه پورت postgres/redis ی dev از uid 1001 با `psql`/`redis-cli` پاسخ می‌دهد یا نه (tech01 در گروه docker نیست، ولی اگر DB روی `0.0.0.0` منتشر باشد شبکه بازش می‌کند) | خروجی خامِ هر سه فرمان، کتبی | — (فقط سنجش) |
| ۱-۴ | **توضیح کتبی نگهبان پورت**: `/etc/dev-localport-guard.conf` امروز `3019 1000,999,33` · `4033 1000,999` · `4036 1000,999` · `9230:9239 1001` دارد. دقیقاً چه چیزی را اعمال می‌کند، و **کدام قاعده** باعث می‌شود `172.17.0.1:4034` از uid 1000 `refused` شود (قاعده‌ی `iptables --uid-owner` ی ردیف ۸ ی handoff ۰۷/۲۷ یا چیز دیگر؟) | متنِ قاعده + `iptables -L OUTPUT -v -n` ی مربوطه | — (فقط سنجش) |
| ۱-۵ | `sudo -l -U tech01` خالی بماند (بازمانده از ۰۷/۲۷) | خروجی خالی | — |
| ۱-۶ | وضع sync ی mirror ی `/srv/git/atlas-platform.git` (امروز نامعلوم است): هست؟ هر چند وقت؟ | `git -C /srv/git/atlas-platform.git log -1 --format=%ci` | — |
| ۱-۷ | `claude-runner-sec01.service` در این فاز **inactive** بماند؛ پورت ۴۰۳۵/۴۰۴۵ رزرو و بی‌استفاده | `systemctl is-active claude-runner-sec01` ⇒ `inactive` | — |
| ۱-۸ | 🔴 **تصمیم سعید ۱۴۰۵/۰۸/۰۹** (یافته‌ی ۱-۳ ی CORE-M41: postgres ی dev از uid 1001 روی `127.0.0.1:5432` باز است، و رمز dev در repo هست): «Block it for tech01». خط `5432 1000,999` در `/etc/dev-localport-guard.conf` (روی lo). `[::1]:5432` را هم ببند. | از uid 1001: `127.0.0.1:5432` و `[::1]:5432` ⇒ refused. از uid 1000: باز. کانتینرها (bridge) بی‌اثر. | حذف خط + reload ی guard |
| ۱-۹ | تصمیم سعید: «Disable it». `systemctl disable claude-runner-sec01` (inactive هم بماند) | `systemctl is-enabled claude-runner-sec01` ⇒ `disabled` | `systemctl enable` |

**نتیجه‌ی §۱ (CORE-M41، ۱۴۰۵/۰۸/۰۹):**
- ۱-۱: پوشه ساخته شد. `claude auth login` در tmux ی `core41login` (tech01) منتظر کد است و لینک برای سعید رفت. **پیست کد و `auth status` با جانشین CORE است.**
- ۱-۲: ✅
- ۱-۳: `/etc/atlas` و `/srv/smart-org` بسته‌اند. redis منتشر نیست. ⇒ یافته‌ی DB به ردیف ۱-۸ رفت.
- ۱-۴: localport-guard فقط `-o lo` را می‌گیرد. 4034 را `dev-runner-guard` (`/etc/dev-runner-guard.conf`) می‌بندد. خط 4043 در localport-guard می‌نشیند.
- ۱-۵: ✅ (بی sudo)
- ۱-۶: mirror ساعتی است (`dev-mirror-sync.timer`).
- ۱-۷: inactive، ولی enabled بود ⇒ ردیف ۱-۹.

## ۲. پس از merge ی کارت ۵۸ — یونیت runner ی tech01 (گیت ۱: چت)

| # | خواسته | تأیید دیدنی | برگشت |
|---|---|---|---|
| ۲-۱ | 🔴 **اول این، وگرنه سرویس بالا نمی‌آید.** یونیت از **کلون** `/srv/claude/tech01/atlas-platform/services/claude-runner` اجرا می‌شود، نه از checkout اصلی ⇒ `git -C /srv/claude/tech01/atlas-platform pull` (یا از mirror) پیش از هر restart. بی آن، `CLAUDE_RUNNER_PROFILE=bypass` «پروفایل ناشناخته» است و سرویس **عمداً** راه نمی‌افتد | `git -C /srv/claude/tech01/atlas-platform log -1 --oneline` شامل کامیت کارت ۵۸ · `ls .../services/claude-runner/route-one-instructions.md` ⇒ موجود | کلون را به کامیت قبلی `reset --hard` و یونیت را به env ی قبلی برگردان |
| ۲-۲ | env ی `/etc/atlas/claude-runner-tech01.env` عوض شود: `CLAUDE_RUNNER_PROFILE=bypass` · `CLAUDE_RUNNER_CWD=/home/tech01/projects` · `CLAUDE_CONFIG_DIR=/home/tech01/.claude-saeed` · `CLAUDE_RUNNER_EGRESS_GUARDED=yes` · `CLAUDE_RUNNER_TOKEN=<توکن مخصوص همین نمونه>`. 🔴 `User=tech01`، `CLAUDE_RUNNER_HOST=172.17.0.1` و پورت `4034` **دست‌نخورده** | لاگ راه‌اندازی شامل `profile=bypass` و `cwd=/home/tech01/projects` · `ps -o user= -p <pid>` ⇒ `tech01` · `ss -ltn \| grep 4034` ⇒ همان یک listener | env ی قبلی (`PROFILE=readonly`) را برگردان و restart |
| ۲-۳ | 🔴 **توکن مخصوص، اجباری.** توکن این نمونه هرگز با توکن نمونه‌های مالک (۴۰۳۰/۳۱/۳۲) یا با `SESSION_CONSOLE_TOKEN` یکی نباشد: پردازه با uid خودش اجرا می‌شود و `/proc/self/environ` خودش را می‌خواند ⇒ توکن مشترک یعنی کارمند توکن مدیرها را دارد | دو مقدار را CORE مقایسه کند و کتبی تأیید کند که ناهم‌سان‌اند (مقدارها را جایی ننویسد) | — |
| ۲-۴ | ردیف `tech01=http://host.docker.internal:4034` در `CLAUDE_RUNNER_STATIONS` ی env ی درگاه (`services/ai-print-api`) ثبت شود. 🔴 `AI_HUB_STATION_POOL` **دست‌نخورده** — ایستگاه کارمند هرگز در استخر نباشد، وگرنه پیام یک مدیر ممکن است روی uid ی کارمند اجرا شود | از داخل کانتینر درگاه، `curl` ی بی‌توکن به `http://host.docker.internal:4034` ⇒ `401` (نه timeout) · `grep AI_HUB_STATION_POOL` ⇒ بی `tech01` | ردیف را از env بردار و درگاه را restart کن |

## ۳. پیش از تحویل — یونیت کنسول و env ی پنل (گیت ۲: کنسول)

| # | خواسته | تأیید دیدنی | برگشت |
|---|---|---|---|
| ۳-۱ | یونیت تازه‌ی `smart-org-session-console-tech01.service`: `User=tech01` · `SESSION_CONSOLE_HOST=127.0.0.1` · `SESSION_CONSOLE_PORT=4043` (**سنجیده آزاد ۰۸/۰۹**: بی listener، و `docker-compose.dev.yml` هیچ map ی ۴۰xx جز ۴۰۲۰ ندارد) · `SESSION_CONSOLE_INSTANCE=tech01` · توکن مخصوص (≠ توکن runner — خودِ سرویس اگر برابر باشند راه نمی‌افتد) · `SESSION_CONSOLE_STATE_FILE` **همان فایل سراسری** تا یک `off` هر دو نمونه را بخواباند | `curl -s -o /dev/null -w '%{http_code}' 127.0.0.1:4043/sessions` ⇒ `401` · با توکن ⇒ `200` · `ps -o user= -p <pid>` ⇒ `tech01` · `/etc/atlas/session-console.state` با `off` ⇒ **هر دو** نمونه `503` | `systemctl stop`+`disable` یونیت تازه؛ نمونه‌ی ۴۰۳۳ مستقل است و دست نمی‌خورد |
| ۳-۲ | **دو ایستگاه در همین یونیت** (تصمیم ۲۰-ت ی سعید: «Yes, both»): `SESSION_CONSOLE_STATIONS=tech01=/home/tech01/.claude-saeed,tech01-redman=/home/tech01/.claude` — ردیف اول حساب saeed ی خودِ tech01، ردیف دوم حساب **redman** که کار امروزش (بازار/onboarding) روی آن است. هر دو زیر uid ی tech01 | `curl -H 'Authorization: Bearer <توکن>' 127.0.0.1:4043/stations` ⇒ **دو** کلید: `tech01` و `tech01-redman` · `/sessions` سشن‌های هر دو config-dir را بدهد | یک ردیف را از env بردار و restart |
| ۳-۳ | خط `4043:4043 1001,999` به `/etc/dev-localport-guard.conf` اضافه شود (پنل uid 999 است و باید برسد؛ uid 1000 لازم نیست) | از uid 999 به ۴۰۴۳ ⇒ `401` (نه `refused`) · از uid 1001 به ۴۰۳۰–۴۰۳۳ و ۳۰۱۹ ⇒ `reject` | خط را بردار و نگهبان را reload کن |
| ۳-۴ | env ی پنل (فایلش از uid 1000 ناخواندنی است — محلش را CORE می‌داند) این‌ها را بگیرد و پنل restart شود: `SMART_ORG_CLAUDE_STATIONS` با ردیف `tech01` · `SMART_ORG_STATION_LINUX_USERS=saeed=saeed,redman=saeed,zeynali=saeed,tech01=tech01` · `SMART_ORG_CONSOLE_INSTANCES=saeed=http://127.0.0.1:4033,tech01=http://127.0.0.1:4043` · `SMART_ORG_CONSOLE_INSTANCE_TOKENS=saeed=…,tech01=…`. 🔴 `SESSION_CONSOLE_URL`/`SESSION_CONSOLE_TOKEN` ی امروز **حذف نشوند** (سازگاری عقب‌رو) | پس از restart، ۳۰۱۹ بالا و ورود سعید سالم · در پنل، ایستگاه `tech01` در فهرست دیده شود | چهار متغیر تازه را بردار و restart ⇒ رفتار امروز برمی‌گردد (کد با env خالی گیت را خاموش می‌کند) |
| ۳-۵ | در پنل، `User.linuxUser` ی کاربر tech01 روی `tech01` تنظیم شود (فقط `OWNER` می‌تواند) و کاربران سعید روی `saeed` | در پنل مقدار ذخیره و بازخوانی شود | مقدار را خالی کن ⇒ آن کاربر بی دستگاه می‌شود |
| ۳-۶ | اگر فعل `successor` برای tech01 خواسته می‌شود، grant ی `console.successor.approve` به او داده شود — کد **auto-grant نمی‌کند** (عمدی) | تلاش `successor` از آن کاربر پیش از grant رد، پس از grant قبول | grant را revoke کن |
| ۳-۷ | 🔴 **تعاملی — تأیید مرورگری سعید لازم است.** تست پایانی روی ۳۰۱۹ (یک بار، آخر کار — تصمیم ۱۸): کاربر tech01 به ایستگاه `tech01` پیام بدهد و پاسخ بگیرد؛ همان کاربر با ایستگاه `saeed` **رد** بخورد؛ کاربر سعید با ایستگاه `tech01` هم **رد** بخورد (تصمیم ۲۰-پ)؛ در کنسول، tech01 فقط دو ایستگاه خودش را ببیند و سعید همه را | گزارش `impl-tester` + تأیید سعید در مرورگر | — |

## ۴. آنچه کار CORE نیست

sec01 و پورت‌های ۴۰۳۵/۴۰۴۵ (فاز بعد) · UI ی چندنمونه‌ای کنسول (پیگیری repo) · محدودسازی استخر ایستگاه‌ها
(`AI_HUB_STATION_POOL` — پیگیری repo) · هر تغییری در پیکربندی **میزبان Proxmox** (فقط با CORE و تأیید سعید).

## ۵. ترتیب و گیت‌ها، در یک خط

§۱ (هر زمان، ۱-۱ زودتر شروع شود چون تعاملی است) ⇒ merge ی ۵۸ ⇒ §۲ = **گیت ۱ (چت)** ⇒ merge ی ۵۹/۶۱/۶۲/۶۴ ⇒ §۳ = **گیت ۲ (کنسول)** ⇒ ۳-۷ تست پایانی.
تحویل تنها وقتی است که **هر دو گیت** سبز باشند (تصمیم ۲۰-ب ی سعید: «Both together»).
