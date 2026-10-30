# اعتبار / landing-session — لندینگ کش‌پذیر با دو جایگاه پویای نشست

spec: این فایل (§تصمیم‌های سعید) · سند لندینگ: `docs/etebar/features/landing.md`
نقشه: `docs/etebar/tasks/IMPLEMENTATION_MAP.md` · قواعد مخزن: `AGENTS.md` ریشه · قواعد UI: `docs/core/AGENT_TEMPLATE.md`
worktree: `/home/tech01/projects/atlas-platform/.claude/worktrees/etb-m7` — شاخه `etebar/etb-m7`. `git -C` به جای دیگر **نه**.
پیشوند کامیت: در هر کارت نوشته شده (سه پکیج مختلف لمس می‌شود، یک پیشوند مشترک غلط است).

> ⚠️ انحراف آگاهانه از `IMPLEMENTATION_MANAGEMENT.md` §۴-۰ قاعدهٔ دوم: کارت‌ها **فارسی** و در
> `NN-*.md` (نه `cards/NN.md`) — خواستهٔ صریح درخواست‌دهنده، مثل pack ی `registration-v2`.

---

## ۱. مسئله

`/` ی اعتبار امروز با `getServerSession` سمت سرور، کاربر واردشده را به `/dashboard` می‌فرستد
(`apps/etebar/app/(landing)/page.tsx:46-49`). دو عارضه: (الف) سهامدار نمی‌تواند لندینگ را ببیند —
«یکراست میره در پنل و قفل میشه»؛ (ب) همان `getServerSession` صفحه را **پویا** می‌کند، پس HTML
لندینگ هیچ‌وقت کش نمی‌شود.

هدف: HTML ی **یکسان و کش‌پذیر برای همه**، با **فقط دو جایگاه** پویا — دکمه‌های هدر و دکمه‌های هیرو.

## ۲. تصمیم‌های سعید (۱۴۰۵/۰۸/۰۹) — قطعی

۱. واژه: **«پیشخوان»**، نه «پنل». دکمه: «ورود به پیشخوان».
۲. **هیرو برای عضو واردشده = نام + وضعیت سهام.** «{نام} گرامی» + موجودی سهام + وضعیت خرید.
   «خرید سهام» فقط وقتی خرید برایش باز است؛ «ورود به پیشخوان» همیشه.
۳. منبع وضعیت = منطق موجود. `getShareEligibility` · `purchaseQuantityRule` · `isPurchaseClosed`.
   **دوباره‌نویسی ممنوع** (کارت ۰۱ ترتیب دقیق را دارد).
۴. **واردشده‌ی غیرعضو = نام + ورود به پیشخوان**، بی دکمه‌ی خرید.
   ملاک «عضو» **نقش نیست، اتصال حساب به رکورد `Personnel` است** — «همه مدیران هم سهامدار هستند
   معمولاً»، پس مدیری که حسابش به `Personnel` وصل است مثل عضو رفتار می‌کند.
   🔸 **این تفسیر مدیر از جملهٔ سعید است، نه نقل او.** همان lookup ی `app/api/shares/me/route.ts:19-27`
   (تطبیق `mobile = user.phone` یا `email = user.email`) ملاک است.
۵. **لودینگ «با نشانگر ورود»:** هنگام ورود یک کوکی سبک غیر httpOnly بی هیچ اطلاعات شخصی
   (`atlas_signed_in=1`)، هنگام خروج/انقضا پاک. HTML برای همه یکی و کش‌پذیر. جزیرهٔ کلاینتی:
   بی کوکی ⇒ دکمه‌های مهمان فوراً و **بی fetch**؛ با کوکی ⇒ اسکلت هم‌اندازه ⇒ fetch یک endpoint
   سبک `no-store` ⇒ اطلاعات شخصی. fetch گفت نشستی نیست (کوکی کهنه) ⇒ مهمان + پاک‌کردن کوکی.
۶. **هسته:** جزیره/هوک کلاینتی با render-prop (مهمان/اسکلت/واردشده)، helper نام و پاک‌سازی کوکی،
   و الگوی endpoint در `packages/core/*`. دادهٔ خاص اعتبار (وضعیت سهام) در اپ می‌ماند.
   یک سند کوتاه در `docs/core` برای اپ‌های دیگر.
۷. **ریشه دیگر redirect نمی‌کند.** بقیهٔ رفتارهای `proxy.ts` دست نمی‌خورد
   (سنجیده: `proxy.ts` هیچ شرطی روی `/` ندارد ⇒ **هیچ کارتی `proxy.ts` را لمس نمی‌کند**).

