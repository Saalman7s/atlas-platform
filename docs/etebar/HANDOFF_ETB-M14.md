# HANDOFF — ETB-M14: deploy هشتم انجام شد؛ مشکل آروان باز است (۱۴۰۵/۰۸/۱۴)

> production روی `f1c0631c` (deploy هشتم). main = `7d7d1856` (ادغام etb-m11-fixes). worktree و شاخه‌ی etb-m11 حذف شدند. push نشد.
> دسترسی: `ssh -F <cfg> tav` (cfg در HANDOFF_ETB-M11؛ کپی: `~/.claude/jobs/265126f4/tmp/ssh.cfg`).

## deploy هشتم — `f1c0631c` (۱۴۰۵/۰۸/۱۳ ~۱۴:۵۰، تأیید سعید در همین نشست)
| | |
|---|---|
| ایمیج | build روی dev در worktree با `scripts/deploy/turbo-build.sh etebar` ⇒ `docker save \| gzip \| ssh tav docker load` (سرور سورس ندارد؛ «build روی سرور» یعنی همین) |
| بکاپ | `/opt/atlas-stack/backup/etebar-deploy-14050813/etebar_db-pre-etbm14-20261104T1121Z.dump` (۴۸۵K، `600`) |
| برگشت | `docker tag atlas/etebar:rollback-14050813 atlas/etebar:local` + `cd /opt/atlas-stack && sudo -n docker compose up -d --no-build --no-deps --force-recreate etebar` (= `e7358830`). ⚠️ دو migration ی افزایشی (ستون nullable) می‌مانند — بی‌خطر |
| دود | healthy؛ `/` `/login` `/register/personnel/step-1` 200؛ فیش AWAITING_APPROVAL با SUPER_ADMIN ⇒ 200 PNG ۱۰۳KB ۳.۶s، بی session ⇒ 401؛ canonical `https://tavonigas.ir` |
| reconcile | دور ۳۰ ثانیه: ۷ PENDING ⇒ ۷ FAILED (همه `gatewayStatus=-1` واقعی زیبال؛ خطای شبکه FAILED نمی‌کند) + ۷ ردیف `:fee`. دور خالی عمداً لاگ نمی‌دهد |
| build | Dockerfile: `pnpm deploy` ی `/prisma-runtime` nodedir را نمی‌گرفت و هدر Node را از nodejs.org می‌کشید (۳.۶KB/s ⇒ قطع). کارت ETB-M14-01 `f1c0631c`: همان `pnpm-store` و `--store-dir=/pnpm/store` ⇒ بی rebuild. main هم جدا VKL-M9 (گرم‌کردن کش node-gyp) داشت؛ هر دو ادغام شدند و سازگارند |

**دود فیش با session ساختگی:** اسکریپت `$CLAUDE_JOB_DIR/tmp/smoke.sh` ی ETB-M14 (`~/.claude/jobs/e16b5c21/tmp/smoke.sh`): JWE ی next-auth v4 (HKDF + dir/A256GCM) داخل کانتینر با `NEXTAUTH_SECRET` خودش، ۱۰ دقیقه، برای SUPER_ADMIN — راز از سرور بیرون نمی‌آید. `createdById` ی خرید عضو null است؛ join به سازنده جواب نمی‌دهد.

