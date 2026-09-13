# fixtures زحل

`shahkar-*.json` و `identity-*.json` عیناً از نمونه‌های OpenAPI (`docs/core/integrations/zohal/api-1.json`،
مسیرهای `/services/inquiry/shahkar` و `/services/inquiry/national_identity_inquiry`) کپی شده‌اند — بدون
تغییر، بدون اطلاعات شخصی واقعی.

`generic-error-404.json`، `generic-error-500.json` و `generic-error-503.json` نمونهٔ واقعی از OpenAPI
ندارند — این مستندات فقط جدول کلی result/status/پیام را در توضیحات API می‌دهد (بدون بدنهٔ JSON نمونه)، نه
per-path. بدنه‌ی این سه فایل از همان جدول ساخته شده تا مسیر مربوطه در `map-response.spec.ts` تست شود؛
طبق بخش ۲ و ۳ سند `IDENTITY_VERIFICATION.md`، شکل واقعی این پاسخ‌ها (و ۴۰۱/۴۰۳ که اصلاً مستند نیست) باید
در smoke test فاز ۰ روی سرور با نمونهٔ واقعی جای این‌ها بنشیند.