## ۳. انتخاب‌های معماری که مدیر کرد (با دلیل — کارت‌ها عوضشان نمی‌کنند)

**هسته = `@atlas/auth`، نه `@atlas/ui`.** سه دلیل سنجیده:
`packages/core/ui/index.ts:1` خودش `'use client'` است و ۸۹ ردیف `export *` دارد (recharts، cmdk،
vaul، radix) — کشیدن آن به صفحه‌ای که قرار است سبک و کش‌پذیر باشد ریسک حجم باندل است، و
`grep -rn "@atlas/" "apps/etebar/app/(landing)/"` امروز **صفر** تطابق دارد (لندینگ عمداً به هیچ
پکیج core وصل نیست). `@atlas/auth` از قبل `react` و `next-auth` را دارد ⇒ هیچ وابستگی تازه‌ای
اضافه نمی‌شود. و موضوع کار «نشست» است، نه «ظاهر».
زیرمسیر (`@atlas/auth/session`) با نقشهٔ `exports` — عیناً الگوی `@atlas/kyc` (`packages/core/kyc/package.json`
و ۲۶ ایمپورت `@atlas/kyc/utils`). سنجیده: هیچ مصرف‌کننده‌ای امروز زیرمسیری از `@atlas/auth` ایمپورت
نمی‌کند (`grep` روی ۶ اپ ⇒ صفر)، پس افزودن `exports` با `"."` سالم، بی‌خطر است.

**کوکی نشانگر از `useSession()` ست می‌شود، نه از `lib/auth.ts`.** `next-auth@4.24.13` در
`events` به response دسترسی نمی‌دهد و کوکی غیر httpOnly را هر طور باشد کلاینت می‌نویسد؛ و
`SessionProvider` از قبل در `apps/etebar/app/providers.tsx:26` بالای **همهٔ** صفحه‌ها سوار است و
روی mount یک بار `GET /api/auth/session` می‌زند (سنجیده در سورس نصب‌شده، خط ۴۳۶). پس یک
کامپوننت ۲۰ خطی روی همان Provider، هم «ورود» و هم «خروج» و هم «انقضا» را پوشش می‌دهد —
**و `lib/auth.ts` و صفحهٔ ورود را دست نمی‌زند** (بند ۵ زیر: نقطهٔ برخورد).

**دو نسخهٔ markup + یک اسکریپت بوت پیش از paint**، نه سوئیچ بعد از hydration.
HTML ایستا هم دکمه‌های مهمان را دارد (برای SEO و JS-خاموش) هم اسکلت را؛ یک اسکریپت inline
~۱۰۰ بایتی کوکی را می‌خواند و `data-atlas-session="in"` را روی `documentElement` می‌گذارد، و
CSS تصمیم می‌گیرد کدام دیده شود. همان الگوی `next-themes`. دلیل رد دو جایگزین: رندر «مهمان»
و سوئیچ در `useEffect` ⇒ سهامدار تا لحظهٔ hydration دکمهٔ مهمان می‌بیند؛ رندر «اسکلت» برای همه
⇒ CTA ی اصلی از HTML ایستا و از دید خزنده حذف می‌شود.

**ISR (`revalidate`) نه static خالص** — دلیلش §۴ ردیف آخر.

## ۴. تله‌های سنجیده‌شده (هیچ‌کدام حدس نیست)

