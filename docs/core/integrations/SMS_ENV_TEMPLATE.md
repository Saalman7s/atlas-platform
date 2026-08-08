# تنظیمات Environment Variables برای SMS در تمام اپلیکیشن‌ها

> **تاریخ**: 2 ژوئن 2025  
> **نسخه**: 2.1

---

## فلسفه طراحی

همه اپلیکیشن‌های Atlas Platform از یک فایل `.env` مشترک استفاده می‌کنند. برای جلوگیری از تداخل، هر app از **prefix اختصاصی** خود استفاده می‌کند.

---

## فرمت کلی

### Single-tenant (تک سازمانی)

```bash
<APP_NAME>_SMS_PROVIDER=...         # اختیاری، sms-ir | melipayamak (پیش‌فرض: sms-ir)
<APP_NAME>_SMS_API_KEY=...
<APP_NAME>_SMS_API_URL=...          # اختیاری
<APP_NAME>_SMS_LINE_NUMBER=...      # اختیاری
<APP_NAME>_SMS_TEMPLATE_ID=...      # اختیاری
```

> برای `melipayamak`، مقدار `<APP_NAME>_SMS_API_KEY` باید به‌صورت `username:password` تنظیم شود (چون این provider به‌جای یک کلید واحد، از نام کاربری و رمز عبور پنل استفاده می‌کند) و `<APP_NAME>_SMS_TEMPLATE_ID` معادل `bodyId` الگوی تعریف‌شده در پنل ملی پیامک است.

### Multi-tenant (چند سازمانی)

```bash
<APP_NAME>_TENANT_SMS_<TENANT_ID>=apiKey:lineNumber:templateIds|templateNames
```

---

## اپلیکیشن‌های موجود

### 1. Payroll

**Single-tenant:**
```bash
PAYROLL_SMS_API_KEY=PN1TVeBeaAehFLJAKU4XdfpsFXsQguYfleO0bV4ceh6diTZid2hRXza3uSkBbDef
PAYROLL_SMS_LINE_NUMBER=30004505000017
PAYROLL_SMS_TEMPLATE_ID=100000
```

**Multi-tenant:**
```bash
PAYROLL_TENANT_SMS_ORG1=abc123:30001234:100000,100001|otp,notification
PAYROLL_TENANT_SMS_ORG2=def456:30005678:200000,200001|otp,payslip
```

**استفاده:**
```typescript
import { sendOTPSMS } from '@/lib/sms'
await sendOTPSMS('09123456789', '123456')
```

---

### 2. Etebar

**Single-tenant:**
```bash
ETEBAR_SMS_API_KEY=your_api_key_here
ETEBAR_SMS_LINE_NUMBER=30004505000017
ETEBAR_SMS_TEMPLATE_ID=100000
```

**Multi-tenant (شرکت‌ها):**
```bash
ETEBAR_TENANT_SMS_COMPANY_A=abc123:30001234:100000,100001,100002|otp,contract_ready,payment_due
ETEBAR_TENANT_SMS_COMPANY_B=def456:30005678:200000,200001|otp,invoice_sent
ETEBAR_TENANT_SMS_COMPANY_C=ghi789:30009999:300000|otp
```

**پیشنهاد template ها:**
- `otp` — کد تأیید
- `contract_ready` — قرارداد آماده است
- `payment_due` — یادآوری پرداخت
- `invoice_sent` — فاکتور ارسال شد
- `document_approved` — سند تأیید شد

**استفاده:**
```typescript
// apps/etebar/lib/sms-config.ts
import { smsConfigManager } from '@atlas/sms'

export function initEtebarSMSConfig() {
  smsConfigManager.registerApp({
    appName: 'etebar',
    defaultConfig: {
      apiKey: process.env.ETEBAR_SMS_API_KEY || '',
      lineNumber: process.env.ETEBAR_SMS_LINE_NUMBER,
      templateId: process.env.ETEBAR_SMS_TEMPLATE_ID,
    },
    tenants: parseTenantsFromEnv('ETEBAR_TENANT_SMS_'),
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

### 3. AI Print

**Single-tenant:**
```bash
AI_PRINT_SMS_API_KEY=your_api_key_here
AI_PRINT_SMS_LINE_NUMBER=30004505000017
AI_PRINT_SMS_TEMPLATE_ID=100000
```

**پیشنهاد template ها:**
- `otp` — کد تأیید
- `order_ready` — سفارش آماده است
- `print_completed` — چاپ تکمیل شد
- `delivery_sent` — ارسال شد

**استفاده:**
```typescript
// services/ai-print-api/src/sms/sms.module.ts
import { Module } from '@nestjs/common'
import { SmsService } from './sms.service'

