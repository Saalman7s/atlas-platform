> ⚠️ **منسوخ / اصلاح (۱۴۰۵/۰۸/۱۰):** این سند به‌روز نیست. برای استقرار tech01 (کارت‌های ۵۸–۶۹) از `HANDOFF_TO_OFFICE_SERVER_PERUSER.md` استفاده کن.
> ردیف ۵ و ۸ پایین اصلاح شده‌اند (کارت ۶۵ — پذیرش‌های نادرست)؛ بقیه دست‌نخورده.

# Handoff — دسترسی کارمند به پنل هوش مصنوعی (staff-access)

Addressed to the «مدیر — سرور دفتر» session. این سند را کارت ۳۴ (`SMO-M14` chat pack)
نوشته است. هیچ تغییری روی ماشین ایجاد نشده — نه کاربر لینوکس، نه یونیت، نه قاعده‌ی
شبکه. همه‌ی اعداد پایین را کارت ۳۴ **امروز (۱۴۰۵/۰۷/۲۷) سنجیده** و خروجی چسبانده است.

> 🔴 **جواب سعید B3 (`WebFetch` روشن) ⇒ خواسته‌ی ۷ (قاعده‌ی خروجی per-uid) گیت است:**
> runner ی کارمند تا استقرار این قاعده بالا نمی‌آید. کارت ۳۲ یک env ی
> `CLAUDE_RUNNER_EGRESS_GUARDED` دارد که بی آن `fail()` می‌کند. خواسته‌ی ۷ را
> اول انجام بده، بعد runner را بالا بیاور.

---

## ۱. الان چه چیزی زنده است

همه‌ی دستورها فقط خواندی اجرا شدند — هیچ دستور تغییردهنده‌ای داده نشد.

### کاربران لینوکس

```
$ getent passwd | grep -E "^(saeed|tech01|sec01):"
saeed:x:1000:1000::/home/saeed:/bin/bash
tech01:x:1001:1001::/home/tech01:/bin/bash
```

نتیجه: `sec01` وجود ندارد.

```
$ id tech01
uid=1001(tech01) gid=1001(tech01) groups=1001(tech01),1002(devshare)
```

نتیجه: `tech01` عضو `devshare` است؛ **نه** `docker`، **نه** `sudo`.

### مود پوشه‌های خانگی

```
$ stat -c "%a %U %n" /home/saeed /home/tech01 /home/saeed/.ssh
700 saeed /home/saeed
700 tech01 /home/tech01
700 saeed /home/saeed/.ssh
```

هر سه `0700` — درست است.

### مسیرهای سرویس‌دهی

```
$ ls -ld /srv/git /srv/handoff/tech01
drwxrws---+ 4 root  devshare 4 Oct 13 09:22 /srv/git
drwxr-s---+ 3 saeed devshare 4 Oct 19 08:34 /srv/handoff/tech01
```

نتیجه: `/srv/handoff/sec01` وجود ندارد.

### وضعیت mirror مخزن

```
$ git -C /srv/git/atlas-platform.git log --oneline -1
a3bd20b3 docs(smart-org): ثبت نتیجهٔ کارت ۱۵ + تصمیم ترتیب سعید (با واسطهٔ PMO-M1)

$ git -C /home/saeed/projects/atlas-platform log --oneline -1 HEAD
20779f05 feat(etebar): identity verification server (phase 4)
```

نتیجه: mirror روی `a3bd20b3`، شاخه‌ی `main` روی `20779f05` — **mirror چندین کامیت کهنه است.**

### پورت‌های فعال

```
$ ss -ltn | grep -E "403[0-9]"
LISTEN 0  511  127.0.0.1:4033  0.0.0.0:*
LISTEN 0  511  172.17.0.1:4030  0.0.0.0:*
LISTEN 0  511  172.17.0.1:4031  0.0.0.0:*
LISTEN 0  511  172.17.0.1:4032  0.0.0.0:*
```

`4034` و `4035` آزادند — تأیید شد.

### `/etc/dev-localport-guard.conf`

```
# بازه‌ی پورت loopback  uid مجاز (به‌علاوه‌ی root) — dev-agent-chrome.sh
9222:9229 1000
9230:9239 1001
3019:3019 1000 panel
4033:4033 1000 session-console
```

دو خط آخر را CORE-M22 (۱۴۰۵/۰۷/۲۳) اضافه کرد. `4034` و `4035` هنوز در این فایل
نیستند — کارمند runner بالا بیاید قبل از اضافه‌شدنشان.

### دسترسی به Gitea

```
$ timeout 20 git ls-remote ssh://git@paayegah.ir:2223/… HEAD
(timeout — خروجی نداشت)
```

