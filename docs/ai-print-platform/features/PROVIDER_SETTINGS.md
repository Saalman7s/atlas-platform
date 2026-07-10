# Feature: Provider Settings per Tenant

> وضعیت: ✅ کامل، شامل دکمه‌ی تست اتصال (طبق `tasks/TASKS.md`/`tasks/FINAL_MVP_TASKS.md` — این header دستی sync نشده بود)

---

## هدف

هر tenant باید بتواند API key مختص خودش را برای هر AI provider تنظیم کند. وقتی سفارش پردازش می‌شود، سیستم ابتدا key مختص tenant را بررسی می‌کند و اگر موجود نبود از global key پیش‌فرض استفاده می‌کند.

---

## Migration DB

```prisma
model TenantProviderConfig {
  id        String   @id @default(cuid())
  tenantId  String
  provider  ProviderType
  apiKey    String   // encrypted
  model     String?  // override مدل پیش‌فرض
  isEnabled Boolean  @default(true)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  tenant    Tenant   @relation(fields: [tenantId], references: [id], onDelete: Cascade)

  @@unique([tenantId, provider])
}

enum ProviderType {
  OPENAI
  GAPGPT
  GEMINI
  STABILITY
}
```

فایل migration: `packages/core/database/prisma/ai-print/migrations/`

---

## Backend (NestJS)

### Endpoints
```
GET    /api/v1/tenants/:id/providers           — لیست config‌ها
PUT    /api/v1/tenants/:id/providers/:provider — ست/آپدیت API key
DELETE /api/v1/tenants/:id/providers/:provider — حذف (برگشت به global)
POST   /api/v1/tenants/:id/providers/:provider/test — تست اتصال
```

### Provider Resolution Logic
در `services/ai-print-api/src/ai/`:

```typescript
async function resolveApiKey(tenantId: string, provider: ProviderType): Promise<string> {
  const config = await db.tenantProviderConfig.findUnique({
    where: { tenantId_provider: { tenantId, provider } }
  })
  if (config?.isEnabled && config.apiKey) {
    return decrypt(config.apiKey) // AES-256-GCM
  }
  // fallback به global env var
  return process.env[`${provider}_API_KEY`]
}
```

### رمزنگاری API Key
- الگوریتم: AES-256-GCM
- Key: از `AIPRINT_ENCRYPTION_KEY` در env (32 bytes، hex)
- در DB: `iv:authTag:ciphertext` (base64)

---

## Frontend UI

### Tab "Provider Keys" در `dashboard/tenants/[id]/page.tsx`

```
┌─────────────────────────────────────────┐
│ OpenAI                    [کلید اختصاصی] │
│ sk-***...abc  [ویرایش] [حذف] [تست]      │
├─────────────────────────────────────────┤
│ GapGPT                   [کلید پیش‌فرض] │
│ (از تنظیمات سیستم)       [افزودن کلید]  │
├─────────────────────────────────────────┤
│ Gemini                   [کلید پیش‌فرض] │
│ (از تنظیمات سیستم)       [افزودن کلید]  │
├─────────────────────────────────────────┤
│ Stability AI             [کلید اختصاصی] │
│ sk-***...xyz  [ویرایش] [حذف] [تست]      │
└─────────────────────────────────────────┘
```

**Components:**
- Card برای هر provider با آیکون مناسب
- Input نوع `password` برای API key با toggle نمایش
- Badge "کلید اختصاصی" (success) / "کلید پیش‌فرض" (secondary)
- دکمه تست → نمایش نتیجه با Badge سبز/قرمز

---

## نکات امنیتی

- API key هرگز در response نمایش داده نشود — فقط masked version (`sk-***...xxx`)
- فقط SUPER_ADMIN می‌تواند کلیدها را تنظیم کند
- اضافه کردن `AIPRINT_ENCRYPTION_KEY` به `.env.production` پیش از پیاده‌سازی
