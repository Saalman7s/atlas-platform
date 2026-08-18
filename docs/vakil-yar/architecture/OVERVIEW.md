# وکیل یار — معماری

## جایگاه در مونوریپو

```
apps/vakil-yar/                    ← اپ Next.js 16
packages/core/database/prisma/vakil-yar/schema.prisma   ← schema کانونی
packages/core/database/prisma.config.vakil-yar.ts        ← اتصال (Prisma 7)
docs/vakil-yar/                    ← همین مستندات
packages/mobile/*                  ← لایه‌ی موبایل مشترک (اسپرینت ۳)
```

## پکیج‌های مشترکی که استفاده می‌شوند

| پکیج | کاربرد |
|---|---|
| `@atlas/auth` | احراز هویت، سشن |
| `@atlas/ui` | کامپوننت‌ها + Metronic RTL |
| `@atlas/database` | کلاینت Prisma |
| `@atlas/sms` | یادآوری جلسه، OTP، اطلاع‌رسانی موکل |
| `@atlas/persian-date` | تقویم و تاریخ جلالی |
| `@atlas/s3` | عکس پرسنلی، آرشیو مدارک |
| `@atlas/zibal` | اشتراک و مارکت‌پلیس |

هیچ‌کدام دوباره نوشته نمی‌شوند.

## مرز داده و دسترسی

```
Tenant (مؤسسه — مرز داده)
  ├── Membership { userId, tenantId, roleKey }
  │      roleKey: TRAINEE | INDEPENDENT | SUPERVISOR | STAFF
  ├── Subscription { userId, tier, startsAt, expiresAt, paidByTenantId? }
  │      tier: BASIC | PRO
  └── PermissionGrant { membershipId, capability }   ← فقط برای STAFF
```

### سه قاعده‌ی غیرقابل‌مذاکره

**۱. `tenantId` همیشه از سشن.** هیچ endpointی حق ندارد `tenantId` را از body یا query بخواند. این تنها چیزی است که مانع دیدن داده‌ی مؤسسه‌ی دیگر می‌شود.

**۲. هیچ‌جا `if (tier === 'PRO')`.** فقط `can(user, 'case.export')`. کل ماتریس در `lib/auth/capabilities.ts` است.

```ts
// شکل مفهومی — پیاده‌سازی واقعی در اسپرینت ۱
const CAPABILITIES: Record<RoleKey, Record<Tier, Set<Capability>>> = {
  TRAINEE:     { BASIC: new Set([...]), PRO: new Set([...]) },
  INDEPENDENT: { BASIC: new Set([...]), PRO: new Set([...]) },
  SUPERVISOR:  { BASIC: new Set([...]), PRO: new Set([...]) },
  STAFF:       { BASIC: new Set([]),    PRO: new Set([]) },  // فقط از PermissionGrant
};
```

جابه‌جایی یک فیچر بین دو طرح = ویرایش این یک فایل. تغییر قیمت‌گذاری نباید به کد دست بزند.

**۳. وکیل مستقلِ بدون مؤسسه = تنانت تک‌نفره.** هیچ شاخه‌ی `if (!tenantId)` در کد نداریم. seed هم همین را می‌سازد.

## چرا `STAFF` از اسپرینت ۱

طرح حرفه‌ای سرپرست «تعریف کارمند غیروکیل با سطوح دسترسی سفارشی» می‌خواهد — که در اسپرینت ۳ تحویل می‌شود. ولی enum سه‌مقداری و permission سفارشی دو معماری متفاوت‌اند. اگر `PermissionGrant` را از ابتدا نگذاریم، اسپرینت ۳ به بازنویسی کامل RBAC تبدیل می‌شود.

پس: مدل از اسپرینت ۱ ساخته می‌شود، UI مدیریتش در اسپرینت ۳ می‌آید.

## چرا `Client` (موکل) از اسپرینت ۱

اگرچه پنل موکل خارج از دامنه‌ی این قرارداد است، خودِ موجودیت موکل نیست. اسپرینت ۲ به بعد به آن وصل می‌شود:

نوبت‌دهی آنلاین · صورت‌حساب موکل · اطلاع‌رسانی پیشرفت پرونده · کنفرانس ویدئویی

افزودن `Client` در اسپرینت ۲ یعنی migration روی `Case` و بازنویسی رابطه‌ها. ارزانش همین حالاست.

## Backend

بدون NestJS. Route Handlers در `app/api/**` + منطق در `lib/`. الگوی `etebar` و `mizban`.

NestJS در این مونوریپو فقط برای `services/ai-print-api` استفاده شده و برای این اپ لازم نیست.

## موبایل (اسپرینت ۳)

Capacitor به‌صورت **لایه‌ی مشترک مونوریپو** (`packages/mobile/core`، `packages/mobile/config`)، نه wrapper یک‌بارمصرف داخل این اپ. سرمایه‌گذاری برای همه‌ی اپ‌های اطلس.

جهت وابستگی باید یک‌طرفه بماند:

```
packages/ui, types, api-client  →  Web Apps  →  Mobile App  →  Capacitor
```

**اگر Capacitor به `@atlas/ui` یا `@atlas/types` نشت کند، build همه‌ی اپ‌های دیگر مونوریپو می‌شکند.** این در معیار پذیرش اسپرینت ۳ صریحاً چک می‌شود.

مبنای پیاده‌سازی: نسخه‌ی پایدار و مستندات رسمی Capacitor در زمان اجرا — نه فرض حافظه‌ای.
