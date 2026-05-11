# فاز 5: WordPress Plugin

## وضعیت انجام
فاز 5 در مسیر `plugins/ai-print-wp` و `packages/core/wp` اجرا و تکمیل شد.

## تغییرات انجام‌شده

### 5.1 انتقال و هم‌ترازی Plugin
- Plugin در `plugins/ai-print-wp/` نگه‌داری و با API فعلی Atlas هم‌تراز شد.
- ارتباط فقط با مسیرهای عمومی `api/v1/orders/*` باقی ماند.

### 5.2 تنظیم Endpoint و Connection Test
- `plugins/ai-print-wp/includes/Api/Client.php`
  - default API URL برای اجرای Docker روی `http://ai-print-api:4010` قرار گرفت.
  - تست اتصال به‌جای auth-only، ابتدا روی `GET /api/v1/health/live` انجام می‌شود.
  - اگر token تنظیم باشد، `GET /api/v1/auth/test` هم بررسی می‌شود.

### 5.3 بهبود Settings امنیت/عملیات
- `plugins/ai-print-wp/includes/Admin/SettingsPage.php`
  - sanitize callback برای گزینه‌ها اضافه شد.
  - راهنمای URL برای حالت Docker/Local اضافه شد.
  - webhook URL قابل استفاده پلاگین در صفحه تنظیمات نمایش داده می‌شود.

### 5.4 بهبود Receiver و امضای Webhook
- `plugins/ai-print-wp/includes/Webhook/Receiver.php`
  - امضای `X-AIPP-Signature` با HMAC-SHA256 verify می‌شود.
  - حالت `sha256=<hex>` نیز پشتیبانی می‌شود.
  - payload نامعتبر با HTTP 400 رد می‌شود.

### 5.5 بهبود WooCommerce Hooks
- `plugins/ai-print-wp/includes/WooCommerce/Hooks.php`
  - علاوه بر `woocommerce_payment_complete`، رویدادهای
    `woocommerce_order_status_processing` و
    `woocommerce_order_status_completed` برای release HQ هندل می‌شوند.

### 5.6 استخراج shared utility برای WP integration
- پکیج جدید `@atlas/wp` در `packages/core/wp/` ساخته شد.
- utility های زیر اضافه شد:
  - `buildAippWebhookSignature`
  - `verifyAippWebhookSignature`
- API (`services/ai-print-api`) از utility مشترک برای امضای webhook استفاده می‌کند.

## خروجی فاز 5
- Plugin آماده اتصال واقعی به `ai-print-api` است.
- verify امضا و مسیر webhook پایدارتر شده.
- shared utility برای integration وردپرس در هسته ایجاد شد.
