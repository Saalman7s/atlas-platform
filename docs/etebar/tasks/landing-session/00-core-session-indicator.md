## کارت ۰۰ — هسته: جزیرهٔ نشست و کوکی نشانگر در `@atlas/auth`

`agent:` impl-build · `commit:` `feat(auth):`
`paths:`
- `packages/core/auth/session/` (کل پوشه، تازه)
- `packages/core/auth/package.json` (فقط افزودن `exports`)
- `packages/core/auth/README.md` (فقط یک بخش تازه در انتها)
- `apps/etebar/tsconfig.json` (فقط دو ردیف `paths`)

`copy:` نقشهٔ `exports` عیناً از `packages/core/kyc/package.json:7-10`؛ ردیف `paths` عیناً به سبک
`apps/etebar/tsconfig.json:59-61` (`"@atlas/kyc/utils"`). الگوی اسکریپت inline ی پیش‌از‌paint =
همان کاری که `next-themes` می‌کند (در `packages/core/ui/providers/theme-provider.tsx` مصرف می‌شود).

`spec:` `PACK.md` §۳ و §۷ (نام‌ها و تایپ‌ها عیناً از جدول §۷)

`must:`
- شش فایل در `packages/core/auth/session/`:
  `contract.ts` (ثابت‌ها + `SessionAreaEnvelope<T>` — **بی** `'use client'`، بی DOM) ·
  `boot-script.tsx` (`SESSION_INDICATOR_BOOT_JS` + `<SessionIndicatorScript/>` — **بی** `'use client'`،
  بی hook، تا از Server Component قابل رندر باشد) ·
  `cookie.ts` (`'use client'`) · `session-area.tsx` (`'use client'`) ·
  `index.ts` (بارِل سرور-سالم: `contract` + `boot-script`) ·
  `client.ts` (`'use client'`، بارِل: `contract` + `cookie` + `session-area`).
- `exports`: `{ ".": "./index.ts", "./session": "./session/index.ts", "./session/client": "./session/client.ts" }`.
  `main`/`types` دست نخورد. سنجیده: هیچ مصرف‌کننده‌ای زیرمسیری از `@atlas/auth` ایمپورت نمی‌کند
  (۶ اپ، صفر تطابق) ⇒ `"."` کافی است و رفتار پنج اپ دیگر عوض نمی‌شود.
- `markSessionIndicator(maxAgeSeconds = 2592000)` ⇒ `atlas_signed_in=1; path=/; max-age=…; samesite=lax`
  (+ `; secure` فقط وقتی `location.protocol === 'https:'`) **و** ست‌کردن attribute روی
  `document.documentElement`. `clearSessionIndicator()` ⇒ `max-age=0` **و** حذف همان attribute.
  هر دو با گارد `typeof document === 'undefined'`. ۲۵۹۲۰۰۰ = عمر نشست JWT (`packages/core/auth/lib/auth.ts:106`).
  **هیچ اطلاع شخصی در کوکی نیاید** — مقدارش همیشه `1` است.
- `BOOT_JS` کوتاه و بی‌خطا: `try{if(document.cookie.indexOf('atlas_signed_in=1')>-1)document.documentElement.setAttribute('data-atlas-session','in')}catch(e){}`.
  رشته از همان ثابت‌های `contract.ts` ساخته شود، هاردکد نه.
- `useSessionArea<T>(endpoint)` ⇒ `{ status, data, displayName }`:
  **حالت اولیه روی سرور و کلاینت یکی و ثابت `'pending'`** — از کوکی مشتق نشود، وگرنه
  عدم‌تطابق hydration. در `useEffect`: بی کوکی ⇒ `'guest'` (و **هیچ fetch**)؛ با کوکی ⇒
  `fetch(endpoint, { cache: 'no-store', credentials: 'same-origin' })`. پاسخ `ok` و
  `signedIn === true` ⇒ `'ready'`. پاسخ `401`/`signedIn === false` ⇒ `clearSessionIndicator()` و
  `'guest'`. خطای شبکه (throw) ⇒ `'guest'` **بی** پاک‌کردن کوکی (نمی‌دانیم نشست رفته یا نه).
- **dedupe اجباری:** یک `Map` در module scope برای promise های در‌پرواز و یک `Map` برای نتیجه،
  کلید = `endpoint`. سه نمونهٔ جزیره در یک صفحه باید **یک** درخواست بزنند (کارت ۰۴ همین را می‌سنجد).
- `<SessionArea<T>>` دو اسلات خواهر رندر می‌کند و هیچ wrapper ی دیگری اضافه نمی‌کند:
  `<div data-atlas-session-slot="guest" className={guestClassName}>{guest}</div>` و
  `<div data-atlas-session-slot="session" className={sessionClassName}>` که محتوایش
  `ready ? children({displayName, data}) : pending ? … : null` است.
  props: `endpoint`، `guest: ReactNode`، `pending: ReactNode`، `children: (p) => ReactNode`،
  `guestClassName?`، `sessionClassName?`. **هیچ کلاس Tailwind ی پیش‌فرض روی اسلات‌ها نگذار** —
  نمایش کار CSS ی اپ است (`PACK.md` §۴).
- وابستگی تازه به `package.json` اضافه **نشود**؛ `react` و `next-auth` از قبل هستند و این فایل‌ها
  به `next-auth` کاری ندارند.
- بخش README: فقط جدول API + سه خط «چرا این‌جا و نه `@atlas/ui`» (از `PACK.md` §۳).

`test:` host
```bash
cd /home/tech01/projects/atlas-platform/.claude/worktrees/etb-m7
node -e "const p=require('./packages/core/auth/package.json');console.log(Object.keys(p.exports).join(','))"
./node_modules/.bin/tsc --noEmit --strict --jsx react-jsx --module esnext --moduleResolution bundler \
  --target ES2020 --skipLibCheck --types react packages/core/auth/session/*.ts packages/core/auth/session/*.tsx
```
`pass:` دستور اول دقیقاً `.,./session,./session/client` چاپ کند؛ دستور دوم خروجی‌اش خالی و
`echo $?` برابر `0` باشد.
