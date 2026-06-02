# راهنمای تنظیم و تست SMS در Payroll

> **تاریخ**: 2 ژوئن 2025  
> **نسخه**: 2.1 (با prefix اختصاصی هر app)

---

## فهرست مطالب

1. [تنظیمات اولیه](#تنظیمات-اولیه)
2. [حالت تک سازمانی (Single-tenant)](#حالت-تک-سازمانی)
3. [حالت چند سازمانی (Multi-tenant)](#حالت-چند-سازمانی)
4. [تست SMS](#تست-sms)
5. [عیب‌یابی](#عیب‌یابی)

---

## تنظیمات اولیه

### 1. دریافت اطلاعات از پنل SMS.IR

وارد پنل خود در https://sms.ir شوید:

#### API Key
- منوی **تنظیمات** > **API**
- کپی کردن **کلید API** (رشته 64 کاراکتری)

#### Line Number (برای ارسال انبوه)
- منوی **خطوط**
- انتخاب خط مورد نظر
- کپی کردن شماره خط (مثال: `30004505000017`)

#### Template ID (برای OTP)
- منوی **قالب‌های پیام**
- ایجاد قالب جدید یا استفاده از قالب موجود
- فرمت قالب OTP:
  ```
  کد تأیید شما: {CODE}
  ```
- کپی کردن **شناسه قالب** (عدد 6 رقمی، مثال: `100000`)

---

## حالت تک سازمانی (Single-tenant)

برای استفاده ساده در یک سازمان/شرکت:

### تنظیم .env.local

```bash
# ==========================================
# Payroll SMS Configuration
# ==========================================

# SMS.IR API Key (اجباری)
PAYROLL_SMS_API_KEY=PN1TVeBeaAehFLJAKU4XdfpsFXsQguYfleO0bV4ceh6diTZid2hRXza3uSkBbDef

# Line Number برای ارسال انبوه (اختیاری)
PAYROLL_SMS_LINE_NUMBER=30004505000017

# Template ID برای OTP (اختیاری)
PAYROLL_SMS_TEMPLATE_ID=100000

# محیط (برای تست development را قرار دهید)
NODE_ENV=development
```

### استفاده در کد

```typescript
import { sendOTPSMS, sendBulkSMS } from '@/lib/sms'

// ارسال OTP
const result = await sendOTPSMS('09123456789', '123456')

// ارسال پیامک انبوه
const result = await sendBulkSMS(
  ['09123456789', '09987654321'],
  'فیش حقوقی شما آماده است'
)
```

---

## حالت چند سازمانی (Multi-tenant)

برای سیستم‌هایی که چند سازمان دارند:

### ساختار Tenant

هر tenant (سازمان) می‌تواند:
- API Key مخصوص خود داشته باشد
- شماره خط مخصوص داشته باشد
- چندین Template مختلف داشته باشد (OTP، اطلاع‌رسانی، یادآوری، ...)

### تنظیم .env.local

```bash
# تنظیمات پیش‌فرض Payroll (اختیاری)
PAYROLL_SMS_API_KEY=default_api_key
PAYROLL_SMS_LINE_NUMBER=30001111
PAYROLL_SMS_TEMPLATE_ID=100000

# Tenant 1: سازمان الف
PAYROLL_TENANT_SMS_ORG_A=abc123key:30004505:100000,100001|otp,notification

# Tenant 2: سازمان ب
PAYROLL_TENANT_SMS_ORG_B=def456key:30005678:200000,200001,200002|otp,payslip,reminder

# Tenant 3: سازمان ج
PAYROLL_TENANT_SMS_ORG_C=ghi789key:30009999:300000|otp
```

### فرمت Tenant Config

```
PAYROLL_TENANT_SMS_<TENANT_ID>=<API_KEY>:<LINE_NUMBER>:<TEMPLATE_IDS>|<TEMPLATE_NAMES>
```

**مثال**:
```
PAYROLL_TENANT_SMS_ORG_A=abc123:30001234:100000,100001|otp,notification
```

- `TENANT_ID`: `ORG_A`
- `API_KEY`: `abc123`
- `LINE_NUMBER`: `30001234`
- `TEMPLATE_IDS`: `100000,100001`
- `TEMPLATE_NAMES`: `otp,notification`

### استفاده در کد

```typescript
import { sendTenantOTP, sendTenantBulk, sendTenantOTPWithTemplate } from '@atlas/sms'

// ارسال OTP برای tenant مشخص
const result = await sendTenantOTP(
  'payroll',
  'ORG_A',
  { mobile: '09123456789', code: '123456' }
)

// ارسال OTP با template مشخص
const result = await sendTenantOTPWithTemplate(
  'payroll',
  'ORG_A',
  'notification',  // نام template
  { mobile: '09123456789', code: '123456' }
)

// ارسال انبوه برای tenant
const result = await sendTenantBulk(
  'payroll',
  'ORG_A',
  {
    mobiles: ['09123456789'],
    message: 'پیام شما'
  }
)
```

---

## تست SMS

### روش 1: API Endpoint (پیشنهادی)

#### بررسی وضعیت تنظیمات

```bash
curl http://localhost:3003/api/test-sms
```

خروجی نمونه:
```json
{
  "configured": true,
  "appName": "payroll",
  "tenants": [
    {
      "tenantId": "ORG_A",
      "isActive": true,
      "hasLineNumber": true,
      "templates": [
        { "id": "template_1", "name": "otp" },
        { "id": "template_2", "name": "notification" }
      ]
    }
  ],
  "environment": "development"
}
```

#### تست ارسال OTP

```bash
curl -X POST http://localhost:3003/api/test-sms \
  -H "Content-Type: application/json" \
  -d '{
    "type": "otp",
    "mobile": "09123456789",
    "code": "123456"
  }'
```

خروجی در حالت development:
```json
{
  "success": true,
  "message": "OTP logged (dev mode)"
}
```

در console:
```
[SMS.IR Dev Mode] To: 09123456789
[SMS.IR Dev Mode] OTP Code: 123456
```

#### تست ارسال انبوه

```bash
curl -X POST http://localhost:3003/api/test-sms \
  -H "Content-Type: application/json" \
  -d '{
    "type": "bulk",
    "mobiles": ["09123456789", "09987654321"],
    "message": "این یک پیام تستی است"
  }'
```

### روش 2: از داخل API موجود

در development، OTP در console نمایش داده می‌شود:

```bash
curl -X POST http://localhost:3003/api/auth/otp/send \
  -H "Content-Type: application/json" \
  -d '{"nationalCode":"1234567890"}'
```

لاگ در console:
```
[SMS.IR Dev Mode] To: 09123456789
[SMS.IR Dev Mode] OTP Code: 123456
```

---

## تست در Production

### تغییر به حالت Production

```bash
# در .env.local یا .env.production
NODE_ENV=production
```

⚠️ **هشدار**: در حالت production، پیامک واقعی ارسال می‌شود و از اعتبار شما کسر می‌شود!

### تست با شماره خودتان

```bash
curl -X POST http://localhost:3003/api/test-sms \
  -H "Content-Type: application/json" \
  -d '{
    "type": "otp",
    "mobile": "09YOUR_NUMBER",
    "code": "123456"
  }'
```

باید پیامک را دریافت کنید.

---

## عیب‌یابی

### مشکل: پیامک ارسال نمی‌شود

**علت 1**: API Key اشتباه یا منقضی شده

```bash
# بررسی API Key
echo $PAYROLL_SMS_API_KEY
# باید 64 کاراکتر باشد
```

**حل**: API Key جدید از پنل SMS.IR دریافت کنید

---

**علت 2**: Template ID نامعتبر

```bash
# بررسی Template
echo $PAYROLL_SMS_TEMPLATE_ID
```

**حل**: از پنل SMS.IR، قالب را بررسی کنید

---

**علت 3**: محیط development است

```bash
echo $NODE_ENV
# اگر development باشد، پیامک فقط لاگ می‌شود
```

**حل**: برای ارسال واقعی، `NODE_ENV=production` قرار دهید

---

**علت 4**: موبایل نامعتبر

خطا:
```json
{
  "success": false,
  "error": "شماره موبایل باید 11 رقم و با 09 شروع شود"
}
```

**حل**: فرمت صحیح: `09XXXXXXXXX` (11 رقم)

---

### مشکل: Tenant پیدا نمی‌شود

```json
{
  "success": false,
  "error": "SMS not configured for tenant: ORG_A"
}
```

**علت**: تنظیمات tenant اشتباه یا وجود ندارد

**حل**:
1. بررسی `.env.local` برای `PAYROLL_TENANT_SMS_ORG_A`
2. فرمت صحیح: `apiKey:lineNumber:templateIds|templateNames`
3. Restart server

---

## تنظیمات سایر اپلیکیشن‌ها

### Etebar

```bash
# تنظیمات پایه Etebar
ETEBAR_SMS_API_KEY=...
ETEBAR_SMS_LINE_NUMBER=...
ETEBAR_SMS_TEMPLATE_ID=...

# Tenant های Etebar (شرکت‌ها)
ETEBAR_TENANT_SMS_COMPANY_A=key:line:100000,100001|otp,contract_ready
ETEBAR_TENANT_SMS_COMPANY_B=key:line:200000,200001|otp,payment_reminder
```

### AI Print

```bash
# تنظیمات AI Print
AI_PRINT_SMS_API_KEY=...
AI_PRINT_SMS_LINE_NUMBER=...
AI_PRINT_SMS_TEMPLATE_ID=...
```

---

## چک‌لیست راه‌اندازی

### حالت Single-tenant

- [ ] دریافت API Key از پنل SMS.IR
- [ ] دریافت Line Number (برای bulk SMS)
- [ ] ایجاد Template OTP
- [ ] تنظیم `.env.local` با prefix `PAYROLL_`
- [ ] Restart server: `docker restart atlas-payroll-dev`
- [ ] تست با `curl http://localhost:3003/api/test-sms`
- [ ] تست ارسال: `curl -X POST http://localhost:3003/api/test-sms ...`
- [ ] بررسی لاگ‌ها در console
- [ ] تست در production (با شماره خودتان)

### حالت Multi-tenant

- [ ] دریافت API Key برای هر tenant
- [ ] دریافت Line Number برای هر tenant
- [ ] ایجاد Template های مورد نیاز
- [ ] تنظیم `PAYROLL_TENANT_SMS_*` در `.env.local`
- [ ] Restart server
- [ ] بررسی config با `GET /api/test-sms`
- [ ] تست برای هر tenant
- [ ] تست template های مختلف

---

## نکات مهم

### 🔐 امنیت

⚠️ **هرگز API Key را commit نکنید!**

```bash
# .gitignore باید شامل این موارد باشد:
.env.local
.env.production
.env*.local
```

### 📝 Prefix اختصاصی

هر اپلیکیشن prefix مخصوص خود را دارد:
- Payroll: `PAYROLL_SMS_*` و `PAYROLL_TENANT_SMS_*`
- Etebar: `ETEBAR_SMS_*` و `ETEBAR_TENANT_SMS_*`
- AI Print: `AI_PRINT_SMS_*`

این باعث می‌شود همه اپلیکیشن‌ها از یک فایل `.env` استفاده کنند بدون تداخل.

---

## مراجع

- **مستندات SMS.IR**: `docs/core/integrations/sms.ir/SMS.IR.md`
- **مستندات پکیج SMS**: `packages/core/sms/README.md`
- **یکپارچه‌سازی Payroll**: `docs/payroll/SMS_INTEGRATION.md`
- **خلاصه Multi-tenant**: `docs/core/integrations/SMS_MULTI_TENANT_SUMMARY.md`
- **پنل SMS.IR**: https://sms.ir