@Module({
  providers: [SmsService],
  exports: [SmsService],
})
export class SmsModule {}

// services/ai-print-api/src/sms/sms.service.ts
import { Injectable } from '@nestjs/common'
import { createSMSProvider, SMSProvider } from '@atlas/sms'

@Injectable()
export class SmsService {
  private provider: SMSProvider

  constructor() {
    const config = {
      apiKey: process.env.AI_PRINT_SMS_API_KEY || '',
      lineNumber: process.env.AI_PRINT_SMS_LINE_NUMBER,
      templateId: process.env.AI_PRINT_SMS_TEMPLATE_ID,
    }
    
    this.provider = createSMSProvider('sms-ir', config)
  }

  async sendOrderReadySMS(mobile: string, orderId: string) {
    return this.provider.sendVerify({
      mobile,
      templateId: parseInt(process.env.AI_PRINT_SMS_TEMPLATE_ID || '100000'),
      parameters: [
        { name: 'ORDER_ID', value: orderId }
      ]
    })
  }
}
```

---

### 4. Aatilis Panel

**Single-tenant:**
```bash
AATILIS_SMS_API_KEY=your_api_key_here
AATILIS_SMS_LINE_NUMBER=30004505000017
AATILIS_SMS_TEMPLATE_ID=100000
```

---

## فایل .env.local نمونه (کامل)

```bash
# ==========================================
# Payroll SMS
# ==========================================
PAYROLL_SMS_API_KEY=payroll_api_key_here
PAYROLL_SMS_LINE_NUMBER=30001111
PAYROLL_SMS_TEMPLATE_ID=100000

# Payroll Tenants (اختیاری)
# PAYROLL_TENANT_SMS_ORG1=key:line:templates|names

# ==========================================
# Etebar SMS
# ==========================================
ETEBAR_SMS_API_KEY=etebar_api_key_here
ETEBAR_SMS_LINE_NUMBER=30002222
ETEBAR_SMS_TEMPLATE_ID=100000

# Etebar Tenants (شرکت‌ها)
ETEBAR_TENANT_SMS_COMPANY_A=key1:30001234:100000,100001|otp,contract_ready
ETEBAR_TENANT_SMS_COMPANY_B=key2:30005678:200000,200001|otp,invoice_sent

# ==========================================
# AI Print SMS
# ==========================================
AI_PRINT_SMS_API_KEY=ai_print_api_key_here
AI_PRINT_SMS_LINE_NUMBER=30003333
AI_PRINT_SMS_TEMPLATE_ID=100000

# ==========================================
# Aatilis SMS
# ==========================================
AATILIS_SMS_API_KEY=aatilis_api_key_here
AATILIS_SMS_LINE_NUMBER=30004444
AATILIS_SMS_TEMPLATE_ID=100000

# ==========================================
# Global Settings
# ==========================================
NODE_ENV=development
```

---

## پیاده‌سازی برای App جدید

### گام 1: ایجاد Config File

```typescript
// apps/your-app/lib/sms-config.ts
import { smsConfigManager } from '@atlas/sms'

export function initYourAppSMSConfig() {
  smsConfigManager.registerApp({
    appName: 'your-app',
    defaultConfig: {
      provider: (process.env.YOUR_APP_SMS_PROVIDER as 'sms-ir' | 'melipayamak') || 'sms-ir',
      apiKey: process.env.YOUR_APP_SMS_API_KEY || '',
      lineNumber: process.env.YOUR_APP_SMS_LINE_NUMBER,
      templateId: process.env.YOUR_APP_SMS_TEMPLATE_ID,
    },
    // اگر multi-tenant است:
    // tenants: parseTenantsFromEnv('YOUR_APP_TENANT_SMS_'),
  })
}

// Auto-initialize
if (typeof window === 'undefined') {
  initYourAppSMSConfig()
}
```

### گام 2: ایجاد SMS Helper

```typescript
// apps/your-app/lib/sms.ts
import { createAppSMSProvider } from '@atlas/sms'
import type { SMSResponse } from '@atlas/sms'
import './sms-config'

