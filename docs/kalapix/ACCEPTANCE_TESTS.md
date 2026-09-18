# KalaPix — طرح سه تست پذیرش باقی‌مانده + snapshot fixture

> نشست معمار — ۱۴۰۵/۰۶/۲۶ (2026-09-18)
> فازهای ۵، ۶ و ۷ **کد کامل** دارند؛ تنها چیزی که بین آن‌ها و ✅ مانده اجرای معیار
> پذیرش [`MIGRATION_PLAN.md §۷`](./MIGRATION_PLAN.md) است. این سند برای هر تست
> می‌گوید: پیش‌شرط، دستور دقیق، دادهٔ ورودی، معیار عددی، و rollback.

---

## طبقه‌بندی ریسک — سه تست یکسان نیستند

| تست | به شخص ثالث fetch می‌زند؟ | روی ووکامرس زنده می‌نویسد؟ | مجوز لازم |
|---|---|---|---|
| فاز ۶ — pipeline | ❌ | ❌ | **هیچ** — فقط Postgres/MinIO دِو |
| فاز ۷ — fetch ۵۰ بارکد | ✅ گوگل/دیجی‌کالا/اسنپ/برتینا | ❌ (فقط `image_candidates`) | مجوز fetch زنده |
| فاز ۵ — sync ۲۰ محصول | ❌ | ✅ **جایگزینی تصویر محصول** | مجوز نوشتن زنده |

**نتیجهٔ ترتیب اجرا: ۶ → ۷ → ۵.** فاز ۶ همین امروز بدون هیچ مجوزی قابل اجراست.

---

## ⛔ مسدودکنندهٔ فنی که قبل از فاز ۵ باید رفع شود

`POST /api/v1/sites/:id/sync` → `SitesService.enqueueSiteSync` → `fanOutSiteSync`
(`services/kalapix-worker/src/sync/sync-site.ts:13`) **هیچ پارامتر محدودکننده‌ای
ندارد**: روی هر `store_product` با وضعیت `pending|outdated|failed|timeout` حلقه
می‌زند. روی سایت ۱ الان یعنی **۴٬۵۴۸ محصول**، نه ۲۰.

همچنین `syncStoreProduct` در `sync-product.ts:111` صدا می‌زند:
`wc.updateProductImages(wpProductId, [wpMediaId])` — که آرایهٔ تصاویر محصول را
**به‌طور کامل با یک تصویر جایگزین می‌کند**. تصاویر قبلی هیچ‌جا ذخیره نمی‌شوند
(`sync_statuses.wpMediaId` فقط تصویر *جدید* را نگه می‌دارد).

**پس دو کار فنی پیش‌نیاز فاز ۵ است:**
1. یک مسیر ورودی محدود — `storeProductIds: number[]` روی DTO ی sync، یا اسکریپت
   جدا که دقیقاً N تا job `sync-product` صف می‌کند.
2. یک snapshot از `images[]` فعلی هر محصول در ووکامرس **قبل از** نوشتن، در فایل
   JSON — بدون آن rollback ممکن نیست.

هر دو کد غیرزنده‌اند و بدون هیچ مجوزی قابل ساختن.

---

## تست A — فاز ۶: pipeline کامل روی یک نسخهٔ واقعی

### تغییر نسبت به پلن اصلی

پلن می‌گوید «یک نسخهٔ کامل مثلاً `V07`». **`v07` در دادهٔ مهاجرت‌شده وجود ندارد.**
مقادیر واقعی `images.version`:

| version | تعداد |
|---|---|
| `v01` | ۲۸٬۱۲۴ |
| `v08.2` | ۶٬۸۸۲ |
| (خالی) | ۶٬۳۴۹ |
| `v05` | ۵٬۴۵۱ |
| `118` | ۲٬۶۱۵ |
| `v08.1` | ۲٬۴۵۰ |
| `v03` | ۲٬۰۹۱ |
| `v02` | ۱٬۴۶۰ |
| `v04` | ۱٬۳۹۴ |

**جایگزین پیشنهادی: `v05`** (۵٬۴۵۱ تصویر) — به‌اندازهٔ کافی بزرگ که معنادار باشد و
به‌اندازهٔ کافی کوچک که در یک نشست تمام شود. اگر عدد بزرگ‌تری خواسته شد، `v08.2`.

### پیش‌شرط

- استک dev بالا (`atlas-kalapix-api-dev`, `atlas-kalapix-worker-dev`, `atlas-postgres-dev`, `atlas-minio-dev`).
- `pg_dump` از `kalapix_db` گرفته شده باشد (rollback پایین).
- ⚠️ دیسک `/` روی ۹۸٪ است (۱۲G آزاد). `optimize-image` خروجی optimized/webp/thumb در MinIO می‌نویسد — برای v05 تخمین <۱G، ولی قبل از شروع `df -h` چک شود.