نتیجه: **dev به `paayegah.ir:2223` دسترسی ندارد** — تأیید شد (B4). تا رفع این مشکل
remote ی کارمند `shared` (همان `/srv/git/atlas-platform.git`) می‌ماند. رفع آن
موازی است و بلاک‌کننده نیست (کارت ۳۷).

### حساب Claude ی tech01

`~tech01/.claude` مود `0700` دارد و از این کارمند قابل سنجش نبود. طبق CORE-M22
(۱۴۰۵/۰۷/۲۳، سرور دفتر): حساب **redman** (`CLAUDE_CONFIG_DIR=/home/saeed/.claude-redman`)
— همان ایستگاه دومی که قبلاً در `scripts/start-stations.sh` ثبت شده. ایستگاه چهارمی
به استخر اضافه نمی‌شود.

---

## ۲. چه می‌خواهیم و چرا

**پیش‌نیاز هارد:** خواسته‌ی ۷ (قاعده‌ی خروجی per-uid) پیش از روشن‌کردن `WebFetch`
در runner باید اجرا شده باشد — در غیر این صورت runner با `fail()` بالا نمی‌آید.

| # | خواسته | دلیل | چطور تأیید می‌شود |
|---|---|---|---|
| ۱ | کاربر `sec01` بساز: گروه خودش + `devshare`؛ **بی** `docker`؛ **بی** `sudo`؛ خانه `0700` | منشی/`emp02` کاربر لینوکس ندارد | `id sec01` (groups: `sec01`, `devshare`); `sudo -l -U sec01` (خروجی خالی) |
| ۲ | `sudo -l -U tech01` و `sudo -l -U sec01` هر دو خالی هستند | ما بی رمز نتوانستیم بسنجیم؛ «بی sudo» فعلاً از نبود عضویت در گروه `sudo` استنباط شده | خروجی `sudo -l -U tech01` و `sudo -l -U sec01` (هر دو بی هیچ `NOPASSWD` یا `ALL`) |
| ۳ | کلون از `/srv/git/atlas-platform.git` در `/srv/claude/<user>/atlas-platform` برای هر کارمند (`tech01`، `sec01`)؛ مالکیت همان کاربر؛ **بی هیچ `.env*`** | `cwd` ی پروفایل `readonly` — کلون تازه از mirror داخلی هیچ `.env` ندارد چون gitignore است | `ls -la /srv/claude/tech01/atlas-platform/.env* 2>&1` (خطای «not found»); `stat -c "%U" /srv/claude/tech01/atlas-platform` (خروجی `tech01`) |
| ۴ | sync ی ساعتی `/srv/git/atlas-platform.git` از `main` + pull ی کلون هر کارمند | mirror امروز چندین کامیت کهنه است (`a3bd20b3` در برابر `20779f05`) — کارمند روی کد قدیمی کار می‌کند بی اینکه بفهمد | یک ساعت بعد از راه‌اندازی: `git -C /srv/git/atlas-platform.git log --oneline -1` باید جدیدتر از `a3bd20b3` باشد |
| ۵ | یک instance ی `claude-runner` به‌ازای هر کارمند با این مشخصات: `User=<tech0X>`؛ `WorkingDirectory=/srv/claude/<tech0X>/atlas-platform`؛ `CLAUDE_RUNNER_PROFILE=readonly`؛ `CLAUDE_CONFIG_DIR=/home/<tech0X>/.claude`؛ پورت `4034` (tech01) و `4035` (sec01)؛ توکن **مخصوص همان کارمند** | پروفایل `readonly` ی کارت ۳۲ بدون یونیت systemd اجرا نمی‌شود؛ پورت‌های `4034`/`4035` امروز آزاد تأیید شدند | `curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:4034/` ⇒ `401` (بی توکن)؛ `ps -o user= -p $(systemctl show claude-runner-tech01 --property=MainPID --value)` ⇒ `tech01` |
| ۶ | به `/etc/dev-localport-guard.conf` دو خط اضافه کن: `4034:4034 1001` و `4035:4035 1002` — runner ی هر کارمند فقط از uid خودش قابل دسترس باشد | جلوگیری از رسیدن کارمند به runner ی کارمند دیگر | `cat /etc/dev-localport-guard.conf` نشان دهد دو خط جدید وجود دارد؛ سرویس اعمال شود |
| ۷ | 🔴 **گیت — پیش از روشن‌کردن WebFetch:** قاعده‌ی خروجی per-uid برای uid کارمند — رد بسته‌هایی که مقصدشان `10.0.0.0/8`، `172.16.0.0/12`، `192.168.0.0/16`، `169.254.169.254`، یا loopback است | S3: `WebFetch` ی runner کارمند نباید به API پروکسمکس روی `:8006` یا هر IP شبکه‌ی داخلی برسد. runner تا استقرار این قاعده بالا نمی‌آید (`CLAUDE_RUNNER_EGRESS_GUARDED` بی آن `fail()` می‌کند) | `iptables -L OUTPUT -v --line-numbers` رد uid کارمند به `192.168.0.0/16` را نشان بدهد؛ یک `curl` ی تست با `su -s /bin/sh tech01 -c "curl -m3 192.168.2.10"` باید timeout/reject بدهد |
| ۸ | رد بسته‌های **محلی** (OUTPUT) از uid≠1000 به `172.17.0.1:4030-4032` با `iptables -m owner --uid-owner` | S5: جلوگیری از رسیدن uid کارمند به runner های مالک (saeed). **⚠️ مهم: این قاعده ترافیک کانتینرها را نمی‌گیرد** — بسته‌هایی که از bridge (`docker0`) می‌آیند از chain ی OUTPUT رد نمی‌شوند. پس کل پورت بسته نشود وگرنه درگاه ai-print قطع می‌شود | `iptables -L OUTPUT -v` قاعده‌ی `--uid-owner` به `172.17.0.1:4030-4032` را نشان بدهد؛ `curl` ی تست از uid 1001 به آن پورت‌ها reject بشود؛ درگاه (`curl -s -o /dev/null -w "%{http_code}" http://host.docker.internal:4030/` از داخل container) همچنان `401` برگرداند (نه `connection refused` — runner جواب می‌دهد) |
| ۹ | دسترسی شبکه‌ای dev به Gitea (`ssh://git@paayegah.ir:2223`) — یا تأیید کتبی که نمی‌شود. **فعلاً سنجیده شد: timeout** — علت مشخص نیست (CDN آروان SSH را رد نمی‌کند؛ احتمالاً تونل WireGuard لازم است) | B4؛ تا رفع آن remote ی کارمند `shared` می‌ماند (کلون از `/srv/git/atlas-platform.git`). موازی است و بلاک‌کننده نیست | `timeout 10 git ls-remote ssh://git@paayegah.ir:2223/Mr.Zeynali/atlas-platform.git HEAD` ⇒ موفق یا تأیید کتبی timeout |

