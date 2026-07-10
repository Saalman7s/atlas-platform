# Feature: Tenant Management از داشبورد

> وضعیت: ✅ کامل (طبق `tasks/TASKS.md`/`tasks/FINAL_MVP_TASKS.md` — این header دستی sync نشده بود)

---

## هدف

امکان ایجاد، ویرایش و حذف tenant از صفحه داشبورد بدون نیاز به دسترسی مستقیم به DB.

---

## صفحات لازم

### `dashboard/tenants/page.tsx` (موجود — نیاز به بهبود)
- اضافه کردن دکمه "افزودن Tenant" در Toolbar
- اضافه کردن action buttons (ویرایش، حذف) به جدول

### `dashboard/tenants/new/page.tsx` (جدید)
فرم ایجاد tenant:
- نام (name) — ورودی متن
- Slug — auto-generate از نام (قابل ویرایش)
- API Token — auto-generate با دکمه تولید مجدد
- Webhook URL — ورودی URL
- Webhook Secret — auto-generate

### `dashboard/tenants/[id]/page.tsx` (جدید)
صفحه جزئیات:
- Tab "اطلاعات پایه" — ویرایش فیلدها
- Tab "Provider Keys" — تنظیم API key هوش مصنوعی
- Tab "سفارشات" — لیست سفارشات این tenant

---

## API Endpoints (backend — NestJS)

فایل: `services/ai-print-api/src/tenants/`

```typescript
// ایجاد tenant جدید
POST /api/v1/tenants
Body: { name, slug?, webhookUrl?, webhookSecret? }
→ ایجاد apiToken به صورت خودکار با crypto.randomBytes

// ویرایش
PATCH /api/v1/tenants/:id
Body: { name?, webhookUrl?, webhookSecret? }

// حذف (soft delete)
DELETE /api/v1/tenants/:id
→ فقط SUPER_ADMIN

// لیست
GET /api/v1/tenants
→ همه tenantها با آمار سفارشات
```

---

## الگوی پیاده‌سازی

از `etebar/app/dashboard/organizations/` الگو بگیر:
- فرم با `react-hook-form` + `zod`
- Auto-generate token با `crypto.randomUUID()` یا `nanoid()`
- Copy-to-clipboard برای API Token
- Confirmation modal برای حذف

---

## نکات امنیتی

- فقط `SUPER_ADMIN` می‌تواند tenant ایجاد و حذف کند
- API Token در DB به صورت plain text ذخیره می‌شود (چون باید قابل نمایش باشد)
- Webhook Secret باید hash شده باشد یا امکان rotate وجود داشته باشد