### دستور

```bash
# ۰) بکاپ
docker exec atlas-postgres-dev pg_dump -U atlas kalapix_db | gzip > ~/kalapix_db_pre_phase6.sql.gz

# ۱) golden test matcher (موجود، کاملاً read-only)
KALAPIX_DATABASE_URL="postgresql://atlas:atlas@localhost:5432/kalapix_db" \
  pnpm --filter @atlas/kalapix-api golden:matcher

# ۲) صف‌کردن jobهای pipeline روی v05 — از طریق worker
#    (اسکریپت enqueue وجود ندارد؛ باید نوشته شود یا مستقیم با BullMQ صف شود)
```

### دادهٔ ورودی

تصاویر `images` با `version='v05'` و `isDuplicate=false`.

### معیار پذیرش عددی

| سنجه | آستانه |
|---|---|
| `barcode` matchهای بازتولیدشده | ≥۹۹٪ (الان ۹۹.۱۱٪ — نباید افت کند) |
| `similarity:*` | ثبت عدد؛ افت نسبت به ۷۶.۲۴٪ فعلی = شکست |
| `excel_ref` | **از معیار خارج** — علتش در روادمپ فاز ۶ مستند است (جابه‌جایی نام‌فایل تاریخی)، اختلاف الگوریتمی نیست |
| `optimize-image` روی v05 | ≥۹۹٪ موفق، `optimizedPath`/`webpPath`/`thumbPath` ناتهی |
| `detect-duplicates` | هیچ رکورد غیرتکراری به `isDuplicate=true` تبدیل نشود |

**هر اختلاف باید توضیح‌پذیر باشد** — عدد خام بدون توضیح، شکست است.

### Rollback

`gunzip -c ~/kalapix_db_pre_phase6.sql.gz | docker exec -i atlas-postgres-dev psql -U atlas kalapix_db`
اشیاء MinIO مشتق‌اند؛ باقی‌ماندنشان بی‌ضرر است.

---

## تست B — فاز ۷: fetch زنده روی ۵۰ بارکد (+ snapshot fixture)

> 🔴 **مجوز صریح سعید در همان جلسه لازم است.** این تست به گوگل، دیجی‌کالا، اسنپ‌مارکت
> و برتینا درخواست واقعی می‌زند. **روی ووکامرس چیزی نمی‌نویسد** — خروجی فقط
> `image_candidates` است و تأیید نهایی دستی و جداست.

### پیش‌شرط

- `scraper_session` معتبر برای منابعی که کوکی می‌خواهند (`services/kalapix-worker/src/scraper-sessions.ts`).
- `ENABLE_KALAPIX_WATCHERS` دست‌نخورده `false` بماند — این تست یک fetch دستی است، نه روشن‌کردن watcher.
- عدد پایهٔ پایتون برای مقایسه: نرخ موفقیت `image_fetch_watcher.log` در بایگانی.

### دستور

```bash
curl -X POST http://localhost:4020/api/v1/sites/1/sync/image-fetch \
  -H 'Content-Type: application/json' \
  -d '{"maxProducts": 50, "force": false, "iranianOnly": false}'
```

`maxProducts` واقعاً پیاده‌سازی شده (`sites.service.ts:229` → `runImageFetchForSite`)، پس کران ۵۰ واقعی است.
رهگیری: `GET /api/v1/jobs/fetch/:id`. لغو: `POST /api/v1/sites/1/sync/cancel`
(فقط jobهای هنوز شروع‌نشده — یک job در حالت `active` قابل preempt نیست).

### دادهٔ ورودی

۵۰ بارکد اول از `store_products` سایت ۱ که هیچ `images` تأییدشدهٔ غیرتکراری ندارند
(همان کوئری `fetch-missing-images`). **فهرست دقیق این ۵۰ بارکد قبل از اجرا ذخیره شود**
تا تست تکرارپذیر باشد.

### معیار پذیرش عددی

| سنجه | آستانه |
|---|---|
| نرخ موفقیت کلی | **≥ نرخ پایتون** (معیار پلن: «کمتر از پایتون نباشد») |
| بارکد بدون هیچ کاندیدا | ثبت و بررسی تک‌تک |
| خطای selector/ساختار | صفر — هر کدام یعنی سایت مبدأ تغییر کرده |

### snapshot fixture (مورد ۴ روادمپ) — همین‌جا گرفته شود

`services/kalapix-worker/src/fetchers/*-core.spec.ts` الان فقط HTML دست‌ساز دارند؛
**هیچ fixture واقعی در مخزن نیست** (`find … -name '*.html'` صفر نتیجه).

