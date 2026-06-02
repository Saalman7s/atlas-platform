# خلاصه پیاده‌سازی Multi-tenant SMS

> **تاریخ**: 2 ژوئن 2025  
> **نسخه**: 2.0  
> **وضعیت**: ✅ کامل شد

---

## تغییرات نسخه 2.0

### قابلیت‌های جدید

#### ✅ Multi-tenant Support
- هر tenant می‌تواند API Key مستقل داشته باشد
- هر tenant می‌تواند Line Number مخصوص داشته باشد
- هر tenant می‌تواند چندین Template مختلف داشته باشد

#### ✅ Config Manager
- مدیریت متمرکز تنظیمات SMS
- پشتیبانی از environment variables
- Cache برای بهبود performance

#### ✅ Helper Functions
- `sendAppOTP()` — ارسال OTP برای app
- `sendTenantOTP()` — ارسال OTP برای tenant
- `sendTenantOTPWithTemplate()` — ارسال با template سفارشی
- `sendTenantBulk()` — ارسال انبوه برای tenant

---

## فایل‌های جدید

### Core Package

```
packages/core/sms/
├── src/
│   ├── config-manager.ts     # NEW: مدیریت تنظیمات multi-tenant
│   ├── helpers.ts            # NEW: توابع کمکی برای استفاده آسان
│   ├── types.ts              # بدون تغییر
│   ├── factory.ts            # بدون تغییر
│   ├── providers/
│   │   └── sms-ir.ts         # بدون تغییر
│   └── index.ts              # UPDATED: export های جدید
```

### Payroll App

```
apps/payroll/
├── lib/
│   ├── sms-config.ts         # NEW: تنظیمات SMS برای Payroll
│   └── sms.ts                # UPDATED: استفاده از config manager
├── app/api/
│   └── test-sms/
│       └── route.ts          # NEW: API تست SMS
├── .env.example              # UPDATED: نمونه تنظیمات
└── docs/
    └── SMS_SETUP_GUIDE.md    # NEW: راهنمای کامل
```

---

## معماری

### Single-tenant Mode

```
.env.local
├── SMS_API_KEY=xxx
├── SMS_LINE_NUMBER=yyy
└── SMS_TEMPLATE_ID=zzz
     ↓
sms-config.ts → registerApp()
     ↓
smsConfigManager → getAppConfig()
     ↓
createAppSMSProvider()
     ↓
sendOTPSMS() / sendBulkSMS()
```

### Multi-tenant Mode

```
.env.local
├── TENANT_SMS_CONFIG_ORG_A=key:line:templates|names
├── TENANT_SMS_CONFIG_ORG_B=key:line:templates|names
└── TENANT_SMS_CONFIG_ORG_C=key:line:templates|names
     ↓
sms-config.ts → parseTenantsFromEnv()
     ↓
smsConfigManager → registerApp({ tenants: [...] })
     ↓
getTenantConfig(appName, tenantId)
     ↓
createTenantSMSProvider()
     ↓
sendTenantOTP() / sendTenantBulk()
```

---

## API جدید

### Config Manager

```typescript
import { smsConfigManager } from '@atlas/sms'

// Register app
smsConfigManager.registerApp({
  appName: 'payroll',
  defaultConfig: { apiKey: '...', templateId: '...' },
  tenants: [
    {
      tenantId: 'ORG_A',
      apiKey: 'xxx',
      lineNumber: 'yyy',
      templates: [
        { id: 'otp', templateId: 100000, name: 'otp' }
      ],
      isActive: true
    }
  ]
})

// Get app config
const config = smsConfigManager.getAppConfig('payroll')

// Get tenant config
const tenantConfig = smsConfigManager.getTenantConfig('payroll', 'ORG_A')

// Get tenant template
const templateId = smsConfigManager.getTenantTemplate('payroll', 'ORG_A', 'otp')

// List tenants
const tenants = smsConfigManager.getAppTenants('payroll')
```

