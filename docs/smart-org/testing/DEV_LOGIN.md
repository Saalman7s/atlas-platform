# ورود در dev — کارت ۷ب

ورود حالا دو مرحله‌ای است: موبایل + رمز عبور ⇒ کد پیامکی ۶ رقمی ⇒ سشن.
در dev سرویس پیامک معمولاً پیکربندی نیست، پس این صفحه راه‌ِ واقعی گرفتن کد
را می‌گوید.

## کاربر seed شده

`packages/core/database/prisma/smart-org/seed.ts`:

| موبایل        | رمز عبور    |
| ------------- | ----------- |
| `09120000001` | `atlas1234` |

## گرفتن کد تایید در dev

وقتی `SMART_ORG_SMS_API_KEY` خالی است (یا هیچ ارائه‌دهندهٔ پیامکی پیکربندی
نشده)، `lib/console/auth/otp.ts` کد را **در پیامک نمی‌فرستد و در لاگ هم
چاپ نمی‌کند** — فقط یک خط هشدار می‌زند:

```
[console-otp][dev] no SMS provider configured for mobile=09120000001
```

این عمدی است (رجوع به کامنت همان فایل) — کد همیشه از جدول `OTP` خوانده
می‌شود، نه از لاگ. برای گرفتنش در dev مستقیم از دیتابیس بخوانید:

```bash
psql "$SMART_ORG_DATABASE_URL" -c \
  "select code, \"expiresAt\", attempts from \"OTP\" where mobile='09120000001' order by \"createdAt\" desc limit 1;"
```

کد ۵ دقیقه معتبر است و حداکثر ۳ بار قابل تلاش (`otp.ts`ی
`OTP_EXPIRY_MINUTES`/`MAX_ATTEMPTS`) — اشتباه یا دیرشدن یعنی باید از صفحهٔ
ورود دوباره «ادامه» بزنید تا کد تازه بسازد.

## سقف بی‌کاری (idle timeout)

پیش‌فرض ۳۰ دقیقه، از `SMART_ORG_IDLE_TIMEOUT_MIN` (`.env.local`). برای تست
سریع‌تر در dev می‌توانید مثلاً `SMART_ORG_IDLE_TIMEOUT_MIN=1` بگذارید — بعد
از یک دقیقه بی‌تعاملی (بی کلیک/تایپ/اسکرول/برگشت به تب)، سشن روی سرور
منقضی و کلاینت به `/login?reason=idle` می‌رود.
