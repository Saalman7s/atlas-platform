# خلاصه پیاده‌سازی پکیج @atlas/sms

> **تاریخ**: 2 ژوئن 2025  
> **وضعیت**: ✅ کامل شد

---

## تغییرات انجام شده

### 1. ایجاد پکیج @atlas/sms در Core

**مسیر**: `packages/core/sms/`

**فایل‌های ایجاد شده**:
- `package.json` — تنظیمات پکیج
- `tsconfig.json` — تنظیمات TypeScript
- `README.md` — مستندات کامل
- `src/types.ts` — Type definitions برای همه providers
- `src/factory.ts` — Factory function برای ساخت provider
- `src/providers/sms-ir.ts` — پیاده‌سازی کامل SMS.IR
- `src/index.ts` — Exports اصلی

### 2. ساختار قابل توسعه

پکیج طراحی شده تا provider های جدید به راحتی اضافه شوند:

```
packages/core/sms/
├── src/
│   ├── types.ts           # Interface مشترک
│   ├── factory.ts         # createSMSProvider()
│   ├── providers/
│   │   ├── sms-ir.ts      # ✅ پیاده‌سازی شد
│   │   ├── kavenegar.ts   # 🚧 آینده
│   │   └── custom.ts      # 🚧 آینده
│   └── index.ts
└── README.md
```

### 3. ویژگی‌های پکیج

#### ✅ Provider-based Architecture
```typescript
import { createSMSProvider } from '@atlas/sms'

const sms = createSMSProvider('sms-ir', {
  apiKey: process.env.SMS_API_KEY || '',
  lineNumber: process.env.SMS_LINE_NUMBER,
  templateId: process.env.SMS_TEMPLATE_ID,
})
```

#### ✅ Type Safety کامل
```typescript
interface SMSProvider {
  sendOTP(params: OTPParams): Promise<SMSResponse>
  sendBulk(params: BulkSMSParams): Promise<SMSResponse>
  sendVerify?(params: VerifySMSParams): Promise<SMSResponse>
}
```

#### ✅ Validation خودکار
```typescript
// شماره موبایل قبل از ارسال اعتبارسنجی می‌شود
// فرمت: 09XXXXXXXXX (11 رقم)
```

#### ✅ Development Mode
```typescript
// در محیط development، پیامک‌ها در console لاگ می‌شوند
if (process.env.NODE_ENV === 'development') {
  console.log('[SMS.IR Dev Mode] To:', mobile)
  console.log('[SMS.IR Dev Mode] Code:', code)
}
```

### 4. پیاده‌سازی SMS.IR

**ویژگی‌های پیاده‌سازی شده**:
- ✅ Send OTP (با template)
- ✅ Send Bulk SMS
- ✅ Send Verify (template سفارشی)
- ✅ Scheduled SMS (زمان‌بندی‌شده)
- ✅ Error handling
- ✅ Rate limiting awareness
- ✅ Mobile validation

**مستندات مرجع**: `docs/core/integrations/sms.ir/SMS.IR.md`

### 5. یکپارچه‌سازی با Payroll

**فایل به‌روز شده**: `apps/payroll/lib/sms.ts`

**قبل**:
```typescript
// پیاده‌سازی مستقیم SMS.IR در فایل
export async function sendOTPSMS(mobile, code) {
  const response = await fetch('https://api.sms.ir/v1/send/verify', {
    // ...
  })
}
```

**بعد**:
```typescript
// استفاده از پکیج مشترک
import { createSMSProvider } from '@atlas/sms'

const smsProvider = createSMSProvider('sms-ir', {
  apiKey: process.env.SMS_API_KEY || '',
  lineNumber: process.env.SMS_LINE_NUMBER,
  templateId: process.env.SMS_TEMPLATE_ID,
})

export async function sendOTPSMS(mobile, code) {
  return smsProvider.sendOTP({ mobile, code })
}
```

**مزایا**:
- کد تمیزتر و قابل نگهداری
- Type safety کامل
- قابلیت استفاده مجدد در سایر اپلیکیشن‌ها
- تست‌پذیری بهتر

### 6. Dependency Management

**اضافه شده به**: `apps/payroll/package.json`

```json
{
  "dependencies": {
    "@atlas/sms": "workspace:*"
  }
}
```

---

## API Reference

### Factory Function

```typescript
createSMSProvider(
  provider: 'sms-ir' | 'kavenegar' | 'custom',
  config: SMSConfig
): SMSProvider
```

### SMSConfig

```typescript
interface SMSConfig {
  apiKey: string          // اجباری
  apiUrl?: string         // اختیاری (پیش‌فرض: https://api.sms.ir/v1)
  lineNumber?: string     // برای bulk SMS
  templateId?: string     // برای OTP
}
```

### Methods

```typescript
// ارسال OTP
sendOTP(params: { mobile: string; code: string }): Promise<SMSResponse>

// ارسال انبوه
sendBulk(params: { 
  mobiles: string[]; 
  message: string;
  sendDateTime?: number;
}): Promise<SMSResponse>

// ارسال با template (SMS.IR only)
sendVerify(params: {
  mobile: string;
  templateId: number;
  parameters: Array<{ name: string; value: string }>;
}): Promise<SMSResponse>
```

### Response

```typescript
interface SMSResponse {
  success: boolean
  message?: string
  error?: string
  data?: unknown
}
```

---

## متغیرهای محیطی

