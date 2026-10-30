## کارت ۰۴ — دو جایگاه پویا: هدر و هیرو

`agent:` impl-build · `commit:` `feat(etebar):`
`paths:`
- `apps/etebar/app/(landing)/components/session/` (کل پوشه، تازه)
- `apps/etebar/app/(landing)/components/header.tsx`
- `apps/etebar/app/(landing)/components/hero.tsx`
- `apps/etebar/app/(landing)/layout.tsx` (فقط افزودن `<SessionIndicatorScript/>`)
- `apps/etebar/config/landing.ts` (فقط افزودن بلوک `session` + تایپش)
- `apps/etebar/scripts/landing-session/` (کل پوشه، تازه — درایور تست)

`copy:`
- ظاهر دکمه‌ها: `components/primitives.tsx` — `CTA_STYLES`/`CTA_SIZES` (خط ۸۰-۹۱). دکمهٔ «ورود به
  پیشخوان» = `variant="primary"`، دکمهٔ هدر = `size="sm"`، دکمهٔ هیرو = `size="lg"`.
  `CtaButton` خودش از کلاینت **ایمپورت نشود** (فایلش `@/config/landing` را می‌آورد) — کلاس‌ها را
  در یک `button.tsx` کوچک داخل `session/` تکرار کن، با کامنت «مبدأ: primitives.tsx:80-91».
- الگوی «محتوای سرور به‌عنوان prop داخل جزیرهٔ کلاینت»: `components/header.tsx:46-49` ↔
  `components/mobile-menu.tsx:4,53`.
- درایور تست: `apps/etebar/scripts/e2e-phase-a/lib.mjs` (کلاس `Client`، خطوط ۲۴-۶۷) + دستور
  `playwright-core` ی `PACK.md` §۶.

`spec:` `PACK.md` §۲ بندهای ۱-۴ · §۴ (تله‌ها) · §۷ (نام‌ها و رشته‌ها)

`must:`
- `session/slots.module.css` — نمایش اسلات‌ها **فقط** از این‌جا:
  `.guestRow{display:flex}` · `.sessionRow{display:none}` · `.sessionCol{display:none}` و سه قاعدهٔ
  `:global([data-atlas-session='in'])` که اولی را `none` و دو تای بعدی را `flex`/`block` کند.
  ⚠️ **هیچ utility ی display ی Tailwind روی خود اسلات‌ها نیاید** (`flex`/`hidden`/`block`) —
  هم‌تخصیص‌اند و ترتیب تعیین‌کننده می‌شود. `gap`/`items-*`/`flex-wrap` آزاد است.
- `session/header-session.tsx` و `session/hero-session.tsx`، هر دو `'use client'`:
  `<SessionArea<LandingShareState> endpoint="/api/session/landing" …>` از `@atlas/auth/session/client`.
  رشته‌ها **به‌صورت prop از سرور** می‌آیند (`header.tsx`/`hero.tsx` آن‌ها را از
  `getLandingContent().session` می‌دهند)؛ `@/config/landing` در این دو فایل ایمپورت **نشود**.
  render-prop از Server Component قابل انتقال نیست ⇒ همین دو wrapper دلیل وجودشان است.
- محتوای واردشده:
  - هدر: `greeting` با نام (با `truncate` و `max-w`) + «خرید سهام» **فقط** وقتی
    `purchase?.state === 'OPEN'` + «ورود به پیشخوان» همیشه.
  - هیرو: `greeting` · اگر `member` ⇒ خط `balance` و خط وضعیت (`stateOpen`/`stateAwaiting`/
    `purchase.message ?? stateClosed`) · دکمه‌ها مثل هدر با `size="lg"`.
  - `member === false` ⇒ فقط `greeting` + «ورود به پیشخوان». بی خط موجودی، بی دکمهٔ خرید.
  - ارقام فارسی با `toLocaleString('fa-IR')` **در خود جزیره**؛ `faDigits` ی `primitives.tsx:8`
    ایمپورت نشود (فایلش config را می‌آورد).
  - RTL: `ps-`/`pe-`/`ms-`/`me-`، نه `pl-`/`mr-`.
