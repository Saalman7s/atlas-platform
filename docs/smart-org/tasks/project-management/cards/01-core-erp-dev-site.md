# کارت ۱ — سایت dev ی ERPNext روی CT 100 + بکاپ prod + کاربر `atlas-provisioner`

> **گیرنده: CORE (مدیر — سرور دفتر)** · نویسنده: SMO-M41 · ۱۴۰۵/۰۸/۲۰ · از راه PMO-M37
> برنامه‌ی مادر: `docs/smart-org/tasks/project-management/PLAN.md` (§۳، §۵ کارت ۱). تأیید سعید: ۱۴۰۵/۰۸/۲۰ هر ۴ پرسش «بله»
> (dev = سایت دوم روی همان bench ی CT 100، prod = همان `erp.aatilis.ir`، کار سمت CT 100 با CORE پس از بکاپ).
> **مرز:** این کارت فقط سایت **dev** می‌سازد. روی سایت `erp.aatilis.ir` هیچ نوشتنی جز `bench backup` نیست —
> نه Custom Field، نه کاربر، نه migrate، نه تغییر nginx که مسیر prod را عوض کند. prod در کارت ۱۱ و با تأیید دوباره‌ی سعید.

## زمینه (برای خواننده‌ی بی‌سابقه)

- ERPNext `erpnext-full:v16` (ایمیج دست‌ساز سعید، **pull‌شدنی نیست** — هیچ `docker compose pull`/`build` روی آن) روی
  CT 100 `svc`، `192.168.2.9:8084`، compose در `/srv/standby/personal/compose/docker-compose.erpnext.yml`، سایت `erp.aatilis.ir`.
  رانبوک: `aatilis_ops/اسناد/فنی/سرور دفتر/docs/02-services/svc-گیتیا-و-erpnext.md`.
- smart-org (پنل سازمان هوشمند، dev روی 3019 در CT 103) قرار است Project/Task/Timesheet را **فقط از REST ی ERPNext** بخواند/بنویسد.
  هیچ اپ Frappe ی سفارشی نصب نمی‌شود؛ Custom Field ها بعداً با اسکریپت idempotent ی `scripts/erpnext/provision.mjs` (کارت ۲، SMO) ساخته
  می‌شوند و این کارت فقط یکی را برای دود‌سنجی می‌سازد.
- ریسک شناخته: ۵۰۲ پس از بوت (`erpnext-502-watch`، HANDOFF سرور دفتر §۶ه). به آن دست نزن.

## گام‌ها

### ۰. سنجش پیش از کار (ثبت در گزارش)
```bash
pct exec 100 -- free -m
pct exec 100 -- docker stats --no-stream --format '{{.Name}} {{.MemUsage}}'
pct exec 100 -- docker compose -f /srv/standby/personal/compose/docker-compose.erpnext.yml ps
```
اگر مصرف CT 100 همین الان > ۶G است ⇒ **بایست** و به PMO گزارش بده (PLAN §۶).

### ۱. بکاپ — پیش از هر تغییر
```bash
# بکاپ bench سایت prod (با فایل‌ها)
pct exec 100 -- docker compose -f /srv/standby/personal/compose/docker-compose.erpnext.yml \
  exec backend bench --site erp.aatilis.ir backup --with-files
# snapshot ی ZFS هر دو دیسک CT 100
zfs snapshot rpool/data/subvol-100-disk-0@pre-erp-dev-14050820
zfs snapshot rpool/data/subvol-100-disk-1@pre-erp-dev-14050820
zfs list -t snapshot | grep pre-erp-dev
```
(نام pool/dataset را با `zfs list | grep subvol-100` بسنج؛ اگر فرق دارد همان را بگذار.) مسیر فایل‌های بکاپ
(`sites/erp.aatilis.ir/private/backups/…`) و نام snapshot ها در گزارش.

