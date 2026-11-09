# barbari-demo / demo-1 — تصمیم‌های معماری (BRB-M1، معمار مرحله‌ی ۱)

> سربرگ، جدول مالکیت و ابهام‌ها در [`PACK.md`](./PACK.md). این سند **تصمیم** است،
> نه وضعیت: پس از dispatch عوض نمی‌شود؛ نتیجه در جدول PACK می‌نشیند.


### ت۱ — محل اپ: اپ محصولی تازه `apps/barname`، چندمستأجری از روز اول

«مشتری تازه = tenant، نه اپ» رعایت می‌شود **یک لایه بالاتر**: چیزی که ساخته می‌شود محصول
«مدیریت بارنامه» است (`barname`)، نه اپ این کارفرما. این باربری **tenant یکم** آن است؛ باربری بعدی
یک ردیف `Carrier` می‌شود، نه یک اپ. هیچ اپ موجودی دامنه‌ی حمل‌ونقل ندارد (`bazaar` بازارگاه است،
`etebar` اعتبارات سازمانی) ⇒ میزبانی در اپ موجود هم‌پوشانی داده‌ای‌ای ایجاد می‌کند که توجیه ندارد.
هر کوئری از روز اول `carrierId`-scoped است، حتی وقتی یک ردیف دارد.

### ت۲ — slug سند: `docs/barbari-demo/` (برابر دفتر)، دایرکتوری اپ: `apps/barname`

`scripts/ops/ledger.sh` (خط ۱۰۵) slug را با `docs/<app>/` جفت می‌کند و `apps.tsv` از قبل
`barbari-demo→BRB` دارد و یک ردیف در `sessions.jsonl` به آن ارجاع می‌دهد ⇒ slug دفتر عوض نمی‌شود.
نامتقارنی عمدی و ثبت‌شده: **سند = تعهد این کارفرما، کد = محصول.** فازهای بعدی محصول (بیرون این
قرارداد) زیر `docs/barname/` می‌روند و آن‌وقت ردیف `apps.tsv` اضافه می‌شود — بازنویسی گذشته لازم نیست.

### ت۳ — داده‌ی دمو: declarative زیر `demos/barbari/`، loader عمومی و بی‌نام‌مشتری

```
demos/barbari/demo.json         ← spec: هویت tenant، برندینگ، بازه‌ی تاریخ، حجم، فلگ امکانات، فرمول تسویه
demos/barbari/data/cities.json  ← ~۳۰ شهر + دفتر مرکزی تهران (کد پیشوند شعبه)
demos/barbari/data/users.json   ← ۲ کاربر هر شهر + ۱۲ کاربر دفتر مرکزی، نقش‌ها، لاگین fixture
demos/barbari/data/pools.json   ← استخر نام فارسی فرستنده/گیرنده، شرح بار، الگوی شماره ۰۹۱۲۰۰۰xxxx
packages/core/database/prisma/barname/seed-demo.ts  ← loader
```

قاعده‌ی سخت: **loader هیچ رشته‌ی مخصوص این مشتری ندارد** — نه نام شهر، نه نام شخص، نه عدد حجم؛
همه از `demos/<slug>/`. مسیر spec با `DEMO_SPEC_DIR` (پیش‌فرض `demos/barbari`) عوض می‌شود.
دلیل: دموساز (demo-studio) که ساخته می‌شود باید همین پوشه را **بی تغییر کد** بخواند و بعد از
قرارداد به tenant جدا promote کند. loader فعلاً در `prisma/barname/` می‌ماند (الگوی موجود
`db:seed:demo:smart-org` / `db:seed:demo:vakil-yar`)؛ انتقالش به core کار دموساز است، نه این فاز
— انتزاع زودهنگام نمی‌سازیم.

### ت۴ — چه چیزی core، چه چیزی اپ

