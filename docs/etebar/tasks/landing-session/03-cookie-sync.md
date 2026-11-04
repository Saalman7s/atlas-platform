## کارت ۰۳ — همگام‌سازی کوکی نشانگر با وضعیت نشست

`agent:` impl-feature · `commit:` `feat(etebar):`
`paths:`
- `apps/etebar/components/providers/session-indicator-sync.tsx` (تازه)
- `apps/etebar/app/providers.tsx` (فقط افزودن یک کامپوننت داخل `AuthSessionProvider`)

`copy:` `apps/etebar/components/providers/session-provider.tsx` — همان شکل کوچک و `'use client'`.
helper ها از `@atlas/auth/session/client` (کارت ۰۰): `markSessionIndicator` / `clearSessionIndicator`.

`spec:` `PACK.md` §۲ بند ۵ · §۳ بند دوم (چرا این‌جا و نه `lib/auth.ts`)

`must:`
- کامپوننت `'use client'` با `useSession()` از `next-auth/react` و یک `useEffect` روی `status`:
  `'authenticated'` ⇒ `markSessionIndicator()` · `'unauthenticated'` ⇒ `clearSessionIndicator()` ·
  `'loading'` ⇒ هیچ کاری. `return null`.
- در `app/providers.tsx` **داخل** `<AuthSessionProvider>` و بالاتر از `{children}` سوار شود
  (خارج از آن `useSession` کار نمی‌کند). هیچ Provider ی دیگری جابه‌جا نشود.
- 🔸 **`apps/etebar/lib/auth.ts` و `apps/etebar/app/(auth)/login/page.tsx` را لمس نکن.** هر دو
  در مالکیت pack ی موازی `docs/etebar/tasks/registration-v2/` (کارت ۰۵ آن) هستند. اگر وسوسه شدی
  کوکی را در `events.signIn` بگذاری: `next-auth@4` در `events` به response دسترسی نمی‌دهد و این
  کوکی عمداً غیر httpOnly است ⇒ جایش همین‌جاست.
- یک کامنت دو خطی: چرا سمت کلاینت و چرا روی `SessionProvider` ی موجود (یک `GET /api/auth/session`
  که از قبل روی mount زده می‌شود — `next-auth/react/index.js:436`)، نه یک درخواست تازه.
- `maxAge` را دست‌کاری نکن؛ پیش‌فرض هوک هسته همان ۳۰ روز عمر نشست است.

`test:` host (`PORT=4100 ETEBAR_KYC_PROVIDER=mock pnpm dev:etebar`)
```bash
cd /home/tech01/projects/atlas-platform/.claude/worktrees/etb-m7
pnpm --filter @atlas/etebar typecheck
grep -n "SessionIndicatorSync" apps/etebar/app/providers.tsx
```
سپس با مرورگر (دستور `playwright-core` ی `PACK.md` §۶، `headless: true`): به
`http://localhost:4100/login` برو، با `saeed@aatilis.ir` / `123456` وارد شو، بعد از رسیدن به
`/dashboard/overview` کوکی‌ها را چاپ کن؛ بعد از منوی کاربر «خروج» بزن و دوباره چاپ کن.

`pass:` بعد از ورود، `document.cookie` شامل `atlas_signed_in=1` است و
`document.documentElement.getAttribute('data-atlas-session')` برابر `in`؛ بعد از خروج هر دو رفته‌اند
(`atlas_signed_in` در `document.cookie` نیست). typecheck صفر خطا.
