# زحل (Zohal) — استعلام هویت، شاهکار، بانکی

| فایل | توضیح |
|---|---|
| `api-1.json` / `api-1.yaml` | OpenAPI رسمی زحل (آخرین به‌روزرسانی مستند: ۳۰ مرداد ۱۴۰۴) — ۳۷ endpoint |

- **Base URL:** `https://service.zohal.io/api/v0` · **احراز:** `Authorization: Bearer <token>`
- **فقط از IPهای ثبت‌شده در پنل زحل پاسخ می‌دهد.**
- مستند وب: [zohal.io/documents](https://zohal.io/documents)

## مصرف در پلتفرم

- پکیج هسته: **[`@atlas/kyc`](../../../../packages/core/kyc/README.md)** (`packages/core/kyc`) — منبع اصلی مستند API (client، provider زحل، provider آزمایشی `mock`، ابزارهای مشترک کد ملی/موبایل/تاریخ تولد/تطبیق نام).
- اولین اجرا و طرح کامل: [`docs/etebar/features/IDENTITY_VERIFICATION.md`](../../../etebar/features/IDENTITY_VERIFICATION.md)
  (شاهکار + استعلام اطلاعات هویتی برای ثبت‌نام پرسنل و خرید سهم؛ مصرف‌کننده: `apps/etebar`).

**آخرین به‌روزرسانی:** ۱۴۰۵/۰۶/۲۴ (پیاده‌سازی و ممیزی مستقل انجام شد — پیوند بالا اضافه شد)