| چیز | کجا | دلیل |
|---|---|---|
| **امضای روی صفحه** (`SignaturePad`) | **core**: `packages/core/ui/components/ui/signature-pad.tsx` | کامپوننت بی منطق تجاری ⇒ قانون ۰ `AGENT_TEMPLATE` آن را الزاماً core می‌کند. رشته‌ها انگلیسی + `useTranslation` (قانون ۱۳)، `dir` هاردکد نشود (قانون ۱۲) |
| صندوق پیامک ساختگی (`SmsMessage`) | **اپ** | مدل Prisma لازم دارد و `@atlas/sms` دسترسی DB ندارد؛ wrapper اپ می‌نویسد، `devMode` را از core مصرف می‌کند |
| صفحه‌ی پیگیری عمومی | **اپ** | مسیر + برندینگ tenant، نه کامپوننت عمومی |
| صف آفلاین / PWA | **اپ (demo-1)** | هیچ اپ اطلس امروز ندارد (سنجیده: هیچ service-worker/IndexedDB/workbox در `apps/**` و `packages/**` نیست). طراحی واقعی تعهد روز ۹۰ است؛ core-سازی پیش از یک پیاده‌سازی کارکرده انتزاع کور است |
| فرمول تسویه | **اپ** (`lib/server/settlement.ts`) | قاعده‌ی تجاری یک محصول |
| `formatCurrency` | **اپ** (`lib/utils.ts`، کپی از `apps/etebar/lib/utils.ts:8`) | عمومی است و جایش core است، ولی promote کردنش `etebar`+`bazaar` را دست می‌زند = دامنه‌ی دیگری (قاعده‌ی ۳ §۱) ⇒ **تحویل به CORE** در «ابهام‌ها» ردیف ا۵ |

### ت۵ — مرجع کپی: `apps/etebar` اسکلت، با مرجع نقطه‌به‌نقطه در جدول §۲

سنجیده: `etebar` تازه‌ترین است (آخرین کامیت ۲۰۲۶-۱۱-۰۹) و بیشترین مصرف core را دارد
(`@atlas/auth @atlas/database @atlas/excel-import @atlas/persian-date @atlas/print @atlas/s3 @atlas/sms @atlas/ui`)
— دقیقاً همان مجموعه‌ای که `barname` لازم دارد. `shaback` (۰۹-۳۰) فقط `ui`+`persian-date` دارد،
`payroll` (۰۹-۲۳) سبک است ولی auth ی کمینه‌اش بهترین مرجع است، `bazaar` چندمستأجری است و
مرجع `add-tenant`/export، `vakil-yar` مرجع چاپ. **تم مشترک:** هیچ اپ CSS مترونیک را fork نکرده —
منبع تم `packages/core/ui/styles/**` + `@atlas/ui` است و فونت/رنگ از `apps/etebar/app/globals.css`
و `apps/etebar/config/settings.config.ts` می‌آید. اختلاف هر اپ با `@atlas/ui` ⇒ معیار
`vendor/metronic/metronic-tailwind-react-{demos,concepts,starter-kit}` (قانون ۱۱).

### ت۶ — dev: سرویس `barname`، پورت میزبان **۳۰۱۷**

- سرویس تازه در `docker-compose.dev.yml`، **کپی بلوک `etebar` (خط ۳۳–۸۵)** چون همان نیازها را دارد
  (`db`/`redis`/`minio` + موتور Prisma)؛ بلوک `shaback` (۷۴۶–۷۸۴) بی DB است و مرجع غلط است.
- `docker/dev/Dockerfile` **عوض نمی‌شود** — خودش می‌گوید «برای هر app جدید فقط همین Dockerfile، بدون تغییر»،
  فقط `args: APP_NAME: barname`.
- پورت: ۳۰۱۷ آزاد است — سنجیده: در هیچ `docker-compose*.yml` و هیچ اسکریپت/سند مخزن نیست و روی میزبان
  listen نیست. (مشغول: ۳۰۰۲ etebar، ۳۰۰۳ payroll، ۳۰۰۴ ai-print، ۳۰۰۵ aatilis-panel، ۳۰۰۶ mizban،
  ۳۰۰۷ bazaar، ۳۰۰۹ vakil-yar، ۳۰۱۱ kalapix، ۳۰۱۵ shaback، ۳۰۱۶/۳۰۱۸/۳۰۲۰ در prod/onprem،
  ۳۰۱۹ و ۳۰۲۹ smart-org زنده.)
