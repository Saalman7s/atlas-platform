# یکپارچه‌سازی SMS در Payroll

> **تاریخ**: 2 ژوئن 2025  
> **وضعیت**: ✅ پیاده‌سازی شد

---

## معماری

پروژه Payroll از پکیج مشترک `@atlas/sms` برای ارسال پیامک استفاده می‌کند. این پکیج در `packages/core/sms` قرار دارد و از معماری provider-based استفاده می‌کند که امکان اضافه کردن سرویس‌های مختلف SMS را فراهم می‌کند.

```
packages/core/sms/
├── src/
│   ├── types.ts              # Type definitions
│   ├── factory.ts            # Provider factory
│   ├── providers/
│   │   └── sms-ir.ts         # SMS.IR implementation
│   └── index.ts              # Main exports
├── package.json
├── tsconfig.json
└── README.md
```

---

## استفاده در Payroll

### فایل‌های مرتبط

**پکیج هسته**:
- `packages/core/sms/` — پکیج اصلی SMS

**در Payroll**:
- `apps/payroll/lib/sms.ts` — Wrapper functions برای استفاده در Payroll
- `apps/payroll/app/api/auth/otp/send/route.ts` — ارسال OTP

### نصب

پکیج به‌صورت workspace dependency به payroll اضافه شده:

```json
{
  "dependencies": {
    "@atlas/sms": "workspace:*"
  }
}
```

### تنظیمات محیطی

در `.env.local` یا `.env.production`:

```bash
# SMS.IR API Key (اجباری)
SMS_API_KEY=your_api_key_here

# شماره خط برای ارسال انبوه (اختیاری)
SMS_LINE_NUMBER=30004505000017

# Template ID برای OTP (اختیاری، پیش‌فرض در پنل SMS.IR)
SMS_TEMPLATE_ID=100000

# محیط اجرا (برای حالت development، پیامک‌ها در console لاگ می‌شوند)
NODE_ENV=development
```

---

## مثال‌های استفاده

### 1. ارسال OTP

```typescript
import { sendOTPSMS } from '@/lib/sms'

const result = await sendOTPSMS('09123456789', '123456')

if (result.success) {
  console.log('OTP sent successfully')
} else {
  console.error('Failed:', result.error)
}
```

### 2. ارسال پیامک انبوه

```typescript
import { sendBulkSMS } from '@/lib/sms'

const mobiles = ['09123456789', '09987654321']
const message = 'فیش حقوقی شما آماده است'

const result = await sendBulkSMS(mobiles, message)

if (result.success) {
  console.log('Bulk SMS sent')
} else {
  console.error('Failed:', result.error)
}
```

### 3. ارسال زمان‌بندی‌شده

```typescript
import { sendScheduledSMS } from '@/lib/sms'

// ارسال در 24 ساعت آینده
const sendTime = Math.floor(Date.now() / 1000) + (24 * 60 * 60)

const result = await sendScheduledSMS(
  ['09123456789'],
  'یادآوری: فردا آخرین مهلت است',
  sendTime
)
```

### 4. استفاده مستقیم از Provider

اگر نیاز به کنترل بیشتری دارید:

```typescript
import { SMSIRProvider } from '@atlas/sms'

const provider = new SMSIRProvider({
  apiKey: process.env.SMS_API_KEY || '',
  templateId: '100000'
})

// استفاده از template سفارشی
const result = await provider.sendVerify({
  mobile: '09123456789',
  templateId: 200000,
  parameters: [
    { name: 'NAME', value: 'علی احمدی' },
    { name: 'AMOUNT', value: '5000000' },
    { name: 'DATE', value: '1403/03/13' }
  ]
})
```

---

## ویژگی‌های پکیج @atlas/sms

### ✅ پشتیبانی از چند Provider

```typescript
import { createSMSProvider } from '@atlas/sms'

// SMS.IR (فعلی)
const smsIR = createSMSProvider('sms-ir', { apiKey: '...' })

// Kavenegar (آینده)
// const kavenegar = createSMSProvider('kavenegar', { apiKey: '...' })
```

### ✅ Type Safety کامل

```typescript
interface SMSResponse {
  success: boolean
  message?: string
  error?: string
  data?: unknown
}

interface OTPParams {
  mobile: string  // فرمت: 09XXXXXXXXX
  code: string    // 6 رقم
}
```

### ✅ Validation خودکار

پکیج شماره‌های موبایل را قبل از ارسال بررسی می‌کند:

```typescript
// ✅ معتبر
await sendOTPSMS('09123456789', '123456')

// ❌ نامعتبر - خطا قبل از فراخوانی API
await sendOTPSMS('912345678', '123456')
// Error: شماره موبایل باید 11 رقم و با 09 شروع شود
```

