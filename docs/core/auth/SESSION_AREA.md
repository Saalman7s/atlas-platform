# جایگاه پویای نشست روی صفحهٔ کش‌پذیر (`SessionArea`)

منشأ: `landing-session` اعتبار (ETB-M7، ۱۴۰۵/۰۸/۰۹). اپی که صفحهٔ عمومی‌اش را کش‌پذیر (ISR) نگه می‌دارد ولی
چند جایگاه کوچک باید برای کاربر واردشده فرق کند (دکمه‌های هدر، هیرو)، از همین استفاده کند — دوباره نسازد.

**ایده:** HTML برای همه یکی است و هیچ‌وقت `getServerSession` صدا نمی‌زند. دو نسخهٔ markup (مهمان / نشست) در HTML
هستند؛ یک اسکریپت بوت پیش از paint کوکی نشانگر را می‌خواند و CSS یکی را نشان می‌دهد. فقط اگر کوکی هست، کلاینت
یک endpoint سبک `no-store` را می‌زند.

## API — `@atlas/auth` (نقشهٔ `exports` در `packages/core/auth/package.json`)

| از | چه |
|---|---|
| `@atlas/auth/session` (سرور-امن) | `SESSION_INDICATOR_COOKIE` (`atlas_signed_in`) · `SESSION_INDICATOR_ATTR` (`data-atlas-session`) · `SESSION_INDICATOR_ON` (`in`) · `SessionAreaEnvelope<T>` · `<SessionIndicatorScript />` |
| `@atlas/auth/session/client` (`'use client'`) | `hasSessionIndicator()` · `markSessionIndicator()` · `clearSessionIndicator()` · `useSessionArea<T>(endpoint)` · `<SessionArea<T> />` |

`SessionAreaEnvelope<T> = { signedIn: false } | { signedIn: true; displayName: string; data: T }`؛
وضعیت هوک: `'guest' | 'pending' | 'ready'`.

## چهار قدم مصرف

1. **layout:** `<SessionIndicatorScript />` را در `<head>`/بالای body بگذارید (اسکریپت inline پیش از paint).
2. **CSS:** دو اسلات `data-atlas-session-slot="guest"` و `="session"`؛ نمایش‌شان با CSS module و سلکتور
   `[data-atlas-session="in"]` تعیین می‌شود. نمونه: `apps/etebar/app/(landing)/components/session/slots.module.css`.
3. **wrapper ی `'use client'` در اپ** برای هر جایگاه (render-prop از Server Component قابل انتقال نیست؛ رشته‌ها
   prop می‌آیند). نمونه: `.../components/session/{hero-session,header-session}.tsx`.
4. **endpoint ی `no-store`** که `SessionAreaEnvelope<T>` برمی‌گرداند: `apps/etebar/app/api/session/landing/route.ts`.
   کوکی را کلاینت از روی `useSession()` ست/پاک می‌کند — نمونه: `apps/etebar/components/providers/session-indicator-sync.tsx`
   (روی `SessionProvider` ی موجود؛ به `lib/auth.ts` و صفحهٔ ورود دست نمی‌زند).

## سه تله‌ای که در اعتبار واقعاً خورد

- **hydration:** حالت اولیهٔ هوک روی سرور و کلاینت باید **یکی** باشد ⇒ `'pending'` ثابت، نه مشتق از کوکی
  (روی سرور `document` نیست).
- **CSS:** هیچ utility ی display ی Tailwind (`flex`/`hidden`/`block`) روی خود اسلات‌ها نیاید — هم‌تخصیص با CSS module
  است و ترتیب تعیین‌کننده می‌شود.
- **چند نمونه:** هدر دسکتاپ + هدر موبایل + هیرو = سه نمونه ⇒ fetch باید module-scope dedupe شود (در هوک هسته هست؛
  اگر دور بزنید، سه درخواست می‌رود). کوکی کهنه (نشست منقضی) ⇒ endpoint `signedIn:false` می‌دهد ⇒ مهمان + پاک‌شدن کوکی.

## دادهٔ خاص اپ در اپ می‌ماند

هسته پوسته و کوکی را دارد؛ شکل payload را `SessionAreaEnvelope<T>` تعیین می‌کند و `T` مال اپ است
(در اعتبار `LandingShareState`، تعریف‌شده کنار endpoint).
