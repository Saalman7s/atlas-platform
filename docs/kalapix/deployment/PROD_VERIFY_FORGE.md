# راستی‌آزمایی پروداکشن روی forge — ۱۴۰۵/۰۷/۰۷ (2026-09-29)

> کارت ۹ و ۳۱ ی [`docs/kalapix/tasks/closeout/PACK.md`](../tasks/closeout/PACK.md).
> این سند **راستی‌آزمایی‌شدهٔ یک نشستِ `impl-verify` مستقل** است — نه گزارش کار که خود نشست انجام‌دهندهٔ
> میزگرد است. هر اندازه‌گیری اینجا توسط نشست ۳۱ جداگانه اندازه‌گیری‌شده و دو بار تأیید شده.

---

## توپولوژی

| مورد | مقدار |
|---|---|
| **ماشین** | Proxmox VM 210 `forge` (`192.168.100.71`) |
| **Compose** | `/data/kalapix/docker-compose.yml` |
| **کانتینرها** | `kalapix-app` (`:3000`), `kalapix-api` (`:4020`), `kalapix-worker`, `kalapix-postgres`, `kalapix-minio` (`:9000`, console `127.0.0.1:9011`) |
| **ایمیج‌ها** | `registry.aatilis.ir/atlas/kalapix:latest`, `atlas/kalapix-api:latest`, `atlas/kalapix-worker:latest` |
| **دامنهٔ public** | `kalapics.ir` → nginx روی LXC 201 → `192.168.100.71:3000` |
| **ذخیرهٔ تصاویر** | bind mount `/data/minio` روی forge |

---

## اندازه‌گیری‌ها — ۱۴۰۵/۰۷/۰۷

| سنجه | مقدار |
|---|---|
| تاریخ ساخت ایمیج app | `2026-09-27T05:32:03Z` |
| تاریخ ساخت ایمیج worker | `2026-09-27T05:33:49Z` |
| تاریخ ساخت ایمیج api | `2026-09-27T20:02:46Z` |
| وضعیت کانتینرها | هر سه `running`، **۰** ری‌استارت |
| migration های اعمال‌شده | **۶** اعمال‌شده، **۰** ناموفق یا rollback |
| جدول‌های `public` | **۲۳** |
| `/api/health` (app) | **۲۰۰** |
| `/health` (API) | **۲۰۰** |
| تعداد رکورد `images` با `storageKey` | **۵۷٬۱۵۸** |
| میزبان `imageUrl` | **`kalapics.ir`** (نه `minio:9000`، نه `127.0.0.1:9010`) |
| تعداد آبجکت واقعی روی MinIO | **۲۰۰** |
| اندازهٔ آبجکت‌ها (byte) | **۵۲٬۰۵۵** |
| `/data/minio` کل | **۲۴G** |
| تعداد فایل‌های واقعی درون دایرکتوری‌های MinIO | **۱۵۲٬۹۹۵** |
| صف‌های BullMQ (worker) | `ingest`, `optimize`, `fetch`, `snapp`, `sync` — هر پنج listening |

---

## تنگناهایی که خود کارت ۳۱ در اثناء راستی‌آزمایی کشف کرد

### ۱. کاربر postgres روی forge

```
psql -U atlas
psql: error: FATAL: role "atlas" does not exist
```

کاربر درست **`kalapix`** است. این باگ سند قدیمی موجب آن بود که سعی‌شدهٔ اول بیکار رفت. [`ONPREM.md`](./ONPREM.md) خط ۴۶۷ اصلاح‌شده.

### ۲. `curl` در `kalapix-app` نصب نیست

سعی‌شدهٔ اول برای آزمایش `/api/health` از `curl` استفاده کرد:

```bash
docker exec kalapix-app curl http://localhost:3000/api/health
bash: curl: command not found
```

ایمیج prod سبک است. جایگزین: `node -e 'fetch("http://localhost:3000/api/health").then(r=>console.log(r.status))'`.

### ۳. مسیرهای endpoint ی API

- صحیح: `/api/v1/images`
- غلط: `/images` ← `۴۰۴`

---

## یافتهٔ جانبی — شایستهٔ توجه ولی نه شکست

۷۲ خطای گذرای `getaddrinfo EAI_AGAIN redis` در لاگ worker همه با مهرزمانی `05:36:51` (بلافاصله بعد از شروع کانتینرها) — یعنی در آن حدود ۳۰ ثانیه پیش از بالا آمدن شبکهٔ کانتینری redis. بعد از آن تکرار نشده و `RestartCount` صفر است.

**تشخیص:** مسابقهٔ استارتاپ (startup race)، نه خرابی جاری. اگر redis در آینده کندتر بالا بیاید، ممکن است خرابی واقعی شود.

---

## آنچه توسط این نشست پوشش داده نشد

### ۱. بکاپ و نسخهٔ دوم پروداکشن

دیسک `scsi1` ی VM 210 توسط `vzdump` روی hast `pve1` تهیهٔ بکاپ می‌شود، ولی:
- پرچمٔ `backup=0` — از `vzdump` بیرون است
- کپی دومی خارج از آن دیسک وجود ندارد

کارت‌های [`۳۳`](../../tasks/closeout/cards/33.md) و [`۳۴`](../../tasks/closeout/cards/34.md).

### ۲. تست‌های پذیرش فاز ۶ و ۷

- **فاز ۶:** pipeline کامل تصویر (مرحلهٔ optimization) — نیاز به دیتاست تصاویر خام V07 داشت
- **فاز ۷:** fetch زندهٔ ۵۰ بارکد — اکشن برگشت‌ناپذیر روی سایت‌های شخص ثالث

اینها هنوز **باز اند**.

### ۳. ورود با رمز عبور

رمز ادمین عمداً هیچ‌جا نوشته نشده. ورود توسط نشست پیشین و خود سعید در مرورگر تأیید شد ولی برای این نشست آزمایش نشد.