### ✅ حالت Development

در محیط development، پیامک‌ها ارسال نمی‌شوند و در console نمایش داده می‌شوند:

```
[SMS.IR Dev Mode] To: 09123456789
[SMS.IR Dev Mode] OTP Code: 123456
```

---

## محدودیت‌های SMS.IR

### Rate Limits
- **Bulk SMS**: حداکثر 100 گیرنده در هر درخواست
- **Scheduled SMS**: حداقل 1 ساعت، حداکثر 365 روز آینده

### Status Codes
| کد | توضیح |
|---|---|
| `1` | موفق |
| `400` | خطای منطقی |
| `401` | خطای احراز هویت |
| `429` | درخواست بیش از حد |
| `500` | خطای سرور |

### IP Whitelisting

در صورت استفاده از محدودیت IP، این آدرس‌ها را مجاز کنید:
- اصلی: `185.211.56.44`
- پشتیبان: `78.158.166.99`

---

## خطایابی

### مشکل: پیامک ارسال نمی‌شود

**بررسی 1**: API Key صحیح است؟
```bash
echo $SMS_API_KEY
# باید یک رشته 64 کاراکتری باشد
```

**بررسی 2**: محیط production است؟
```bash
echo $NODE_ENV
# در development پیامک‌ها فقط لاگ می‌شوند
```

**بررسی 3**: لاگ‌های خطا
```typescript
const result = await sendOTPSMS(mobile, code)
if (!result.success) {
  console.error('[SMS Error]', result.error)
}
```

### مشکل: Template ID نامعتبر

```bash
# در پنل SMS.IR بررسی کنید که template ساخته شده باشد
SMS_TEMPLATE_ID=100000  # شناسه صحیح را وارد کنید
```

### مشکل: Line Number نیاز است

برای ارسال انبوه، باید شماره خط تنظیم شود:

```bash
SMS_LINE_NUMBER=30004505000017
```

---

## افزودن Provider جدید

برای اضافه کردن سرویس SMS جدید (مثلاً Kavenegar):

### 1. ایجاد فایل Provider

```typescript
// packages/core/sms/src/providers/kavenegar.ts
import type { SMSProvider, SMSConfig } from '../types'

export class KavenegarProvider implements SMSProvider {
  constructor(config: SMSConfig) {
    // Initialize
  }

  async sendOTP(params: OTPParams): Promise<SMSResponse> {
    // Implementation
  }

  async sendBulk(params: BulkSMSParams): Promise<SMSResponse> {
    // Implementation
  }
}
```

### 2. اضافه به Factory

```typescript
// packages/core/sms/src/factory.ts
import { KavenegarProvider } from './providers/kavenegar'

export type SMSProviderType = 'sms-ir' | 'kavenegar'

export function createSMSProvider(provider: SMSProviderType, config: SMSConfig) {
  switch (provider) {
    case 'sms-ir':
      return new SMSIRProvider(config)
    case 'kavenegar':
      return new KavenegarProvider(config)
    default:
      throw new Error(`Unknown provider: ${provider}`)
  }
}
```

### 3. استفاده در Payroll

```typescript
// apps/payroll/lib/sms.ts
const smsProvider = createSMSProvider('kavenegar', {
  apiKey: process.env.KAVENEGAR_API_KEY || '',
})
```

---

## تست‌ها

### تست دستی

```bash
# در محیط development
curl -X POST http://localhost:3003/api/auth/otp/send \
  -H "Content-Type: application/json" \
  -d '{"nationalCode":"1234567890"}'

# چک کنید که در console لاگ شده باشد:
# [SMS.IR Dev Mode] To: 09123456789
# [SMS.IR Dev Mode] OTP Code: 123456
```

### تست Production

```bash
# تنظیم متغیرهای محیطی
export NODE_ENV=production
export SMS_API_KEY=your_real_api_key

# ارسال درخواست
curl -X POST https://payroll.example.com/api/auth/otp/send \
  -H "Content-Type: application/json" \
  -d '{"nationalCode":"1234567890"}'
```

---

## مستندات بیشتر

- **مستندات کامل SMS.IR**: `docs/core/integrations/sms.ir/SMS.IR.md`
- **README پکیج**: `packages/core/sms/README.md`
- **نحوه احراز هویت**: `docs/payroll/AUTH_FLOW.md`

---

**خلاصه**: پکیج `@atlas/sms` یک abstraction layer برای سرویس‌های SMS است که در حال حاضر از SMS.IR پشتیبانی می‌کند و می‌تواند به راحتی برای سرویس‌های دیگر توسعه یابد.