## 🔴 باز — tavonigas.ir: 504، 403 و خطای SSL (گزارش سعید ۱۴۰۵/۰۸/۱۴)
سنجیده‌شده، دوباره نسنج:
- **origin سالم است:** nginx (LXC 201) برای `tavonigas.ir` `www` `etebar.` `panel.` همه 200؛ allowlist آروان (`/etc/nginx/arvan-allow.conf`) دقیقاً با `https://www.arvancloud.ir/fa/ips.txt` یکی است؛ هیچ 403 ی واقعی روی `/login` در لاگ origin نیست (فقط بات‌ها).
- **لبه‌ی آروان `185.143.233.133` (x-sid `2094`) خراب است:** TLS سالم، ولی برای apex بعد از ۱۵ ثانیه **504** (به origin نمی‌رسد). `www` و `http→https` روی همان لبه 301 سالم. لبه‌ی دیگر `185.143.234.133` (x-sid 2026) 200. DNS هر دو را round-robin می‌دهد ⇒ نیمی از کاربران.
- **403 ی سعید روی /login از خود آروان است** (به origin نرسیده) — فایروال/WAF/ضد DDoS آروان، یا صفحه‌ی خطای همان لبه.
- گواهی لبه معتبر (Let's Encrypt تا ۲۰۲۶-۱۲-۲۳)؛ گواهی origin self-signed (`CN=etebar.tavonigas.ir`، عمدی برای پرش آروان). «خطای SSL» احتمالاً اتصال مستقیم به origin بی آروان، یا صفحه‌ی خطای لبه — بازتولید نشد.
- ⇒ **اصلاح فقط در پنل آروان است؛ دسترسی API آروان در هیچ سندی نیست.** کار جانشین: از سعید کلید API یا اسکرین‌شات/`x-request-id` ی 403 بگیر؛ در پنل: فایروال/WAF و DDoS دامنه، تنظیم origin (پروتکل/پورت/IP)، و تیکت به آروان برای PoP 2094.
- جزئی: `/favicon.ico` `/icon.png` `/apple-touch-icon.png` ⇒ 404 (۳۶ بار از صفحه‌ی login) — یک کارت کوچک.

## باز از قبل
1. `ETEBAR_SMS_SHARE_PAID_TEMPLATE_ID` خالی. 2. ۱ خرید AWAITING_APPROVAL. 3. فیش ~۲–۳.۶ ثانیه؛ cache ی PNG برای PAID.
4. لاگ prod: `prisma.personnel.update` ⇒ Unique constraint `(organizationId, mobile)` — بررسی نشد.

## خارج از دامنه (سعید ۱۴۰۵/۰۸/۱۴): BRD-M9 ی sec01
سعید خواست BRD-M9 از zeynali به redman برود. سنجش: ایستگاه پیش‌فرض sec01 (`/home/sec01/.claude`) **همان حساب redman است** ⇒ BRD-M9 `222116b6` از قبل روی redman (blocked)، کپی zeynali stopped. کار ۳۳333.jpg (صفحه ۲) را انجام داد و ساعت ۱۰:۱۷ UTC به سقف ۵ ساعته‌ی redman خورد (ری‌ست ۱۴:۲۰ تهران) ⇒ بعد از آن یک «ادامه بده» لازم دارد. جابه‌جایی لازم نشد.

### اصلاح (سعید: «M9 روی zeynali است، نه redman»)
کنسول sec01 (`/etc/atlas/smart-org-session-console-sec01.env`، پورت 4047) دو ایستگاه دارد: `SESSION_CONSOLE_STATIONS=sec01=/home/sec01/.claude-zeynali,sec01-redman=/home/sec01/.claude`.
پنل BRD-M9 را زیر ایستگاه `sec01` (= zeynali، کپی **stopped**) نشان می‌دهد؛ کپی زنده و به‌روز (کار ۳۳333.jpg، سقف ۵ساعته‌ی redman ۱۰:۱۷ UTC) زیر `sec01-redman` (`~/.claude`، redman) است.
**کار مانده (SMO/PMO):** نگاشت سشن `222116b6` در پنل/state ی کنسول (`/var/lib/smart-org-console/state` یا DB ی پنل) به `sec01-redman`، یا ترتیب ایستگاه‌ها (redman اول) اگر سعید redman را پیش‌فرض sec01 می‌خواهد. بعد از ری‌ست ۱۴:۲۰ تهران یک «ادامه بده» به همان سشن روی redman. کپی zeynali را resume نکن (تاریخچه دوشاخه می‌شود).
**تکمیل (سعید: «پایه‌ی منشی zeynali است؛ وقتی سقفش تمام شد باید برود روی redman، مثل الان»):** جابه‌جایی واقعاً انجام شده (zeynali stopped، redman blocked/زنده با همان sessionId؛ پیام سقف در تاریخچه احتمالاً مال zeynali است که با resume کپی شد). state فایلی در `/var/lib/smart-org-console/` نیست ⇒ پنل همان sessionId را در هر دو ایستگاه می‌بیند و ظاهراً اولی (`sec01` = zeynali، stopped) را نشان می‌دهد. **کارت SMO:** وقتی یک sessionId در چند ایستگاه هست، پنل نسخه‌ی زنده (working/blocked) را نشان دهد و پیام را به همان بفرستد، نه به stopped.
**انجام شد (سعید: «خودت درست کن»، ۱۴۰۵/۰۸/۱۴ ~۱۴:۰۵):** `claude rm` روی کپی zeynali رد شد، چون worktree ی مشترک `brd-m9-catalog` ۲۲ کامیت push‌نشده دارد. به‌جای آن فقط پوشه‌ی ثبت `~sec01/.claude-zeynali/jobs/222116b6` به `~sec01/backup-brd-m9-zeynali-job` منتقل شد (برگشت: `mv` به جای اول). کنسول 4047 حالا فقط `sec01-redman` را می‌دهد (working). transcript و worktree دست نخوردند. SMO-M33 `fee8651b` بی‌کار stop شد. ریشه برای بعد: پنل کپی stopped ی یک sessionId را کنار کپی زنده‌اش در ایستگاه دیگر نشان می‌دهد (`components/layouts/sidebar/sidebar-chats.tsx`) ⇒ در هر جابه‌جایی بین ایستگاه‌ها دوباره رخ می‌دهد.
