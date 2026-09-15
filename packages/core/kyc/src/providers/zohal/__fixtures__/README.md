# fixtures زحل

`shahkar-*.json` و `identity-*.json` عیناً از نمونه‌های OpenAPI (`docs/core/integrations/zohal/api-1.json`،
مسیرهای `/services/inquiry/shahkar` و `/services/inquiry/national_identity_inquiry`) کپی شده‌اند — بدون
تغییر، بدون اطلاعات شخصی واقعی.

`generic-error-404.json`، `generic-error-500.json` و `generic-error-503.json` نمونهٔ واقعی ندارند — OpenAPI
فقط جدول کلی result/status/پیام را می‌دهد؛ بدنه از همان جدول ساخته شده.

## `real-*.json` — پاسخ واقعی سرویس (۱۴۰۵/۰۶/۲۴)

با فراخوانی واقعی `https://service.zohal.io/api/v0` و **ورودی ساختگی** (کد ملی `0010000011`، موبایل
`09120000000`) گرفته شده‌اند؛ فقط `requestId` واقعی است.

| فایل | درخواست | نکته |
|---|---|---|
| `real-unauthorized-401.json` | توکن غلط | HTTP 401 با `result: 6` و `error_code: "not_authenticated"` — نگاشت باید از HTTP status بیاید، نه `result` |
| `real-identity-not-matched.json` | ثبت احوال، تاریخ تولد نادرست | `national_code` و `is_dead` هم `null` |
| `real-identity-matched-arabic-letters.json` | ساختار پاسخ `matched` واقعی؛ **نام‌ها ساختگی** | ثبت احوال نام را با «ي»/«ك» عربی و بدون فاصله بین «سيد» و نام برمی‌گرداند. پکیج مقدار را **دست‌نخورده** برمی‌گرداند (مرجع حقوقی)؛ نرمال‌سازی کار مصرف‌کننده است |

پاسخ ۴۰۰ کد ملی/تاریخ تولد نامعتبر عیناً همان نمونهٔ OpenAPI بود. **IP ثبت‌نشده (۴۰۳) هنوز دیده نشده** —
توکن تست محدودیت IP نداشت؛ بعد از صدور توکن محدود به IP سرور on-prem ثبت شود.