- `core`/`db`/`redis`/`minio` همیشه‌روشن‌اند و **خاموش/ری‌استارت نمی‌شوند**؛ بالا آوردن فقط
  `docker compose -f docker-compose.dev.yml up -d barname`.
- 🔴 **سه چیزی که مبدأ دارد و مقصد ندارد** (هر سه باید در کارت ۱ بیاید، وگرنه نشست بعدی بلاک است):
  1. `barname_db` وجود ندارد و `docker/postgres/init-databases.sh` **فقط روی volume خالی** اجرا می‌شود
     (`postgres_dev_data` از قبل پر است) ⇒ هم ردیف را به اسکریپت اضافه کن، هم دستی بساز:
     `docker exec atlas-postgres-dev psql -U atlas -c "CREATE DATABASE barname_db"`.
  2. `BARNAME_DATABASE_URL` در `.env.development` (و `.env.development.example`) نیست.
     `.env.development` در git نیست ⇒ کارت فقط `.example` را کامیت می‌کند و مقدار واقعی را ست می‌کند.
  3. پکیج تازه‌ی workspace ⇒ **`pnpm install` روی میزبان** لازم است تا symlink های `apps/barname` در
     `node_modules` ریشه بیاید. pnpm داخل `atlas-*-dev` ممنوع است (کانتینر `node_modules` ریشه را mount می‌کند).
- `dev-ctl` این اپ را نمی‌شناسد و **در این مخزن نیست**: `/home/saeed/.local/bin/dev-ctl`، خط ۵
  (`declare -A K=( [vakil-yar]=… [etebar]=… [kalapix]=… )`)، untracked. پیکربندی میزبان = دامنه‌ی CORE
  ⇒ **کارت BRB نمی‌شود**؛ ردیف ا۱ «ابهام‌ها».

### ت۷ — آدرس بیرونی: **نه**

سنجیده: در مخزن هیچ زیرساخت آدرس بیرونی dev نیست (نه cloudflared، نه ngrok، نه traefik، نه vhost ی
dev؛ تنها نمونه‌ها bind روی `127.0.0.1` در `docker-compose.prod.yml` و یک کامنت `ssh -L` در
`docker-compose.etebar-onprem.yml:132` است). الگوی خانه برای جلسه‌ی دمو همان است که smart-org
استفاده کرد: IP شبکه‌ی دفتر — `http://192.168.2.11:3017` (`docs/smart-org/testing/flows/demo-readiness.json`).
بند ۳-۱ قرارداد هم «سرور توسعه‌ی شرکت» را کافی می‌داند. اگر URL عمومی خواسته شد:
الگوی `docker-compose.vakilyar-pve1.yml:57-58` (آروان → nginx روی cloud-server → تونل) و **کار CORE** است.
`*-prod`، registry و production دست‌نخورده.

### ت۸ — مدل داده (خلاصه) و واحد پول

واحد: **ریال**، ذخیره `Int` (مرسوم پلتفرم — سنجیده: ریال در `etebar` ۱۵۴ بار و `bazaar` ۲۴۱ بار
در برابر تومان ۱۸/۵۹، و `bazaar` مهاجرت ریالی دارد). نمایش با `formatCurrency` (ت۴).
تاریخ: ذخیره `DateTime` UTC، نمایش جلالی با `@atlas/persian-date`.

