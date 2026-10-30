# `@atlas/auth`

پکیج هستهٔ NextAuth مشترک پلتفرم — `createAuthOptions(config)` یک `NextAuthOptions` کامل با دو
provider می‌سازد:

| provider | اولویت | credentials |
|---|---|---|
| `otp` | اول | `phone` + `code` (یک‌بارمصرف، `db.oTP`) |
| `password` | دوم | `identifier` (ایمیل یا موبایل) + `password` (bcrypt) |

session از نوع JWT با عمر ۳۰ روز. مصرف‌کننده‌ها: `etebar`, `bazaar`, `payroll`, `kalapix`, `ai-print`
(هر اپ `Role` خودش را در `types/next-auth.d.ts` روی `Session['user']`/`JWT` augment می‌کند —
این پکیج آن انوم‌ها را نمی‌شناسد و `role` را به‌صورت `string` از دیتابیس می‌خواند).

## `canSignIn` — سیاست ورود مخصوص اپ

`AtlasAuthConfig` یک hook اختیاری دارد:

```ts
type SignInDecision = { ok: true } | { ok: false; code: 403 | 423; message: string }

canSignIn?: (user: AuthDbUser) => Promise<SignInDecision>
```

بعد از چک استاندارد `isActive` (هر دو provider) و **قبل از** مصرف کد OTP (`isUsed: true`) صدا زده
می‌شود — تا کدی که برای فردی با سیاست ورود رد شده مصرف نشود؛ او می‌تواند بعداً با همان کد دوباره
تلاش کند. اگر `canSignIn` برنگردد یا برنگردانده شود، اپ بدون تغییر رفتار کار می‌کند (پیش‌فرض:
فقط `isActive`).

**چرا این‌جا و نه هر اپ جدا؟** قاعدهٔ DRY پلتفرم — منطق «چه کسی حق ورود دارد» می‌تواند بین اپ‌ها
فرق کند (مثلاً پرسنل غایب در اعتبار)، ولی نقطهٔ اتصالش به NextAuth (بعد از `isActive`، قبل از
مصرف OTP، هر دو provider) یکسان و راحت است اشتباه پیاده‌سازی شود اگر هر اپ خودش کپی کند.

### مثال — اعتبار (`apps/etebar/lib/auth.ts`)

```ts
export const authOptions = createAuthOptions({
  db,
  canSignIn: async (user) => {
    if (user.role !== 'PERSONNEL') return { ok: true }
    const block = await getSignInBlock({ id: user.id, role: user.role })
    return block ? { ok: false, code: 423, message: absentSignInMessage(block) } : { ok: true }
  },
})
```

پرسنلی که طبق آخرین «ورود لیست غیبت» وضعیتش «غیبت» است با `423 Locked` رد می‌شود؛ نقش‌های دیگر
(از جمله مدیری که خودش پرسنل غایب است — نقشش `PERSONNEL` نیست) رد نمی‌شوند. جزئیات کامل:
[`docs/etebar/features/IDENTITY_VERIFICATION.md`](../../../docs/etebar/features/IDENTITY_VERIFICATION.md) §۵.

## `session` — جزیرهٔ کلاینتی و کوکی نشانگر برای صفحه‌های عمومی کش‌پذیر

برای صفحه‌هایی مثل لندینگ که باید HTML یکسان و کش‌پذیر برای مهمان و کاربر واردشده بدهند و فقط
چند ناحیهٔ کوچک را کلاینتی سوئیچ کنند — بدون این‌که `getServerSession` کل صفحه را پویا کند.

| از | چه |
|---|---|
| `@atlas/auth/session` | `SESSION_INDICATOR_COOKIE` · `SESSION_INDICATOR_ATTR` · `SESSION_INDICATOR_ON` · `SessionAreaEnvelope<T>` · `SessionAreaStatus` · `<SessionIndicatorScript />` |
| `@atlas/auth/session/client` | `hasSessionIndicator()` · `markSessionIndicator(maxAgeSeconds?)` · `clearSessionIndicator()` · `useSessionArea<T>(endpoint)` · `<SessionArea<T> />` |

**چرا این‌جا و نه `@atlas/ui`؟** `packages/core/ui/index.ts` خودش `'use client'` است و ده‌ها
`export *` (recharts، cmdk، vaul، radix) دارد — کشیدن آن به صفحه‌ای که قرار است سبک و کش‌پذیر
بماند ریسک حجم باندل است. این پکیج از قبل `react` و `next-auth` را دارد، پس هیچ وابستگی تازه‌ای
اضافه نمی‌شود. و موضوع این زیرمسیر «نشست» است، نه «ظاهر» — جایش همین‌جاست، نه `@atlas/ui`.

جزئیات کامل الگو و تله‌هایش: `docs/etebar/tasks/landing-session/PACK.md` §۳/§۴ (و سند مشترک
`docs/core/auth/SESSION_AREA.md` که کارت ۰۶ همان pack می‌نویسد).

### session باز با JWT ۳۰روزه

`canSignIn` فقط لحظهٔ **ورود** چک می‌شود؛ کسی با session از قبل باز که بعداً شرایط رد شدنش پیش
بیاید (مثلاً غیبت) تا انقضای JWT دسترسی دارد مگر اپ خودش هم در لایهٔ dashboard/middleware چک
مشابهی بگذارد (نمونه در اعتبار: `app/dashboard/layout.tsx`).

## تست

هیچ‌کدام از پنج اپ مصرف‌کننده باید بعد از تغییر این پکیج `typecheck` سبز بدهند؛ در اعتبار تست واحد
`canSignIn` (پرسنل غایب/حاضر/مامور/مدیر غایب) با `db` ساختگی: `apps/etebar/lib/personnel/attendance.spec.ts`
(`describe('canSignIn اعتبار (گیت غیبت)')`).
