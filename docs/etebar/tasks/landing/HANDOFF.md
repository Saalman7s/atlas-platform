# HANDOFF — ETB-M2 → ETB-M3 (۱۴۰۵/۰۷/۲۸)

> نوشته‌ی ETB-M2 از وضعیت زنده، در سقف ۲۰۰k. بخش‌های پایین‌تر (ETB-M1) سابقه‌اند.

## انجام‌شده (ETB-M2)

کارت ۲ = `95c435f1`·`1f2f4c10` (کارگر ETB-M1) · کارت ۴ verify با Playwright ✅ · کارت ۵ = `e0736633` (FAQ باز پس از hydration، lint ورود، `callbackUrl` برای deep link داشبورد) · PACK `3bf9ac6b`. اسکرین‌شات dev به سعید رفت.
سشن‌ها به دستور سعید redman ⇒ zeynali منتقل شدند (کارتابل PMO `d070323`).

## تصمیم سعید (نقل، از راه PMO-M13؛ پیام انسانی در سشن PMO `e634a20d` ساعت 17:20Z ی ۰۷/۲۷ سنجیده شد)

«تعاونی گاز را هم پیاده کنه حتما روی production تغییرات جدید را» ⇒ **deploy لندینگ تأیید شد.** سپس «به محض باز شدن لیمیت ادامه بدن».
**فقط deploy کد.** nginx نام‌های قدیمی، آرشیو وردپرس و زیبال در این تأیید نیستند — دست نزن.
پنج پرسش محتوایی بی‌جواب (کارمزد صدور ۵۰ هزار، تاریخ مجمع، «وب‌سایت رسمی با اخبار»، ناسازگاری اطلاعیه ۱/۳): متن همان‌طور deploy شود؛ فهرست به PMO.

> ✅ **ETB-M3 (۱۴۰۵/۰۷/۲۸): deploy انجام و سنجیده شد** — جزئیات و دستور برگشت در ردیف deploy ی `PACK.md`. بخش زیر سابقه است؛ دوباره اجرا نکن.

## کار اول جانشین: deploy — هیچ قدم برگشت‌ناپذیری هنوز برداشته نشده

**🔴 `scripts/deploy/deploy-onprem-remote.sh etebar` را اجرا نکن** — پروفایلش کهنه است: `/home/atlas/projects/atlas-platform` روی سرور وجود ندارد.

واقعیت سرور (سنجیده ۱۴۰۵/۰۷/۲۸):
- **ssh:** مسیرهای تونل (`10.0.0.5`، `10.0.0.12`) از dev جواب نمی‌دهند. راه کارکننده: پورت عمومی، با کلید میزبان همان `[192.168.100.70]:2082` ی known_hosts (ECDSA `SHA256:YuUYZI/3…` — مطابقت سنجیده شد):
  ```
  Host tavonigas-remote
    HostName 188.210.79.208
    Port 2082
    User atlas
    HostKeyAlias [192.168.100.70]:2082
    HostKeyAlgorithms ecdsa-sha2-nistp256
    IdentityFile ~/.ssh/claude_agent_ed25519
  ```
  (در یک `-F` موقت بگذار، `~/.ssh/config` را عوض نکن.) کاربر `atlas` عضو docker است و `sudo -n` دارد.
- **production:** `/opt/atlas-stack` (مال root؛ `docker-compose.yml` + `docker-compose.override.yml` + `.env`، فقط با `sudo docker compose`). سرویس `etebar` ⇒ `image: atlas/etebar:local`، پورت `127.0.0.1:3012`. ایمیج فعلی `f3b493b4ba43` (build ۲۰۲۶-۰۹-۲۶)؛ کانتینر ۱۰-۱۷ با env تازه ری‌استارت شد. **سورسی روی سرور نیست** ⇒ build همان‌جا ممکن نیست.
- منابع: ۴ هسته، بار ۰٫۲، ۳۴G دیسک آزاد. هم‌خانه‌ها: bazaar، postgres، redis، minio.
- **migration:** از ۰۹-۲۶ هیچ کامیتی در `packages/core/database/prisma/etebar` نیست (سنجیده) ⇒ deploy بی migration.

مسیر پیشنهادی (الگو: `scripts/deploy/deploy-bazaar-onprem.sh`):
1. build روی dev: `docker build -f docker/prod/Dockerfile --build-arg APP_NAME=etebar` با رجیستری‌های در دسترس dev (پیش‌فرض‌ها `localhost:5001` و nexus روی `host.docker.internal:8081`ند — بسنج روی dev چه هست، Nexus در LXC 102) ⇒ `atlas/etebar:local`.
2. سرعت لینک را با یک فایل ۲۰ مگ بسنج؛ بعد `docker save | gzip | ssh tavonigas-remote 'gunzip | docker load'` (ایمیج قبلی ~۶۶۰M).
3. **پیش از load:** روی سرور `docker tag atlas/etebar:local atlas/etebar:rollback-14050728` + کپی `/opt/atlas-stack/{docker-compose*.yml,.env}` به `backup/`.
4. `cd /opt/atlas-stack && sudo docker compose up -d --no-build --force-recreate etebar` (scope شده، بی `--remove-orphans`). StartedAt بقیه‌ی کانتینرها را قبل/بعد مقایسه کن.
5. **برگشت:** `docker tag atlas/etebar:rollback-14050728 atlas/etebar:local` + همان `up` بالا.
6. سنجش بیرونی: `curl -H 'Host: tavonigas.ir' http://127.0.0.1:3012/` روی سرور؛ از بیرون مرورگر (آروان صفحه‌ی چالش می‌دهد)؛ `/login`، `/dashboard/my-shares` ⇒ `/login?callbackUrl=…`؛ موبایل ۳۷۵ با Playwright روی dev.
7. پایان: گزارش کوتاه به PMO (آدرس با `role_addr.py PMO`)، ردیف PACK، `ledger.sh add-session`.

کار باز بعدی همان بند ۴ و ۵ ی «کار باز» ی ETB-M1 در پایین (منتظر سعید / کارت chore ارجاع‌های `etebar.tavonigas.ir`).

---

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