### ۲. ساخت سایت dev
```bash
C="docker compose -f /srv/standby/personal/compose/docker-compose.erpnext.yml exec backend"
pct exec 100 -- $C bench new-site erp-dev.aatilis.local \
  --mariadb-user-host-login-scope='%' \
  --db-root-password "<رمز root ی MariaDB از همان compose/env — در گزارش ننویس>" \
  --admin-password "<رمز تازه‌ی ≥۲۰ کاراکتر — فقط در فایل secret پایین>" \
  --install-app erpnext
pct exec 100 -- $C bench --site erp-dev.aatilis.local list-apps
```
- **فقط** `erpnext` (و `frappe`) نصب شود — نه ۸ اپ دیگر ایمیج؛ HRMS اگر در ایمیج هست و Employee/Timesheet را لازم دارد، نصبش
  مجاز است (ماژول Projects و Timesheet جزو خود erpnext است؛ تصمیم با تو، در گزارش بنویس).
- `bench use` را **اجرا نکن** (سایت پیش‌فرض باید `erp.aatilis.ir` بماند).
- راه‌اندازی اولیه (setup wizard) را بی‌رابط تمام کن: Company «آتیلیس-dev»، ارز IRR، کشور Iran، زبان fa —
  مثلاً `bench --site erp-dev.aatilis.local execute frappe.desk.page.setup_wizard.setup_wizard.setup_complete --kwargs "{...}"`
  یا هر راه پایدار دیگر. تا wizard تمام نشده REST ی Project/Task خطا می‌دهد.
- چند داده‌ی تست (اختیاری ولی مفید): ۲ Customer، ۱ Project «پروژه‌ی آزمایشی».

### ۳. مسیریابی سایت dev — بی اثر روی prod
> **افزوده‌ی ۱۴۰۵/۰۸/۲۰ (پس از کارت ۳):** `fetch` ی Node هدر `Host` را نمی‌فرستد، پس smart-org نمی‌تواند با Host سایت را انتخاب کند.
> **راه ترجیحی: frontend دوم روی `8085`** (پایین، بند دوم) با `FRAPPE_SITE_NAME_HEADER=erp-dev.aatilis.local`، حتی اگر frontend فعلی `$host` باشد.
> مسیر Host فقط برای `curl` دستی می‌ماند.

اول ببین `frontend` چطور سایت را انتخاب می‌کند (`FRAPPE_SITE_NAME_HEADER` در compose/env):
- اگر `$host` است ⇒ کافی است؛ تست با `-H 'Host: erp-dev.aatilis.local'`.
- اگر ثابت روی `erp.aatilis.ir` است ⇒ **آن را عوض نکن** (درخواست‌های prod از proxy ی ابری ممکن است Host دیگری داشته باشند).
  به‌جایش یک frontend دوم در **فایل override ی جدا** (`docker-compose.erpnext-dev.yml` کنار همان، فایل اصلی دست نخورد) روی پورت
  **`8085`** با `FRAPPE_SITE_NAME_HEADER=erp-dev.aatilis.local` و همان backend/websocket بالا بیاور.

در گزارش دقیق بنویس smart-org با کدام **URL پایه + Host** به dev برسد (یکی از این دو):
`http://192.168.2.9:8084` + `Host: erp-dev.aatilis.local` — یا — `http://192.168.2.9:8085` بی Host.

### ۴. کاربر `atlas-provisioner` (فقط روی dev)
- User `atlas-provisioner@aatilis.local`، `user_type = System User`، نقش‌ها: `System Manager`, `Projects Manager`
  (ساخت User/Custom Field/Webhook/Role از REST را لازم دارد)، بی ورود رمزی (رمز تصادفی، دور ریخته).
- جفت کلید API: `frappe.core.doctype.user.user.generate_keys` (یا دکمه‌ی Desk). Frappe کلید ۱۵ کاراکتری می‌سازد — این استثنای
  قاعده‌ی «≥۳۲» ی AGENTS.md است چون طول را خود Frappe تعیین می‌کند؛ عادی است.