حین همین fetch، برای هر پنج منبع (`google-images`, `digikala`, `snapp`, `bertina`,
`iranian`) دست‌کم یک صفحهٔ HTML/JSON خام در
`services/kalapix-worker/test/fixtures/<source>/` ذخیره شود و specهای موجود یک
تست اضافه بگیرند که همان fixture را parse کند.

- **این تنها فرصت است** — گرفتنش جدا یعنی یک fetch زندهٔ دوم و یک مجوز دوم.
- ⚠️ fixtureها قبل از commit از داده‌های شخصی/توکن پاک شوند.

### Rollback

```sql
-- فقط ردیف‌هایی که همین اجرا ساخت
DELETE FROM image_candidates WHERE "createdAt" > '<timestamp شروع>' AND status='pending';
```
هیچ فایلی در ووکامرس تغییر نکرده، پس rollback بیرونی لازم نیست.

---

## تست C — فاز ۵: sync ۲۰ محصول روی ووکامرس زنده

> 🔴🔴 **پرریسک‌ترین تست پروژه.** تصاویر محصولات واقعی `o2-market.ir` را عوض می‌کند.
> مجوز صریح سعید در همان جلسه لازم است، و **فقط بعد از رفع مسدودکنندهٔ فنی بالا**.

### پیش‌شرط

1. مسیر ورودی محدود (`storeProductIds`) پیاده‌سازی و روی dev تست شده باشد.
2. اسکریپت snapshot قبل-از-نوشتن نوشته و اجرا شده باشد (خروجی JSON از `images[]` فعلی هر ۲۰ محصول در WC).
3. `POST /sites/1/test` پاسخ سالم بدهد.
4. `pg_dump` از `kalapix_db`.
5. **۲۰ محصول عمداً انتخاب شوند، نه تصادفی**: از `sync_statuses` با `status='pending'` (۴٬۵۴۸ ردیف موجود) و ترجیحاً محصولاتی که الان در ووکامرس **تصویر ندارند** — آن‌گاه نوشتن، افزودن است نه جایگزینی، و ریسک عملاً صفر می‌شود.

### دستور

```bash
# بعد از پیاده‌سازی پیش‌شرط ۱
curl -X POST http://localhost:4020/api/v1/sites/1/sync \
  -H 'Content-Type: application/json' \
  -d '{"storeProductIds": [<۲۰ شناسه>], "slot": 1}'
```

### معیار پذیرش عددی

| سنجه | آستانه |
|---|---|
| `sync_statuses.status='synced'` | ۲۰ از ۲۰ |
| تصویر انتخاب‌شده مطابق اولویت پایتون (`resolveImageForProduct`: pinned → customImage → matches تأییدشده → images) | ۲۰ از ۲۰ |
| `wpMediaId` ناتهی و مدیا در WP قابل GET | ۲۰ از ۲۰ |
| رکورد با `status='timeout'` یا `failed` | صفر |
| محصول WC ی که تصویری غیر از هدف از دست داده باشد | **صفر — شکست قطعی** |

### Rollback

```bash
# از snapshot پیش‌شرط ۲، آرایهٔ تصاویر اصلی هر محصول بازنوشته شود
# سپس در Postgres:
UPDATE sync_statuses SET status='pending', "wpMediaId"=0, "lastSynced"=NULL
  WHERE "siteId"=1 AND "storeProductId" IN (<۲۰ شناسه>);
```
مدیای آپلودشده در WP باقی می‌ماند (یتیم اما بی‌ضرر)؛ در صورت نیاز با `wpMediaId`ها حذف شود.

---

## دو تلهٔ محیطی — در هر کاری روی این استک

1. **`prisma generate` باید روی هاست هم اجرا شود.** `services/kalapix-api` برای
   `node_modules` از named volume استفاده می‌کند، ولی `apps/kalapix` از bind-mount
   هاست. اجرای generate فقط داخل کانتینر، فرانت‌اند را با کلاینت قدیمی رها می‌کند و
   خطا گمراه‌کننده می‌شود (یک بار فقط «رمز اشتباه» نشان داد چون `db.user` تعریف‌نشده بود).
2. **bind-mount تک‌فایلیِ `pnpm-lock.yaml`.** بعد از افزودن هر dependency، کانتینرهای
   متأثر `restart` شوند؛ وگرنه `prisma generate` با خطای deps-status می‌افتد.

**هشدار Next 16 دربارهٔ منسوخ‌شدن `middleware` به نفع `proxy` عمداً رها شده** —
`aatilis-panel` و `payroll` هم `middleware.ts` دارند و مهاجرت باید یک‌جا انجام شود.