### Helper Functions

```typescript
import { 
  sendAppOTP, 
  sendTenantOTP,
  sendTenantOTPWithTemplate,
  sendTenantBulk 
} from '@atlas/sms'

// App-level OTP
await sendAppOTP('payroll', { 
  mobile: '09123456789', 
  code: '123456' 
})

// Tenant-level OTP (با template پیش‌فرض)
await sendTenantOTP('payroll', 'ORG_A', {
  mobile: '09123456789',
  code: '123456'
})

// Tenant-level OTP با template سفارشی
await sendTenantOTPWithTemplate('payroll', 'ORG_A', 'notification', {
  mobile: '09123456789',
  code: '123456'
})

// Tenant-level Bulk SMS
await sendTenantBulk('payroll', 'ORG_A', {
  mobiles: ['09123456789'],
  message: 'پیام شما'
})
```

---

## راهنمای تنظیم سریع

### 1. تنظیم .env.local

```bash
# برای Payroll (single-tenant)
SMS_API_KEY=your_sms_ir_api_key_here
SMS_LINE_NUMBER=30004505000017
SMS_TEMPLATE_ID=100000
NODE_ENV=development
```

### 2. Restart Docker Container

```bash
docker restart atlas-payroll-dev
```

### 3. تست Config

```bash
curl http://localhost:3003/api/test-sms
```

خروجی باید `"configured": true` باشد.

### 4. تست ارسال OTP

```bash
curl -X POST http://localhost:3003/api/test-sms \
  -H "Content-Type: application/json" \
  -d '{
    "type": "otp",
    "mobile": "09123456789",
    "code": "123456"
  }'
```

در development، باید در لاگ ببینید:
```
[SMS.IR Dev Mode] To: 09123456789
[SMS.IR Dev Mode] OTP Code: 123456
```

### 5. تست با شماره واقعی

```bash
# تغییر به production
# در .env.local:
NODE_ENV=production

# Restart container
docker restart atlas-payroll-dev

# ارسال به شماره خودتان
curl -X POST http://localhost:3003/api/test-sms \
  -H "Content-Type: application/json" \
  -d '{
    "type": "otp",
    "mobile": "09YOUR_NUMBER",
    "code": "123456"
  }'
```

باید پیامک را دریافت کنید! 📱

---

## نمونه Multi-tenant برای Etebar

### تنظیم .env.local

```bash
# Tenant 1: شرکت الف
TENANT_SMS_CONFIG_COMPANY_A=abc123key:30001111:100000,100001|otp,contract_ready

# Tenant 2: شرکت ب
TENANT_SMS_CONFIG_COMPANY_B=def456key:30002222:200000,200001|otp,payment_reminder

# Tenant 3: شرکت ج
TENANT_SMS_CONFIG_COMPANY_C=ghi789key:30003333:300000|otp
```

### استفاده در Etebar

```typescript
// apps/etebar/lib/sms-config.ts
import { smsConfigManager } from '@atlas/sms'

export function initEtebarSMSConfig() {
  smsConfigManager.registerApp({
    appName: 'etebar',
    tenants: parseTenantsFromEnv(), // مشابه payroll
  })
}

// apps/etebar/lib/sms.ts
import { sendTenantOTPWithTemplate } from '@atlas/sms'

export async function sendContractReadySMS(
  companyId: string,
  mobile: string,
  contractNo: string
) {
  return sendTenantOTPWithTemplate(
    'etebar',
    companyId,
    'contract_ready',
    { mobile, code: contractNo }
  )
}
```

---

## مقایسه نسخه 1.0 و 2.0

### نسخه 1.0 (قبل)

```typescript
// ❌ تنظیمات ثابت برای کل اپلیکیشن
const provider = createSMSProvider('sms-ir', {
  apiKey: process.env.SMS_API_KEY || '',
})

// ❌ نمی‌تواند برای tenant های مختلف استفاده شود
await provider.sendOTP({ mobile, code })
```

