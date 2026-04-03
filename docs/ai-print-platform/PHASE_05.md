# فاز 5: WordPress Plugin

## هدف
انتقال WordPress plugin به `plugins/ai-print-wp/` و تنظیم ارتباط با API.

## تسک 5.1: کپی Plugin

```bash
cp -r /home/saeed/projects/ai-print-platform/apps/wp-plugin/* plugins/ai-print-wp/
```

**کامیت:** `feat(ai-print-wp): copy WordPress plugin from MVP`

---

## تسک 5.2: تنظیم API Endpoint

در `plugins/ai-print-wp/includes/Api/Client.php`:
- آپدیت `API_BASE_URL` به `http://localhost:4010`
- تست connection با `/api/v1/health/live`

**کامیت:** `fix(ai-print-wp): update API endpoint configuration`

---

## تسک 5.3: تست WooCommerce Integration

- نصب plugin در WordPress (port 8090)
- تست ثبت سفارش از WooCommerce
- بررسی webhook callback

**کامیت:** `test(ai-print-wp): verify WooCommerce integration`

---

## خلاصه فاز 5
- WordPress plugin کپی شد
- API endpoint تنظیم شد
- WooCommerce integration تست شد
