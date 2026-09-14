# `@atlas/kyc`

احراز هویت پرسنل با زحل (ثبت احوال + شاهکار) — سمت سرور، بدون دیتابیس، بدون UI. سند طرح کامل:
[`docs/etebar/features/IDENTITY_VERIFICATION.md`](../../../docs/etebar/features/IDENTITY_VERIFICATION.md).

## نصب و اتصال

```
"@atlas/kyc": "workspace:*"
```

اپ Next مصرف‌کننده باید هر سه جا را لمس کند: `package.json` (بالا)، `next.config.ts` →
`transpilePackages`، `tsconfig.json` → `paths` (برای `@atlas/kyc` و `@atlas/kyc/utils`). بعد
`pnpm install` **روی هاست** (نه داخل کانتینر dev).

کامپوننت `'use client'` فقط از `@atlas/kyc/utils` import کند — `.` توکن/fetch سمت سرور دارد.

## مثال

```ts
import { createKycProvider } from '@atlas/kyc'

const kyc = createKycProvider(
  process.env.NODE_ENV === 'production'
    ? { provider: 'zohal', token: process.env.ETEBAR_ZOHAL_TOKEN! }
    : { provider: 'mock', resolvePerson: (code) => db.personnel.findFirst({ where: { nationalCode: code } }) }
)

const shahkar = await kyc.checkMobileOwnership({ nationalCode, mobile })
if (shahkar.outcome === 'NOT_MATCHED') return NextResponse.json({ error: 'MOBILE_NOT_OWNED' }, { status: 422 })

const identity = await kyc.inquireNationalIdentity({ nationalCode, birthDate })
if (identity.outcome === 'MATCHED') console.log(identity.person.firstName)
```

## API

### `createKycProvider(config: KycConfig): KycProvider`

```ts
type KycConfig =
  | { provider: 'zohal'; token: string; baseUrl?: string; timeoutMs?: number; fetch?: typeof fetch }
  | { provider: 'mock'; resolvePerson?: (nationalCode: string) => Promise<Omit<RegistryPerson, 'isAlive'> | null>; allowInProduction?: boolean }
```

- `zohal`: `token` خالی → `throw` (خطای برنامه‌نویس). `timeoutMs` پیش‌فرض `20000`.
- `mock`: در `NODE_ENV=production` بدون `allowInProduction: true` → `throw`. هیچ فراخوانی واقعی
  ندارد؛ تأخیر مصنوعی ۳۰۰ms. سناریوهای ثابت (کدهای ملی checksum معتبر) — `src/providers/mock/scenarios.ts`:

  | کد ملی | شاهکار | ثبت احوال |
  |---|---|---|
  | `0010000011` | `NOT_MATCHED` | — |
  | `0010000021` | `MATCHED` | `NOT_MATCHED` |
  | `0010000038` | `MATCHED` | `MATCHED`، `isAlive: false` |
  | `0010000046` | `MATCHED` | `MATCHED` با نام «آزمون آزمایشی‌زاده» (تست نیازمند بررسی) |
  | `0010000054` | `SERVICE_UNAVAILABLE` | `SERVICE_UNAVAILABLE` |
  | `0010000062` | `TIMEOUT` | `TIMEOUT` |
  | `0010000070` | `MATCHED` | `INVALID_INPUT` (`birthDate`) |

  هر کد ملی معتبر دیگر → شاهکار `MATCHED` (بدون توجه به موبایل) و ثبت احوال `MATCHED` با نام از
  `resolvePerson` (یا نام آزمایشی ثابت اگر ندهید/`null` برگرداند).

### `KycProvider`

```ts
interface KycProvider {
  readonly name: 'zohal' | 'mock'
  checkMobileOwnership(input: { nationalCode: string; mobile: string }): Promise<MobileOwnershipResult>
  inquireNationalIdentity(input: { nationalCode: string; birthDate: string | Date }): Promise<NationalIdentityResult>
}
```

هیچ‌کدام برای نتیجهٔ کسب‌وکاری `throw` نمی‌کنند — همیشه یک union تایپ‌شده برمی‌گردانند که باید
کامل مصرف شود (نه فقط happy-path). قبل از هر فراخوانی شبکه، ورودی محلی اعتبارسنجی می‌شود؛ نامعتبر
→ `INVALID_INPUT` بدون فراخوانی پولی. **بدون retry خودکار** — هر فراخوانی هزینه دارد.

```ts
type MobileOwnershipResult = { outcome: 'MATCHED' | 'NOT_MATCHED'; meta: KycMeta } | KycFailure

type NationalIdentityResult =
  | { outcome: 'MATCHED'; person: RegistryPerson; meta: KycMeta }
  | { outcome: 'NOT_MATCHED'; meta: KycMeta }
  | KycFailure

type KycFailure =
  | { outcome: 'INVALID_INPUT'; field: 'nationalCode' | 'mobile' | 'birthDate' | null; message: string; meta: KycMeta }
  | { outcome: 'PROVIDER_ERROR'; code: KycErrorCode; message: string; meta: KycMeta; raw?: unknown }

interface RegistryPerson {
  nationalCode: string
  firstName: string
  lastName: string
  fatherName: string | null
  isAlive: boolean | null
}

interface KycMeta {
  provider: 'zohal' | 'mock'
  requestId?: string   // X-Request-ID زحل — برای پیگیری در پنل زحل
  httpStatus?: number
  durationMs: number
}

type KycErrorCode =
  | 'UNAUTHORIZED' | 'FORBIDDEN' | 'INSUFFICIENT_CREDIT' | 'BAD_REQUEST'
  | 'SERVICE_NOT_FOUND' | 'SERVICE_UNAVAILABLE' | 'PROVIDER_INTERNAL'
  | 'TIMEOUT' | 'NETWORK' | 'BAD_RESPONSE'
```

نگاشت دقیق پاسخ زحل → این کدها: `src/providers/zohal/map-response.ts` (بخش ۴.۴ سند طرح).

### `@atlas/kyc/utils` — بدون شبکه، امن برای کلاینت

```ts
isValidNationalCode(code: string): boolean          // checksum ایران؛ ده رقم یکسان رد می‌شود
normalizeNationalCode(code: string): string          // ارقام فارسی/عربی→لاتین + padding ۸/۹ رقمی

isValidIranMobile(mobile: string): boolean           // بعد از normalizeIranMobile باید /^09\d{9}$/ باشد
normalizeIranMobile(mobile: string): string          // +98/0098/9… → 09…

isValidJalaliDate(value: string): boolean            // فرمت YYYY/MM/DD + طول ماه واقعی (کبیسه)
toJalaliBirthDate(date: string | Date): string       // Date میلادی (Asia/Tehran) یا رشتهٔ جلالی موجود

personNameMatches(a: string, b: string): boolean     // برابری کامل، بدون substring/fuzzy؛ ترتیب نام/خانوادگی بی‌اهمیت
splitCombinedName(combined: string): { firstName: string; lastName: string } | null  // «خانوادگی / نام» فایل لیست

toLatinDigits(text: string): string                  // ارقام فارسی/عربی → لاتین (بقیهٔ متن دست‌نخورده)
```

## `scripts/smoke.ts`

فراخوانی واقعی روی سرور (فاز ۰؛ هرگز در dev/CI اجرا نشود):

```
ETEBAR_ZOHAL_TOKEN=... pnpm --filter @atlas/kyc smoke shahkar 0499370899 09121234567
ETEBAR_ZOHAL_TOKEN=... pnpm --filter @atlas/kyc smoke identity 0499370899 1370/01/01
```
