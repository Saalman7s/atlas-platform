# SESSION_AREA — جایگاه پویای نشست روی صفحهٔ عمومی/کش‌شده

چه کاری: صفحهٔ عمومی (مثلاً لندینگ `/`) **ایستا/ISR** می‌ماند و فقط یک «جزیره» کلاینتی، بعد از رندر، نشان می‌دهد
بازدیدکننده واردشده یا نه. هیچ داده‌ی شخصی در HTML کش‌شده نیست. تصمیم‌ها: `docs/etebar/tasks/landing-session/PACK.md` §۲–۴.

## API هسته (`packages/core/auth/session`)

| import | چه می‌دهد |
|---|---|
| `@atlas/auth/session` (سرور-امن) | `SessionIndicatorScript` (اسکریپت بوت)، `SessionAreaEnvelope<T>`، ثابت‌های `SESSION_INDICATOR_COOKIE` / `_ATTR` / `_ON` |
| `@atlas/auth/session/client` | `SessionArea<T>` (کامپوننت)، `useSessionArea<T>(endpoint)`، `markSessionIndicator` / `clearSessionIndicator` / `hasSessionIndicator` |

پاکت: `{ signedIn: false } | { signedIn: true; displayName: string; data: T }` — **`T` مال اپ است**؛ هسته پوسته و
کوکی `atlas_signed_in=1` (غیر httpOnly، فقط مقدار `1`) را دارد و شکل payload را اپ تعیین می‌کند.

## چهار قدم مصرف

1. `layout.tsx` ی گروه عمومی: `<SessionIndicatorScript />` در `<head>` — پیش از hydration، اگر کوکی هست `data-atlas-session="in"` را روی `<html>` می‌گذارد.
2. CSS ی دو اسلات (مهمان/واردشده) که فقط به همان attribute وابسته است: `apps/etebar/app/(landing)/components/session/slots.module.css`.
3. یک wrapper ی `'use client'` در اپ که `<SessionArea endpoint=… guest=… pending=…>` را می‌بندد و رشته‌ها را prop می‌گیرد: `.../session/hero-session.tsx`، `header-session.tsx`.
4. یک endpoint ی `no-store` که پاکت را برمی‌گرداند (۴۰۱ + `{signedIn:false}` برای مهمان): `apps/etebar/app/api/session/landing/route.ts`. هم‌گام‌سازی کوکی با ورود/خروج: `apps/etebar/components/providers/session-indicator-sync.tsx`.

## سه تله‌ای که واقعاً خورد

- **حالت اولیه همیشه `'pending'`** — روی سرور و کلاینت یکسان. اگر از کوکی مشتق شود (کوکی فقط کلاینت دارد) hydration mismatch می‌شود.
- **هیچ utility ی display ی Tailwind (`flex`/`hidden`/`block`) روی خودِ اسلات‌ها نیاید** — هم‌تخصیص‌اند و ترتیب CSS در باندل برنده را تعیین می‌کند؛ فقط CSS ی ماژول بالا `display` را می‌دهد.
- **dedupe اجباری است برای چند نمونه** — هدر دسکتاپ + موبایل + هیرو هر کدام یک جزیره‌اند؛ `useSessionArea` درخواست را در سطح ماژول dedupe می‌کند. fetch ی دستی در جزیره نزنید.

## داده‌ی خاص اپ در اپ می‌ماند

هسته نمی‌داند «سهام» یا «اعتبار» چیست: `LandingShareState` (و هر فیلد تازه مثل `credit`) در همان route ی اپ تعریف می‌شود؛
کمینه‌سازی داده (فقط بولین/enum، هیچ عدد شخصی) قاعدهٔ اپ است نه هسته.