```bash
# اجباری
SMS_API_KEY=your_api_key_here

# اختیاری
SMS_LINE_NUMBER=30004505000017
SMS_TEMPLATE_ID=100000
NODE_ENV=development
```

---

## استفاده در پروژه‌های دیگر

### Etebar

```typescript
// apps/etebar/lib/sms.ts
import { createSMSProvider } from '@atlas/sms'

const sms = createSMSProvider('sms-ir', {
  apiKey: process.env.SMS_API_KEY || '',
  templateId: process.env.SMS_TEMPLATE_ID,
})

export async function sendContractNotification(mobile: string, contractNo: string) {
  return sms.sendVerify({
    mobile,
    templateId: 200000,
    parameters: [
      { name: 'CONTRACT_NO', value: contractNo }
    ]
  })
}
```

### AI Print API (NestJS)

```typescript
// services/ai-print-api/src/sms/sms.service.ts
import { Injectable } from '@nestjs/common'
import { createSMSProvider, SMSProvider } from '@atlas/sms'

@Injectable()
export class SmsService {
  private provider: SMSProvider

  constructor() {
    this.provider = createSMSProvider('sms-ir', {
      apiKey: process.env.SMS_API_KEY || '',
    })
  }

  async sendPrintReadyNotification(mobile: string, orderId: string) {
    return this.provider.sendVerify({
      mobile,
      templateId: 300000,
      parameters: [
        { name: 'ORDER_ID', value: orderId }
      ]
    })
  }
}
```

---

## افزودن Provider جدید

### مثال: Kavenegar

```typescript
// packages/core/sms/src/providers/kavenegar.ts
import type { SMSProvider, SMSConfig, OTPParams, SMSResponse } from '../types'

export class KavenegarProvider implements SMSProvider {
  private apiKey: string
  private apiUrl: string

  constructor(config: SMSConfig) {
    this.apiKey = config.apiKey
    this.apiUrl = config.apiUrl || 'https://api.kavenegar.com/v1'
  }

  async sendOTP(params: OTPParams): Promise<SMSResponse> {
    try {
      const url = `${this.apiUrl}/${this.apiKey}/verify/lookup.json`
      
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          receptor: params.mobile,
          token: params.code,
          template: 'verify',
        }),
      })

      const data = await response.json()
      
      if (response.ok && data.return.status === 200) {
        return { success: true, message: 'OTP sent' }
      } else {
        return { success: false, error: data.return.message }
      }
    } catch (error) {
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      }
    }
  }

  async sendBulk(params: BulkSMSParams): Promise<SMSResponse> {
    // Implementation
  }
}
```

سپس در factory:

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

---

## تست‌ها

### Unit Tests (آینده)

```typescript
// packages/core/sms/src/__tests__/sms-ir.test.ts
import { SMSIRProvider } from '../providers/sms-ir'

describe('SMSIRProvider', () => {
  it('should send OTP successfully', async () => {
    const provider = new SMSIRProvider({
      apiKey: 'test-key',
      templateId: '100000'
    })

    const result = await provider.sendOTP({
      mobile: '09123456789',
      code: '123456'
    })

    expect(result.success).toBe(true)
  })
})
```

### Integration Tests

```bash
# تست در محیط development
curl -X POST http://localhost:3003/api/auth/otp/send \
  -H "Content-Type: application/json" \
  -d '{"nationalCode":"1234567890"}'

# چک لاگ‌ها
# [SMS.IR Dev Mode] To: 09123456789
# [SMS.IR Dev Mode] OTP Code: 123456
```

---

## مستندات

### فایل‌های مستندات
- `packages/core/sms/README.md` — راهنمای کامل پکیج
- `docs/core/integrations/sms.ir/SMS.IR.md` — مستندات API کامل SMS.IR
- `docs/payroll/SMS_INTEGRATION.md` — نحوه استفاده در Payroll
- این فایل — خلاصه کلی پیاده‌سازی

---

## چک‌لیست پیاده‌سازی

- [x] ساخت پکیج `@atlas/sms` در `packages/core/`
- [x] تعریف interface های مشترک (`SMSProvider`, `SMSConfig`, etc.)
- [x] پیاده‌سازی `SMSIRProvider` با API کامل
- [x] ساخت factory function (`createSMSProvider`)
- [x] نوشتن README.md برای پکیج
- [x] اضافه کردن به workspace (`pnpm-workspace.yaml`)
- [x] یکپارچه‌سازی با Payroll (`apps/payroll/lib/sms.ts`)
- [x] به‌روزرسانی `package.json` در Payroll
- [x] TypeScript typecheck بدون خطا
- [x] نوشتن مستندات استفاده (`docs/payroll/SMS_INTEGRATION.md`)
- [x] نوشتن این خلاصه

---

## نتیجه‌گیری

پکیج `@atlas/sms` با موفقیت ساخته شد و در پروژه Payroll یکپارچه‌سازی شد. این پکیج:

✅ **قابل استفاده مجدد** — می‌تواند در Etebar، AI Print و سایر پروژه‌ها استفاده شود  
✅ **قابل توسعه** — provider های جدید به راحتی اضافه می‌شوند  
✅ **Type-safe** — TypeScript کامل با strict mode  
✅ **تست‌پذیر** — Development mode و error handling مناسب  
✅ **مستند** — README کامل و مثال‌های کاربردی  

**مراحل بعدی (اختیاری)**:
- افزودن Kavenegar provider
- نوشتن unit tests
- افزودن retry logic برای خطاهای شبکه
- پشتیبانی از queue برای ارسال انبوه