| | یافته |
|---|---|
| `useSession` | `SessionProvider` از قبل روی لندینگ یک `GET /api/auth/session` می‌زند. شرط پذیرش «مهمان بی درخواست» یعنی **بی درخواست به `/api/session/landing`**؛ آن یکی از قبل هست و کار این pack نیست |
| hydration | حالت اولیهٔ هوک باید روی سرور و کلاینت **یکی** باشد ⇒ `'pending'` ثابت، نه مشتق از کوکی (روی سرور `document` نیست) |
| CSS | نمایش اسلات‌ها از CSS module می‌آید؛ **هیچ utility ی display ی Tailwind** (`flex`/`hidden`/`block`) روی خود اسلات‌ها نیاید — هم‌تخصیص‌اند و ترتیب تعیین‌کننده می‌شود |
| سه نمونه | هدر دسکتاپ + هدر موبایل (`components/mobile-menu.tsx:53`) + هیرو = سه نمونهٔ جزیره ⇒ هوک core **باید** fetch را module-scope dedupe کند، وگرنه سه درخواست |
| ارقام فارسی | `faDigits` در `components/primitives.tsx:8` است و آن فایل `@/config/landing` را ایمپورت می‌کند ⇒ از کلاینت **ایمپورت نشود**؛ جزیره خودش `toLocaleString('fa-IR')` بزند |
| متن در باندل کلاینت | همان قاعدهٔ `header.tsx:1-2` و `mobile-menu.tsx:4`: رشته‌ها به‌صورت prop از سرور می‌آیند. render-prop از Server Component به Client Component **قابل انتقال نیست** (تابع serializable نیست) ⇒ هر جایگاه یک wrapper ی `'use client'` در اپ لازم دارد |
| 🔴 env در زمان build | با ایستا شدن `/`، چهار env ی `config/landing.ts` (`ETEBAR_LANDING_{NAME,SHORT_NAME,LOGO,SITE_URL}` + `NEXTAUTH_URL`) در زمان **build** پخته می‌شوند. `docker/prod/Dockerfile` فقط `NEXT_PUBLIC_API_BASE_URL` و `NEXT_PUBLIC_PANEL_BASE_DOMAIN` را build-arg می‌دهد ⇒ `siteUrl` ی پخته‌شده `http://localhost:3002` می‌شود. `app/sitemap.ts:5` و `app/robots.ts:16` **عمداً** `force-dynamic` شده‌اند با همین استدلال. ⇒ `/` **ISR** می‌شود نه static خالص، و کارت ۰۶ قدم استقرار را می‌نویسد. production دست نمی‌خورد |

## ۵. نقطهٔ برخورد با pack ی موازی `registration-v2`

آن pack `apps/etebar/app/(auth)/login/page.tsx`، `apps/etebar/lib/auth.ts`، `app/api/auth/**` و
مسیرهای ثبت‌نام را عوض می‌کند (کارت ۰۵ آن pack). **این pack هیچ‌یک از آن سه را لمس نمی‌کند** —
کوکی نشانگر از `app/providers.tsx` ست می‌شود (کارت ۰۳)، که در مالکیت آن pack نیست.
تنها هم‌پوشانی ممکن: اگر کارت ۰۵ آن pack ماشین حالت ورود را عوض کرد، اسکریپت پذیرش این pack
**نباید** از UI ی ورود استفاده کند ⇒ از `Client.signIn` ی `scripts/e2e-phase-a/lib.mjs:55` استفاده
می‌کند که مستقل از صفحهٔ ورود است.

## ۶. محیط اجرا و تست

```bash
cd /home/tech01/projects/atlas-platform/.claude/worktrees/etb-m7
atlas-dc up -d db redis minio                  # Postgres: localhost:15432 · کانتینر atlas-postgres-dev
PORT=4100 ETEBAR_KYC_PROVIDER=mock pnpm dev:etebar
```

- پورت‌ها: **۴۱۰۰** (dev) و **۴۱۱۰** (`next start` ی کارت ۰۲/۰۷) هر دو آزادند — سنجیده با `ss -ltn`
  و `grep -n "410\|411" docker-compose.dev.yml` ⇒ صفر تطابق. ⚠️ **۴۱۰۱ اشغال است** (dev ی bazaar).
- typecheck: `pnpm --filter @atlas/etebar typecheck`.
- SQL: `docker exec atlas-postgres-dev psql -U atlas -d etebar_db -Atc "<query>"` (مثل `scripts/e2e-phase-a/lib.mjs:6-10`).
- ورود برنامه‌ای در تست: `Client` ی `apps/etebar/scripts/e2e-phase-a/lib.mjs:24-67` — `signIn('password', { identifier, password })`.
  فیکسچرها: `scripts/e2e-phase-a/setup.mjs:10-16` (پرسوناهای **A**…**K**) · مدیر `saeed@aatilis.ir` / `123456`.
- **مرورگر = `playwright-core@1.49.0` از virtual store + Chrome سیستم.** سنجیده و اجراشده:
  ```js
  import { createRequire } from 'node:module'
  const require = createRequire('/home/tech01/projects/atlas-platform/.claude/worktrees/etb-m7/')
  const { chromium } = require('/home/tech01/projects/atlas-platform/.claude/worktrees/etb-m7/node_modules/.pnpm/playwright-core@1.49.0/node_modules/playwright-core')
  const b = await chromium.launch({ channel: 'chrome', headless: true })   // ⇒ /usr/bin/google-chrome 155
  ```
  `playwright-core` از ریشه resolve **نمی‌شود** (مال `services/kalapix-worker` است) ⇒ همین مسیر مطلق،
  و `require` ی CJS نه `await import` (ایمپورت ESM ی آن `undefined` می‌دهد — آزموده شد).
  **MCP مرورگر ممنوع** — مشترک است.