- اسکلت: همان کلاس‌های ارتفاع/padding دکمه‌های واقعی + عرض صریح (`h-9 w-24`/`w-28`) +
  `animate-pulse` + `aria-hidden`. اسلات هیرو یک `min-h-[Npx]` صریح بگیرد که با ارتفاع محتوای
  واقعی (نام + دو خط + دکمه‌ها) اندازه‌گیری شده باشد — عدد را از مرورگر بردار، حدس نزن.
- `header.tsx`: wrapper های موجود **سر جایشان بمانند** — گروه دسکتاپ (`hidden … md:flex`، خط ۴۱)
  و `children` ی `MobileMenu` (خط ۴۶-۴۹) هر دو **درون** خودشان یک `<HeaderSession>` می‌گیرند.
  محتوای مهمان = همان `loginLink(...)` و `CtaButton` ی فعلی، عیناً، به‌عنوان prop ی `guest`.
- `hero.tsx`: فقط محتوای `div` ی خط ۴۵-۴۹ به `<HeroSession>` سپرده شود؛ کلاس‌های `ENTER` و
  انیمیشن‌های موجود دست نخورند.
- `layout.tsx`: `<SessionIndicatorScript/>` **اولین فرزند** آن `div` (پیش از paint ی هدر اجرا شود).
  سه کلاس چیدمانی خط ۳۰ و کامنت هشدارشان دست نخورند.
- `config/landing.ts`: بلوک تازهٔ `session` در تایپ `LandingContent` + مقدارش در `getLandingContent()`،
  با رشته‌های جدول `PACK.md` §۷. متن‌های تازه از اول **«پیشخوان»** بنویسند، نه «پنل».
  بقیهٔ فایل دست نخورد — ۱۰ رشتهٔ قدیمیِ «پنل» مال کارت ۰۵ است.
- `scripts/landing-session/check.mjs`: چهار سناریوی §۹ ی `PACK.md` را با همان الگوی
  `check(id,label,ok,detail)` ی `lib.mjs:70-75` چاپ کند و با کد خروج غیرصفر در صورت شکست.

`test:` host (`PORT=4100 ETEBAR_KYC_PROVIDER=mock pnpm dev:etebar`)
```bash
cd /home/tech01/projects/atlas-platform/.claude/worktrees/etb-m7
pnpm --filter @atlas/etebar typecheck
node apps/etebar/scripts/landing-session/check.mjs
```
فیکسچرها — **با SQL پیدا کن، با توصیف نام نبر** (`PROMPTS.md` §۵):
```sql
-- عضو واردشده (رمز دارد + Personnel + Share):
select u.phone from "User" u join "Personnel" p on p.mobile=u.phone join "Share" s on s."personnelId"=p.id
 where u.password is not null and p."deletedAt" is null limit 5;
-- مدیر بی Personnel:
select u.email from "User" u where u.password is not null and u.role <> 'PERSONNEL'
 and not exists (select 1 from "Personnel" p where p."deletedAt" is null and (p.mobile=u.phone or p.email=u.email)) limit 5;
```
اگر پرس‌وجوی دوم صفر ردیف داد، یک `User` ی موقت برای تست بساز و **در گزارش بنویس**؛ سورس اپ را
برای ساختن فیکسچر عوض نکن.

`pass:` چهار ردیف سبز در خروجی `check.mjs`:
۱. مهمان ⇒ متن «ورود» و «خرید سهام» دیده می‌شود و **صفر** درخواست به `/api/session/landing`
   (`page.on('request')` فیلترشده روی همان مسیر).
۲. عضو واردشده ⇒ اسکلت (`[data-atlas-session-slot="session"] [aria-hidden]`) پیش از پاسخ دیده شده،
   و پس از آن متن `گرامی` + خط موجودی؛ **ارتفاع** `boundingBox` ی اسلات هیرو قبل و بعد از پاسخ
   یکی است (اختلاف ≤ ۲px)؛ تعداد درخواست به `/api/session/landing` دقیقاً **۱** (سه نمونه، یک fetch).
۳. مدیر بی `Personnel` ⇒ «ورود به پیشخوان» دیده می‌شود و «خرید سهام» **نه**.
۴. کوکی کهنه (فقط `atlas_signed_in=1` بی کوکی نشست) ⇒ در پایان دکمه‌های مهمان دیده می‌شوند و
   `document.cookie` دیگر `atlas_signed_in` ندارد.
و `pnpm --filter @atlas/etebar typecheck` صفر خطا.
