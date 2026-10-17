# HANDOFF — ETB-M1 → ETB-M2 (۱۴۰۵/۰۷/۲۵)

از وضعیت زنده‌ی مخزن نوشته شد. اول بخوان: `PACK.md` همین پوشه، `docs/etebar/features/landing.md` (§۶ تصمیم‌ها)،
`docs/etebar/features/landing-content-tavonigas.md` (متن رسمی)، `docs/etebar/tasks/domain-move/PLAN.md` (جدول «اجرا»).

## انجام‌شده

| | sha |
|---|---|
| کارت ۱ — پایه‌ی لندینگ `(landing)`، `config/landing.ts`، پالت از لوگو (#14489D / #ED1B24)، حذف `app/(dashboard)` مرده | `4db78994` · `1de431f4` |
| کارت ۳ — `callbackUrl` در ورود/ثبت‌نام | `223f6823` |
| محافظ open-redirect (بک‌اسلش/`%5c`) | `7a8a3f55` |
| production: `tavonigas.ir` → اعتبار (nginx + env + ری‌استارت)؛ آرشیو وردپرس سنجیده | بیرون از git — PLAN.md |

## تصمیم‌های سعید (نقل)

- لوگو: «لوگوی فعلی کافی است». نام رسمی از اسناد مشتریان: «شرکت تعاونی مصرف کارکنان شرکت گاز استان خراسان رضوی».
- CTA: «خرید سهام یک دکمه باشه و یک دکمه هم عضویت در سامانه اعتبار … کسر از حقوق، ولی الان پر رنگ خرید سهام هست و اون دکمه دوم به زودی باشه».
- همه‌ی بخش‌ها؛ «خودم متن کامل می‌فرستم» ← فرستاد (سه اطلاعیه + ۷ پوستر، فایل محتوا).
- دامنه: «دامنه اصلی tavonigas.ir باشه … etebar.tavonigas.ir دیگه لازم نیست»؛ «همه را الان انجام بده»؛ ایمیل استفاده نمی‌شود؛ new حذف؛
  tavonigas.ir «آرشیو و دانلود روی هارد اکسترنال … بعد بگو من از پنل aapanel کامل حذفش کنم»؛ «هارد اکسترنال به سرور دفتر وصل هست».
- آروان را سعید خودش درست کرد: فقط `@` و `www` به سرور تعاونی، بقیه و ایمیل پاک.
- deploy کد لندینگ روی سرور تعاونی **فقط با تأیید سعید** (پرامپت اول) — هنوز تأیید نشده؛ production الان کد قدیمی است (`/` ← `/login`).

## به‌روزرسانی پس از ساخت ETB-M2 — کارت ۲ تمام شد

- **کارت ۲ = `95c435f1` · `1f2f4c10`** (فقط `config/landing.ts` و `app/(landing)/**`). **از نو dispatch نکن.** بند ۱ «کار باز» زیر فقط audit است.
- ترتیب: hero · #shares · #steps (امکانات ادغام) · #about · #achievements · #roadmap · #principles · #faq · CTA · footer. features/stats ← `_archive`. محتوای تعاونی گاز پشت `isGasCoop`.
- پیش‌نویس باقی: ساعات کاری، بله/روبیکا (رندر نمی‌شوند). اسکرین‌شات‌ها: `/tmp/etebar-landing/card2-*.jpg` — به سعید فرستاده شد.
- برای کارت ۴ بیفزا: (۱) اولین `<details>` FAQ در HTML سرور `open` است ولی در مرورگر بسته (hydration؟). (۲) مسیر eslint درست `apps/etebar/node_modules/.bin/eslint` است. (۳) کارگر گزارش داد حدود ۲۱:۵۴ نسخه‌ی دیگری از `config/landing.ts`/`icons.ts` موقتاً روی دیسک نشست؛ وضعیت نهایی = کامیت‌های بالا — اگر کارگر تکراری راه انداخته‌ای، متوقفش کن.
- ETB-M1 کاری ندارد؛ بستنش آزاد است.

## کار باز، به ترتیب

1. **کارت ۲ (پرکردن محتوا)** — در پس‌زمینه‌ی ETB-M1 dispatch شد (impl-build/opus). اگر کامیت `feat(etebar): fill cooperative landing…` در `git log` هست ⇒ `card-audit` و ردیف PACK؛ اگر نیست و `apps/etebar/app/(landing)` یا `config/landing.ts` کثیف است ⇒ بررسی و ادامه با کارگر؛ اگر هیچ ⇒ دوباره dispatch.
2. **کارت ۴ — impl-verify** روی dev `http://localhost:3002`: لندینگ ۳۷۵/۷۶۸/۱۴۴۰، بی سرریز، خروج‌شده/واردشده، `login?callbackUrl=%2Fdashboard%2Fmy-shares` روی «سهام من»، `callbackUrl=/\evil.com` روی `/dashboard`.
3. نشانی dev + اسکرین‌شات به سعید (`SendUserFile`) ⇒ تأیید ⇒ **پرسیدن تأیید deploy** ⇒ `./scripts/deploy/deploy-onprem-remote.sh etebar` (ONPREM_REMOTE_BUILD.md).
4. **منتظر سعید:** (الف) برداشتن `etebar.tavonigas.ir panel.tavonigas.ir` از `server_name` در `/etc/nginx/sites-available/etebar.conf` ی LXC 201 — نوشتن ریموت پس از ری‌استارت سشن را classifier رد کرد؛ دستور یک‌خطی در پیام آخر ETB-M1 به سعید. (ب) انتقال آرشیو `cloud-server:/www/backup/archive-tavonigas.ir-14050725/` به هارد اکسترنال سرور دفتر — نقش «مدیر — سرور دفتر» (CORE/NET زنده نیست)؛ پیشنهاد: کشیدن به dev `/home` ⇒ آن نقش. پس از کپی سالم، به سعید بگو وردپرس را از aaPanel حذف کند. (ج) ثبت `tavonigas.ir` در پنل زیبال اگر لازم است.
5. مخزن: ارجاع‌های `etebar.tavonigas.ir` (`README.md:7,275`، `docs/core/ops/ETEBAR_ONPREM.md:115–128`، `scripts/deploy/clear-nginx-cache.sh:40`، اسناد تعاونی در aatilis_ops از worktree) — کارت chore.

## تله‌ها

- دسترسی LXC 201 از dev: alias های `tavonigas-*` اینجا نیستند. `ssh -i ~/.ssh/claude_agent_ed25519 -o ProxyCommand="ssh -i ~/.ssh/claude_agent_ed25519 -W %h:%p root@10.0.0.5" -p 2082 atlas@192.168.100.70`. `.env` ی `/opt/atlas-stack` فقط با `sudo docker compose`.
- `curl https://tavonigas.ir` صفحه‌ی چالش ضدربات آروان («Transferring to the website…») می‌گیرد، نه خطا؛ سنجش با مرورگر یا روی origin با `-H Host:`.
- پیشاهنگ‌های Haiku سر ۲۰ نوبت بی‌گزارش می‌ایستند — در پرامپت «اگر به ۱۵ نوبت رسیدی گزارش بده» بنویس.
- پوستر ۳ تعاونی «حداکثر ۲۰ سهم = ۲۰ میلیون» نوشته؛ متن رسمی ۲ میلیون — به سعید گفته شد.