### نسخه 2.0 (بعد)

```typescript
// ✅ Config Manager با پشتیبانی multi-tenant
smsConfigManager.registerApp({
  appName: 'payroll',
  tenants: [...]
})

// ✅ ارسال برای app
await sendAppOTP('payroll', { mobile, code })

// ✅ ارسال برای tenant خاص
await sendTenantOTP('payroll', 'ORG_A', { mobile, code })

// ✅ ارسال با template سفارشی
await sendTenantOTPWithTemplate('payroll', 'ORG_A', 'notification', { mobile, code })
```

---

## Migration Guide (برای پروژه‌های موجود)

### Payroll (انجام شد ✅)

```diff
// apps/payroll/lib/sms.ts

- import { createSMSProvider } from '@atlas/sms'
+ import { createAppSMSProvider } from '@atlas/sms'
+ import './sms-config'

- const smsProvider = createSMSProvider('sms-ir', {
-   apiKey: process.env.SMS_API_KEY || '',
-   lineNumber: process.env.SMS_LINE_NUMBER,
-   templateId: process.env.SMS_TEMPLATE_ID,
- })
+ let cachedProvider = null
+ function getProvider() {
+   if (!cachedProvider) {
+     cachedProvider = createAppSMSProvider('payroll')
+   }
+   return cachedProvider
+ }

export async function sendOTPSMS(mobile: string, code: string) {
-   return smsProvider.sendOTP({ mobile, code })
+   const provider = getProvider()
+   if (!provider) {
+     return { success: false, error: 'SMS not configured' }
+   }
+   return provider.sendOTP({ mobile, code })
}
```

### Etebar (TODO)

1. کپی `apps/payroll/lib/sms-config.ts` به `apps/etebar/lib/sms-config.ts`
2. تغییر `appName` از `payroll` به `etebar`
3. به‌روزرسانی `apps/etebar/lib/sms.ts` مشابه payroll
4. افزودن `@atlas/sms` به dependencies
5. تنظیم `.env.local` با tenant های Etebar

---

## چک‌لیست پیاده‌سازی نسخه 2.0

- [x] ایجاد `config-manager.ts` در core
- [x] ایجاد `helpers.ts` در core
- [x] به‌روزرسانی `index.ts` در core
- [x] ایجاد `sms-config.ts` در Payroll
- [x] به‌روزرسانی `sms.ts` در Payroll
- [x] ایجاد `/api/test-sms` در Payroll
- [x] به‌روزرسانی `.env.example`
- [x] نوشتن `SMS_SETUP_GUIDE.md`
- [x] TypeScript typecheck بدون خطا
- [ ] تست با API Key واقعی
- [ ] مستندسازی برای Etebar

---

## مستندات

### فایل‌های مستندات
- `packages/core/sms/README.md` — راهنمای پکیج
- `docs/core/integrations/sms.ir/SMS.IR.md` — مستندات API SMS.IR
- `docs/payroll/SMS_INTEGRATION.md` — یکپارچه‌سازی در Payroll
- `apps/payroll/docs/SMS_SETUP_GUIDE.md` — راهنمای تنظیم و تست (جدید)
- این فایل — خلاصه multi-tenant

---

## نتیجه‌گیری

پکیج `@atlas/sms` نسخه 2.0 با موفقیت پیاده‌سازی شد:

✅ **Multi-tenant** — هر سازمان تنظیمات مستقل  
✅ **Multi-template** — چندین قالب برای هر tenant  
✅ **Environment-based** — تنظیمات از ENV  
✅ **Type-safe** — TypeScript کامل  
✅ **Backward-compatible** — کدهای قدیمی همچنان کار می‌کنند  
✅ **Test-ready** — API endpoint برای تست  
✅ **Documented** — مستندات کامل  

**آماده برای تست با API Key واقعی!** 🚀