- `ETEBAR_KYC_PROVIDER=mock` در هر تست. زحل واقعی هرگز.
- **production دست نمی‌خورد.** هیچ کارتی `docker-compose.prod.yml`، `.env.production` یا
  `docker/prod/**` را لمس نمی‌کند.

## ۷. قرارداد مشترک — رشته‌های دقیق، حدس نزنید

API ی عمومی هسته (کارت ۰۰ می‌سازد؛ ۰۱/۰۳/۰۴ عیناً همین نام‌ها را مصرف می‌کنند):

| از | چه |
|---|---|
| `@atlas/auth/session` | `SESSION_INDICATOR_COOKIE = 'atlas_signed_in'` · `SESSION_INDICATOR_ATTR = 'data-atlas-session'` · `SESSION_INDICATOR_ON = 'in'` · `type SessionAreaEnvelope<T>` · `<SessionIndicatorScript />` |
| `@atlas/auth/session/client` | `hasSessionIndicator()` · `markSessionIndicator(maxAgeSeconds?)` · `clearSessionIndicator()` · `useSessionArea<T>(endpoint)` · `<SessionArea<T> />` |

```ts
type SessionAreaEnvelope<T> = { signedIn: false } | { signedIn: true; displayName: string; data: T }
type SessionAreaStatus = 'guest' | 'pending' | 'ready'
```

endpoint اعتبار: `GET /api/session/landing` (کارت ۰۱)، پاسخ `SessionAreaEnvelope<LandingShareState>`:

```ts
type LandingShareState = {
  member: boolean
  shareQuantity: number | null                                   // null وقتی member=false
  purchase: null | { state: 'OPEN' | 'AWAITING_APPROVAL' | 'CLOSED'; message: string | null }
}
```

نام کلاس‌های اسلات (کارت ۰۰ در markup می‌گذارد، کارت ۰۴ در CSS استایل می‌دهد):
`data-atlas-session-slot="guest"` و `data-atlas-session-slot="session"`.

رشته‌های رو به کاربر (کارت ۰۴ در `config/landing.ts` زیر کلید `session` می‌گذارد):

| کلید | متن |
|---|---|
| `greeting` | `'{name} گرامی'` |
| `panelCta` | `'ورود به پیشخوان'` → `/dashboard` |
| `purchaseCta` | `'خرید سهام'` → `/dashboard/my-shares` |
| `balance` | `'سهام شما: {count} سهم'` (ارقام فارسی) |
| `stateOpen` | `'خرید سهام برای شما باز است'` |
| `stateAwaiting` | `'خرید شما در انتظار تأیید تعاونی است'` |
| `stateClosed` | `'خرید سهام فعلاً برای شما باز نیست'` — و اگر `purchase.message` پر بود، **همان** نشان داده شود |

---

## ۸. جدول مالکیت و وضعیت

موج = ترتیب اجرا. **کارت‌های یک موج هم‌زمان واگذار می‌شوند و مسیرهایشان هم‌پوشانی ندارد.**
فایل مشترک بین دو موج مختلف مجاز است (پشت‌سرهم)، بین دو کارت یک موج نه.