`Carrier`(tenant) · `City` · `Branch`(cityId, `numberPrefix` یکتا — پیشوند شماره‌ی آفلاین) ·
`User`(branchId?, `isLocked`, `role`) · `Tariff`(origin,dest,perUnit) ·
`Waybill`(number یکتا در carrier, originBranchId, destBranchId, senderName/Phone,
receiverName/Phone, cargoDescription, pieces, amount, `freightMode` PREPAID|COLLECT,
`status`, issuedByUserId, issuedAt, closedAt, monthKey, `clientUuid` یکتا ← بی‌تکراری صف آفلاین) ·
`Delivery`(waybillId یک‌به‌یک, receiverName, receiverNationalCode?, receiverPhone,
signatureKey, cargoPhotoKey, collectedAmount, deliveredByUserId, deliveredAt) ·
`Discrepancy`(waybillId, `kind` SHORTAGE|LOST, description, count, photoKeys[], reportedById) ·
`SmsMessage`(صندوق: to, template, body, status QUEUED|SENT|FAILED, waybillId?, sentAt) ·
`ActivityLog`(**کپی عین مدل `packages/core/database/prisma/etebar/schema.prisma:950`**) ·
`SettlementRule`(percent, fixedAmount, label) · `DispatchTrip`(vehicle, driverName, tripDate — ساخته، فلگ خاموش).

`WaybillStatus`: `REGISTERED → IN_TRANSIT → AWAITING_DISTRIBUTION → DELIVERED | SHORTAGE | LOST → CLOSED`.
`Role`: `SYSTEM_ADMIN` · `HQ_EXPERT` · `ISSUER` · `CITY_AGENT`.

### ت۹ — نگاشت نقش → صفحه

| نقش | صفحه‌ها | مرز |
|---|---|---|
| مدیر سامانه | `/dashboard/overview` · `/dashboard/admin/{cities,branches,users,tariffs}` · `/dashboard/waybills` · `/dashboard/reports/*` · `/dashboard/logs` · `/dashboard/sms` · `/dashboard/{dispatch,import}` (فلگ) | همه‌ی گزارش‌ها، قفل کاربر |
| کارشناس دفتر مرکزی | `/dashboard/waybills` (جست‌وجو/فیلتر/جزئیات با تحویل‌گیرنده و امضا) · `/dashboard/reports/*` + اکسل · `/dashboard/logs` (خواندن) | **بی ویرایش بارنامه‌ی `CLOSED`** |
| متصدی صدور (مبدأ) | `/dashboard/issue` (ثبت + چاپ A5 + پیش‌کرایه) · `/dashboard/waybills` فقط شهر خودش | بارنامه‌ی شهرهای دیگر را نمی‌بیند |
| نماینده‌ی شهر مقصد | `/dashboard/distribution` (فهرست امروز **فقط‌خواندنی**) · ثبت تحویل (نام/شماره/امضا/عکس بار) + پس‌کرایه · ثبت کسری/مفقودی | **بی ویرایش مبلغ و مشخصات بارنامه** |
| عموم (بی ورود) | `/track/[number]` | فقط وضعیت و تاریخ‌ها؛ نه مبلغ، نه شماره‌ی تماس |

### ت۱۰ — اثر بیرونی: همه خاموش/mock

پیامک واقعاً **فرستاده نمی‌شود**: `@atlas/sms` با `devMode: true` (سنجیده: `sms/src/types.ts:8` و
`providers/{sms-ir,melipayamak}.ts:40/47` در `NODE_ENV=development` فقط لاگ می‌کنند) و wrapper اپ هر
پیام را در `SmsMessage` می‌نویسد ⇒ صندوق پیامک ساختگی در پنل، قابل‌دیدن. هیچ کلید اپراتور،
هیچ سرشماره، هیچ درخواست بیرونی. داده‌ی واقعی کارفرما روی دمو وارد نمی‌شود (بند ۳-۱).
امضا در UI و سند با برچسب «امضای تصویری — امضای الکترونیکی به معنای قانون تجارت الکترونیکی نیست»
(بند ۱۲ پیشنهاد فنی). گزارش تسویه با برچسب **«نمونه»** و فرمول درصد+مبلغ ثابت قابل‌تنظیم (جای خالی ۳).

---