### ۵. یک Custom Field دودسنج (فقط روی dev)
روی DocType `Task`: `fieldname = atlas_session_code`، `label = کد نوبت`، `fieldtype = Data`، `insert_after = subject`،
`in_standard_filter = 1`، `in_list_view = 0`. (اسکریپت کارت ۲ بقیه را می‌سازد و این یکی را «موجود» می‌شمارد.)
```bash
curl -s -H "Authorization: token <key>:<secret>" [-H 'Host: erp-dev.aatilis.local'] \
  '<base>/api/resource/Custom Field?filters=[["fieldname","like","atlas_%"]]'
```
⇒ یک ردیف `Task-atlas_session_code`.

### ۶. رسیدن از CT 103
از داخل CT 103 (همان‌جا که `atlas-smart-org-dev` اجرا می‌شود) هر دو را بزن:
```bash
curl -s <base>/api/method/ping [-H 'Host: erp-dev.aatilis.local']          # ⇒ {"message":"pong"}
curl -s -H "Authorization: token <key>:<secret>" [Host…] <base>/api/method/frappe.auth.get_logged_user
# ⇒ {"message":"atlas-provisioner@aatilis.local"}
```
و برعکس (برای Webhook ی کارت ۹): از کانتینر `backend` ی CT 100، `curl -s -o /dev/null -w '%{http_code}' http://<IP ی CT 103>:3019/`
⇒ هر کدی جز timeout/refused. اگر نرسید، فقط گزارش کن (کارت ۹ دیرتر است).

### ۷. سنجش پس از کار
همان سه فرمان گام ۰. **شرط پذیرش: افزایش رم CT 100 < ۴۰۰M.**

### ۸. تحویل secret ها — نه در پیام، نه در مخزن
فایل `/home/saeed/projects/atlas-platform/apps/smart-org/.env.local` روی CT 103 (gitignored؛ اگر هست، **فقط این خط‌ها را اضافه/جایگزین کن**،
بقیه دست نخورد؛ مالک `saeed`، `chmod 600`):
```
ERPNEXT_DEV_BASE_URL=http://192.168.2.9:8085        # CORE-M71: frontend دوم
ERPNEXT_DEV_HOST=erp-dev.aatilis.local              # اگر مسیر 8085 است، خالی
ERPNEXT_PROVISIONER_KEY=<api_key>
ERPNEXT_PROVISIONER_SECRET=<api_secret>
```
رمز Administrator ی سایت dev در انبار secret ی معمول خودت (همان‌جا که رمزهای CT 100 هست)، نه این فایل.

## پذیرش (همه در گزارش)
1. `curl …/api/method/ping` (با Host درست) از CT 103 ⇒ `{"message":"pong"}`.
2. `get_logged_user` با کلید provisioner ⇒ `atlas-provisioner@aatilis.local`.
3. `Custom Field` با `atlas_%` روی dev ⇒ ۱ ردیف؛ روی `erp.aatilis.ir` ⇒ ۰ ردیف (prod دست نخورده).
4. `free -m` و `docker stats` پیش/پس؛ افزایش < ۴۰۰M.
5. مسیر بکاپ bench و نام دو snapshot ی ZFS.
6. `https://erp.aatilis.ir` (یا `192.168.2.9:8084` با Host prod) همچنان `200` روی `/api/method/ping`.

## گزارش به
PMO (PMO-M37) ⇒ مدیر سازمان هوشمند (SMO-M41 یا جانشین). فقط: URL پایه + Host، پذیرش ۱–۶، تصمیم HRMS، و این‌که `.env.local` نوشته شد.
بعد از آن موج الف ی SMO (کارت ۲ provision.mjs، ۳ `@atlas/erpnext`، ۴ Prisma) روی dev سنجیده می‌شود.

## برگشت (اگر چیزی خراب شد)
`bench drop-site erp-dev.aatilis.local --archived-sites-path …` و پاک کردن override ی 8085؛ در بدترین حالت
`zfs rollback rpool/data/subvol-100-disk-0@pre-erp-dev-14050820` (CT 100 خاموش، گیتیا هم برمی‌گردد — با سعید).