| # | موج | مسیرهای مالکیتی | agent | اندازه | وضعیت | کامیت |
|---|---|---|---|---|---|---|
| [۰۰](./00-core-session-indicator.md) | ۱ | `packages/core/auth/session/**` · `packages/core/auth/{package.json,README.md}` · `apps/etebar/tsconfig.json` | impl-build | متوسط | ⬜ | |
| [۰۱](./01-endpoint-session-landing.md) | ۲ | `apps/etebar/app/api/session/landing/**` | impl-build | متوسط | ⬜ | |
| [۰۲](./02-root-cacheable.md) | ۱ | `apps/etebar/app/(landing)/page.tsx` | impl-build | کوچک | ⬜ | |
| [۰۳](./03-cookie-sync.md) | ۲ | `apps/etebar/components/providers/session-indicator-sync.tsx` · `apps/etebar/app/providers.tsx` | impl-feature | کوچک | ⬜ | |
| [۰۴](./04-landing-islands.md) | ۳ | `apps/etebar/app/(landing)/layout.tsx` · `apps/etebar/app/(landing)/components/{header.tsx,hero.tsx}` · `apps/etebar/app/(landing)/components/session/**` · `apps/etebar/config/landing.ts` · `apps/etebar/scripts/landing-session/**` | impl-build | بزرگ | ⬜ | |
| [۰۵](./05-peshkhan-terminology.md) | ۴ | `apps/etebar/config/landing.ts` (۱۰ خط متنی — فهرست در کارت) | impl-chore | کوچک | ⬜ | |
| [۰۶](./06-docs.md) | ۵ | `docs/core/auth/SESSION_AREA.md` · `docs/core/INDEX.md` · `docs/etebar/features/landing.md` · `docs/etebar/tasks/IMPLEMENTATION_MAP.md` · `docs/etebar/deployment/CHECKLIST.md` | impl-feature | متوسط | ⬜ | |
| [۰۷](./07-verify.md) | ۶ | `docs/etebar/tasks/landing-session/07-VERIFY-RESULT.md` | impl-verify | متوسط | ⬜ | |

### توصیهٔ agent — یک خط دلیل برای هرکدام

| # | agent | چرا |
|---|---|---|
| ۰۰ | `impl-build` | API عمومی تازه در پکیج مشترک شش‌مصرف‌کننده + نقشهٔ `exports` + مرز `'use client'` و قاعدهٔ عدم‌تطابق hydration — اشتباهش گران باز می‌شود |
| ۰۱ | `impl-build` | ترکیب چهار منبع وضعیت با ترتیب معنادار، و خط قرمز «هیچ دادهٔ شخصی اضافه‌ای به کلاینت نرود» |
| ۰۲ | `impl-build` | پنج خط حذف، ولی تصمیمش (ISR و پختن env در build) همان چیزی است که `sitemap.ts` قبلاً به‌خاطرش پویا ماند |
| ۰۳ | `impl-feature` | الگوی موجود (`SessionProvider` + `useSession`) را دنبال می‌کند؛ قضاوت تازه‌ای ندارد |
| ۰۴ | `impl-build` | **آگاهانه `impl-metronic` نه** (درس فاز ۱۶ سنجیده شد): هیچ صفحهٔ Metronic ی برای کپی وجود ندارد — زبان بصری از `primitives.tsx` ی موجود می‌آید. ریسک این کارت **مکانیزم** است (hydration، آبشار CSS، dedupe سه نمونه، عدم layout shift)، نه وفاداری بصری |
| ۰۵ | `impl-chore` | ۱۰ خط رشتهٔ فارسی با شماره‌خط مشخص، صفر قضاوت. ⚠️ `omitClaudeMd` ⇒ کارت قواعد لازمش را خودش حمل می‌کند |
| ۰۶ | `impl-feature` | سند core ای که اپ‌های دیگر دنبالش می‌کنند — نوشتنش قضاوت دارد، ولی الگوی سند از `docs/core/COMING_SOON.md` می‌آید |
| ۰۷ | `impl-verify` | چهار شرط پذیرش سعید باید **مشاهدهٔ یک نفر دیگر** باشد، نه گزارش سازنده |

### وابستگی‌ها

```
۰۰ ──┬─> ۰۱ ──┐
     └─> ۰۳ ──┼─> ۰۴ ─> ۰۵ ─> ۰۶ ─> ۰۷
۰۲ ───────────┘
```

- ۰۱ و ۰۳ به API ی هسته و به ردیف‌های `paths` ی `apps/etebar/tsconfig.json` (کارت ۰۰) نیاز دارند.
- ۰۴ به هر سه (۰۰ API، ۰۱ endpoint، ۰۳ کوکی) نیاز دارد.
- **پنجرهٔ بین ۰۲ و ۰۴ طبیعی است:** بعد از ۰۲، کاربر واردشده روی `/` می‌ماند ولی هنوز دکمه‌های
  مهمان را می‌بیند. یک موج طول می‌کشد و باگ نیست.
- ۰۵ بعد از ۰۴ چون هر دو `config/landing.ts` را لمس می‌کنند (موج‌های مختلف، پشت‌سرهم).
- ۰۶ تا ۰۴ سبز نشده نوشته نمی‌شود؛ ۰۷ آخرین کارت است.

## ۹. شرط‌های پذیرش کل بسته (سعید)

