# قرارداد API — OpenAPI منبع واحد + کلاینت تولیدی

> **وضعیت:** تصمیم تثبیت‌شده (۱۴۰۵/۰۶/۲۲). اولین اجرا: `@atlas/api-shaback` در فاز `B0` شبک —
> [`../../shaback/phases/B0-foundations.md`](../../shaback/phases/B0-foundations.md).

---

## ۱. چرا

امروز فرانت شبک ۱۷۸ endpoint را با `frontend/types/index.ts` **دست‌نویس** صدا می‌زند. شاهد
واگرایی در خود کد هست: `app/(protected)/calendar/use-calendar-posts.ts` کامنت گذاشته که
`PostStatus` در تایپ‌ها lowercase است ولی backend UPPERCASE برمی‌گرداند. هر اپ و هر کلاینت
موبایل بعدی باید همین را دوباره بنویسد. OpenAPI تنها قراردادی است که هم TS و هم Kotlin از آن
تولید می‌شوند.

---

## ۲. جریان

```
backend (FastAPI · Nest)  ──►  openapi.json  ──►  packages/api/<app>/openapi.json   (snapshot کامیت‌شده)
                                                        │
                                   ┌────────────────────┼─────────────────────────┐
                                   ▼                                              ▼
                     Hey API (@hey-api/openapi-ts)                 openapi-generator (kotlin)
                     packages/api/<app>/src/generated/**           اپ اندروید — MOBILE.md
                     sdk · types · zod · TanStack Query hooks
```

---

## ۳. ساختار پکیج

```
packages/api/<app>/
├── package.json            name: @atlas/api-<app> · main: ./src/index.ts
├── openapi.json            snapshot — تنها ورودی تولید
├── openapi-ts.config.ts    پلاگین‌ها: @hey-api/typescript · @hey-api/sdk · zod · @tanstack/react-query · client-axios
├── src/generated/**        کامیت می‌شود؛ دستی ادیت نمی‌شود
├── src/client.ts           تنها فایل دست‌نویس: baseURL از env، توکن، interceptor 401/402
└── src/index.ts
```

| اسکریپت | کار |
|---|---|
| `api:pull` | `openapi.json` را از `<APP>_OPENAPI_URL` می‌گیرد و مرتب‌شده (کلیدها sort) می‌نویسد تا diff خوانا باشد |
| `api:gen` | اجرای Hey API روی snapshot |
| `api:check` | `api:gen` در پوشهٔ موقت + مقایسه با `src/generated`؛ اختلاف = exit 1 (CI) |

**چرا generated کامیت می‌شود:** build داکر با `turbo prune` بدون شبکه و بدون backend زنده
کار کند، و هر تغییر قرارداد در PR دیده شود.

**نسخه:** Hey API هنوز 0.x است — نسخهٔ **دقیق** پین شود (بدون `^`) و ارتقا کامیت جدا داشته باشد.

---

## ۴. پیش‌نیاز سمت backend

| backend | لازم |
|---|---|
| FastAPI | `operationId` پایدار — در `FastAPI(generate_unique_id_function=…)` از `tag + route.name`؛ هر router `tags=[…]` داشته باشد. بدون این، نام تابع‌های SDK با هر تغییر مسیر عوض می‌شود |
| FastAPI | enumها به‌صورت `Enum` پایتون در schema، نه `str` — تا union درست تولید شود |
| NestJS | `@nestjs/swagger` + `DocumentBuilder`؛ خروجی در `GET /api/docs-json` |
| route handler Next | خارج از دامنهٔ فعلی — وقتی اپ آن اپ موبایل خواست تصمیم گرفته می‌شود |

---

## ۵. قواعد مصرف

- `@atlas/api-<app>` **فقط** در `apps/<app>/**` import می‌شود — عمدتاً در `apps/<app>/lib/adapters/*`.
  پکیج‌های `features/*` و `core/*` هرگز ([`FEATURE_PACKAGES.md`](./FEATURE_PACKAGES.md) §۱).
- کد تازه در اپ از SDK/هوک تولیدی استفاده می‌کند، نه `axios` خام. کد قدیمی هنگام استخراج هر
  ماژول (فازهای B) مهاجرت می‌کند — نه یکجا.
- فیلد/enum ناهم‌خوان با backend در کد اپ «درست» نمی‌شود؛ یا backend اصلاح می‌شود یا نگاشت
  صریح در adapter با کامنت دلیل.

---

## ۶. موبایل

همان snapshot:

```bash
openapi-generator-cli generate -i packages/api/<app>/openapi.json -g kotlin \
  --library jvm-retrofit2 --additional-properties=serializationLibrary=kotlinx_serialization
```

جزئیات در [`MOBILE.md`](./MOBILE.md).

---

**مرجع:** [Hey API — TanStack Query plugin](https://heyapi.dev/docs/openapi/typescript/plugins/tanstack-query)

**آخرین به‌روزرسانی:** ۱۴۰۵/۰۶/۲۲