let cachedProvider: ReturnType<typeof createAppSMSProvider> | null = null

function getProvider() {
  if (!cachedProvider) {
    cachedProvider = createAppSMSProvider('your-app')
  }
  return cachedProvider
}

export async function sendOTPSMS(mobile: string, code: string): Promise<SMSResponse> {
  const provider = getProvider()
  if (!provider) {
    return { success: false, error: 'SMS not configured' }
  }
  return provider.sendOTP({ mobile, code })
}
```

### گام 3: تنظیم Environment

```bash
# .env.local
YOUR_APP_SMS_API_KEY=...
YOUR_APP_SMS_LINE_NUMBER=...
YOUR_APP_SMS_TEMPLATE_ID=...
```

### گام 4: اضافه به package.json

```json
{
  "dependencies": {
    "@atlas/sms": "workspace:*"
  }
}
```

---

## Helper Function برای Parse

برای استفاده مجدد در همه apps:

```typescript
// پیشنهاد: packages/core/sms/src/env-parser.ts
export function parseTenantsFromEnv(prefix: string) {
  const tenants = []
  const pattern = new RegExp(`^${prefix}(.+)$`)
  
  for (const [key, value] of Object.entries(process.env)) {
    const match = key.match(pattern)
    if (match && value) {
      const tenantId = match[1]
      const config = parseTenantConfig(tenantId, value)
      if (config) tenants.push(config)
    }
  }
  
  return tenants.length > 0 ? tenants : undefined
}

function parseTenantConfig(tenantId: string, configString: string) {
  const [apiKey, lineNumber, templatesStr] = configString.split(':')
  const [templateIds, templateNames] = templatesStr.split('|')
  
  const templates = templateIds.split(',').map((id, idx) => ({
    id: `template_${idx + 1}`,
    templateId: parseInt(id.trim()),
    name: templateNames?.split(',')[idx]?.trim() || `template_${idx + 1}`,
  }))

  return {
    tenantId,
    apiKey,
    lineNumber: lineNumber || undefined,
    templates,
    isActive: true,
  }
}
```

استفاده:
```typescript
import { parseTenantsFromEnv } from '@atlas/sms/env-parser'

smsConfigManager.registerApp({
  appName: 'etebar',
  tenants: parseTenantsFromEnv('ETEBAR_TENANT_SMS_'),
})
```

---

## بهترین روش‌ها (Best Practices)

### ✅ استفاده از Prefix

```bash
# ✅ درست
PAYROLL_SMS_API_KEY=...
ETEBAR_SMS_API_KEY=...

# ❌ اشتباه
SMS_API_KEY=...  # باعث تداخل می‌شود
```

### ✅ Naming Convention

```bash
# App level
<APP_NAME>_SMS_API_KEY
<APP_NAME>_SMS_LINE_NUMBER
<APP_NAME>_SMS_TEMPLATE_ID

# Tenant level
<APP_NAME>_TENANT_SMS_<TENANT_ID>
```

### ✅ Template Names

از نام‌های معنی‌دار استفاده کنید:
```bash
# ✅ درست
otp,contract_ready,payment_due

# ❌ اشتباه
template1,template2,t3
```

### ✅ Documentation

برای هر app، template های موجود را مستند کنید:

```typescript
/**
 * Available SMS Templates for Etebar:
 * - otp: کد تأیید ورود
 * - contract_ready: قرارداد آماده است
 * - payment_due: یادآوری پرداخت
 */
```

---

## چک‌لیست

- [ ] Prefix اختصاصی برای app انتخاب شده
- [ ] متغیرهای محیطی در `.env.local` تنظیم شده
- [ ] Config file ایجاد شده (`sms-config.ts`)
- [ ] Helper functions ایجاد شده (`sms.ts`)
- [ ] پکیج `@atlas/sms` به dependencies اضافه شده
- [ ] Template های مورد نیاز در SMS.IR ساخته شده
- [ ] API endpoint تست ایجاد شده (اختیاری)
- [ ] مستندات نوشته شده

---

## مراجع

- **Template Config Payroll**: `apps/payroll/lib/sms-config.ts`
- **مستندات Core**: `packages/core/sms/README.md`
- **راهنمای تنظیم Payroll**: `apps/payroll/docs/SMS_SETUP_GUIDE.md`
- **خلاصه Multi-tenant**: `docs/core/integrations/SMS_MULTI_TENANT_SUMMARY.md`