۱. `next build` ی اعتبار مسیر `/` را **○ (Static)** یا **● (SSG/ISR)** نشان دهد، نه `ƒ` — کارت ۰۲.
۲. Chrome headless با `playwright-core`: مهمان ⇒ دکمه‌های قبلی، **صفر** درخواست به
   `/api/session/landing`؛ عضو واردشده ⇒ اسکلت سپس نام + وضعیت؛ مدیر بی `Personnel` ⇒
   نام + پیشخوان (بی دکمهٔ خرید)؛ کوکی کهنه ⇒ مهمان — کارت ۰۴ و دوباره کارت ۰۷.
۳. `pnpm --filter @atlas/etebar typecheck` صفر خطا.

## پاسخ سعید به سه سؤال باز (۱۴۰۵/۰۸/۰۹، نقل — بر کارت‌ها مقدم است)

1. **خرید بسته / «فاز منفی»:** «خرید سهام هم دوره ای هست، پس باید در دوره ای که باز هست، بنویسه خرید سهام که همونجا کامل می کنیم در فرایند و نمی خواد که بنویسه شما کامل نیستی، و ببره در همون فرایند کاملش کنه. (کلا فاز منفی در سامانه نباید داشته باشیم). وقتی هم که بسته شده خرید سهام، فقط ورود به پیشخوان و گزارش تعاونی را برای سهامدار بنویسه که در پیشخوان پنل میبینه.»
   ⇒ دوره‌ی خرید باز (مهلت نگذشته) ⇒ دکمه‌ی «خرید سهام» برای هر عضو، حتی پروفایل ناقص (فرایند خرید خودش تکمیل را می‌خواهد) — **هیچ پیام منفی** («کامل نیستید»، «سقف پر» و …) روی لندینگ. دوره بسته ⇒ «ورود به پیشخوان» + «گزارش تعاونی» (که در پیشخوان دیده می‌شود). وضعیت‌های «در انتظار تأیید»/«سقف پر» در لندینگ ⇒ بی متن منفی؛ جانشین اگر حالت مبهمی دید از سعید بپرسد.
2. **۰ سهم:** «یک جمله انگیزشی بنویسه در موقع فعال بودن که همین الان سهامدار شو، رسمی باشه جمله و برای پرسنل شرکت چون هست و همزمان جذاب و انگیزشی» ⇒ به‌جای «۰ سهم»، جمله‌ی رسمی و انگیزشی (فقط وقتی دوره باز است). متن پیشنهادی را پیش از کامیت به سعید نشان بده.
3. **آدرس سایت:** «با دو curl در deploy (الف)» — همان که کارت ۰۶ نوشته.

### درخواست تازه‌ی سعید در همین پاسخ (کارت تازه لازم — جانشین بنویسد/بدهد به معمار)
- «چون این پنل با سامانه اعتبار هم یکپارچه هست، پس برای خرید اعتباری هم سهامداران و هم پرسنل سازمان می تونن برن انجام بدن و دکمه اش باید باشه … کسی که اعتبار درخواست نداده بشه درخواست اعتبار، برای کسی که اعتبار خرید داره، بشه خرید اعتباری، و کسی که سقف اعتبارش پر هست بشه نمایش اقساط. البته این برنامه اولیه هست و فعلا باید سامانه اعتبار برای همه به زودی بشه»
- «در تنظیمات سامانه برای این موضوع هم یک دکمه بگذار که در صورت نیاز به غیرفعال کردن، بشه غیرفعالش کرد سامانه اعتبار را و صفحاتش بشه به زودی همونطوری که هست و منوی های کناری هم … بشه به زودی. چون فعلا برای تعاونی فقط بخش های غیر اعتبار باید فعال باشه»
  ⇒ (الف) تنظیم «سامانه اعتبار فعال/غیرفعال» (پیش‌فرض برای تعاونی: **غیرفعال**)؛ غیرفعال ⇒ صفحه‌های اعتبار (credits، purchase-requests، introductions، installments، …) و آیتم‌های منوی کناری «به‌زودی» (صفحه سر جایش، محتوا قفل) و APIهای عضو مربوط بسته. (ب) دکمه‌ی سوم هیرو برای واردشده: فعال ⇒ «درخواست اعتبار» / «خرید اعتباری» / «نمایش اقساط» بر اساس وضعیت اعتبار فرد؛ غیرفعال ⇒ «سامانه اعتبار — به‌زودی» (مثل امروز).