> **یادداشت خواسته‌ی ۹:** `StaffAiAccess` در دیتابیس فقط برای **مسیر ۱** (Claude Code،
> ایستگاه `pool` یا ایستگاه Claude) است — کارت‌های ۴۳ و ۴۴ این قاعده را بسته‌اند.
> مسیرهای ۲/۳ (Ollama، آینده) این جدول را نمی‌خوانند. ربطی به این خواسته ندارد ولی
> سند می‌کنیم تا سرور دفتر بداند.

---

## ۳. آنچه کار ما نیست

- **ساخت کاربر لینوکس** (`sec01`) — کار «مدیر — سرور دفتر» است.
- **ساخت یونیت systemd** برای runner — کار «مدیر — سرور دفتر» است.
- **ساخت یا تغییر قاعده‌ی شبکه** (iptables، nft) — کار «مدیر — سرور دفتر» است.
- **هر چیزی روی میزبان Proxmox** — کار هیچ‌کس در این pack نیست.
- **تغییر `config.js` ی runner** — این pack به آن دست نمی‌زند (کارت ۳۲ صریحاً ممنوع کرده است).
- **تغییر سیاست سشن CLI ی خودِ `tech01`** — جواب سعید B2: «فقط خواندن» فقط مسیر پنل است؛ کار ETB-M1 است نه اینجا.
- **Production** — هر چیزی در این سند مختص `dev` است.
- **پیام بیرونی** — این کارت پیامی به هیچ session ای ارسال نمی‌کند.

---

## ۴. ترتیب اجرا

**۷ اول** — قاعده‌ی خروجی per-uid را قبل از هر چیز دیگر بساز. runner بی آن راه نمی‌افتد.

بعد:
- **۱، ۳، ۵** — ساخت کاربر + کلون + یونیت runner. این سه پیش از باز کردن دسترسی باید تمام باشند.
- **۸** — قاعده‌ی حفاظت پورت مالک. پیش از اولین استفاده‌ی واقعی.
- **۶** — خطوط localport-guard برای پورت‌های کارمند. پیش از اولین استفاده.
- **۴** — sync ی ساعتی mirror. پیش از اولین استفاده.
- **۲** — تأیید `sudo -l`. موازی با بقیه.
- **۹** — بررسی Gitea. موازی، بی‌بلاک — تا رفع آن remote ی `shared` کار می‌کند.
