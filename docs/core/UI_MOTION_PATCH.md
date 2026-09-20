# پچ حرکت و تعامل مترونیک — لایه‌ی تجربه‌ی کاربری مشترک اطلس

> **وضعیت: ساخته و اجرا شد.** ۱۴۰۵/۰۶/۳۰ — اولین مصرف‌کننده `apps/vakil-yar` (داشبورد + صفحات «به‌زودی»).
> این سند دیگر spec نیست؛ **مستند همان چیزی است که در `packages/core/ui` وجود دارد** و بقیه‌ی اپ‌ها از آن برمی‌دارند.
>
> قاعده‌ی حاکم تغییر نکرده: **پچ روی مترونیک، نه فورک مترونیک.** هیچ پرایمیتیو `components/ui/**`
> فورک نشد، هیچ توکن رنگی بازنویسی نشد، و هیچ رشته‌ی فارسی داخل هسته هاردکد نشد.

---

## ۱. چه بود / چه اضافه شد

| فایل | قبل | بعد |
|---|---|---|
| `components/common/motion.tsx` | — | **جدید، ۴۲۸ خط.** توکن‌های زمان‌بندی، `FadeIn`/`SlideIn`/`Stagger`/`Pop`، `StateTransition`، `AnimatedNumber`/`AnimatedProgress`، `MotionProvider`، و re-export موشن |
| `components/common/illustrations.tsx` | — | **جدید، ۵۰۸ خط.** ۱۳ طرح SVG درون‌خطی با `currentColor`/توکن |
| `components/common/skeletons.tsx` | — | **جدید، ۹۵ خط.** `SkeletonText`/`SkeletonCard`/`SkeletonCardList`/`SkeletonTable`/`SkeletonStats` |
| `styles/motion.css` | — | **جدید، ۱۷۳ خط.** بازخورد پرس، هاور فقط با اشاره‌گر، هدف لمسی، `prefers-reduced-motion` |
| `components/common/empty-state.tsx` | ۶۱ خط، فقط `<img>` از `/media/illustrations/<n>.svg` | prop تازه‌ی `art` (طرح درون‌خطی)، `variant="plain"`، slot `children`، ورود نرم. **امضای قدیمی دست‌نخورده** |
| `components/common/coming-soon.tsx` | ۱۸۸ خط، چهار حالت + نشان + توست | prop تازه‌ی `art` (پیش‌فرض فقط در `variant="page"`)، آبشار روی bullets با `role=list` |
| `components/common/page-shell.tsx` | `StatTile.value: string` | `value: ReactNode` — تا محل فراخوانی بتواند `<AnimatedNumber>` بدهد |
| `index.ts` | — | صادرات سه ماژول تازه |

> `motion@12.34.0` از قبل وابستگی `packages/core/ui` بود (و در `components/ui/avatar-group.tsx` مصرف می‌شد).
> **هیچ وابستگی تازه‌ای به هیچ `package.json`ی اضافه نشد** و `pnpm-lock.yaml` لمس نشد.

---

## ۲. چرا موشن فقط در هسته زندگی می‌کند

`motion` وابستگی مستقیم `packages/core/ui` است. با `node-linker=isolated` این مونوریپو، اپ‌ها
**نمی‌توانند** `motion/react` را مستقیم import کنند (باندل می‌شکند). پس:

- هر چیزی که به موشن نیاز دارد در `components/common/motion.tsx` نوشته و از `@atlas/ui` صادر می‌شود؛
- برای فرار از محدودیت، خودِ `motion` و `AnimatePresence` هم re-export شده‌اند:
  ```tsx
  import { m, AnimatePresence } from '@atlas/ui'   // به‌جای import از 'motion/react'
  ```
- هیچ اپی `motion` را به `package.json` خودش اضافه نمی‌کند — نه واگرایی لاک‌فایل، نه نسخه‌ی دوم در باندل.

---

## ۳. دسترس‌پذیری — `prefers-reduced-motion` در دو لایه

**یکی بدون دیگری کافی نیست.**

1. **لایه‌ی JS** (`motion.tsx`): `useReducedMotion()` حرکت را **حذف** می‌کند، نه «کوتاه‌تر» —
   `FadeIn`/`Stagger`/… یک `<div>` ساده برمی‌گردانند، بدون هیچ استایل درون‌خطیِ framer.
   `MotionProvider` هم `MotionConfig reducedMotion="user"` را بالای درخت می‌نشاند.
2. **لایه‌ی CSS** (`styles/motion.css`): انیمیشن/ترنزیشن‌های **خالصِ CSS** را خاموش می‌کند —
   `tw-animate-css`، انیمیشن‌های `data-state` رادیکس، و `active:scale` خودِ همین فایل.

دو نکته‌ی عمدی در بلوک CSS:
- مدت `0.01ms` و نه `animation: none` — چون رادیکس/vaul برای بستن پنل منتظر `animationend` می‌مانند؛
  با `none` آن رویداد هرگز نمی‌آید و دیالوگ «باز» گیر می‌کند.
- `.animate-spin` تنها استثناست: اسپینر تنها نشانه‌ی «هنوز کار می‌کنم» است و فریزکردنش صفحه را
  خراب نشان می‌دهد. `.animate-pulse` استثنا نیست و خاموش می‌شود.

**تأیید عملی (Playwright، `reducedMotion: 'reduce'`):**

| اندازه‌گیری | عادی | با reduce |
|---|---|---|
| `transitionDuration` دکمه | `0.15s … 0.12s` | `1e-05s` |
| `transitionDuration` کارت | `0.18s` | `1e-05s` |
| استایل درون‌خطیِ `StaggerItem` | `opacity: 1; transform: none;` | `null` (یعنی `<div>` ساده) |

---

## ۴. مرجع کوتاه API

### حرکت — `@atlas/ui`

```tsx
import {
  MotionProvider,            // یک‌بار بالای درخت اپ
  FadeIn, SlideIn, Pop,      // ورود یک بلوک
  Stagger, StaggerItem,      // ورود آبشاری فهرست/شبکه
  StateTransition,           // انتقال نرم بین حالت‌ها
  AnimatedNumber,            // عدد شمارنده (KPI)
  AnimatedProgress,          // نوار پیشرفت، RTL-aware
  motionTokens,              // توکن‌های زمان‌بندی
  useReducedMotion, useDirection, useStartSign,
  m, AnimatePresence,        // خودِ موشن، برای کارهای سفارشی
} from '@atlas/ui'
```

| توکن | مقدار | کاربرد |
|---|---|---|
| `duration.micro` | ۰.۱۲s | بازخورد پرس/هاور |
| `duration.fast` | ۰.۱۸s | آیکون، نشان، تعویض متن |
| `duration.base` | ۰.۲۴s | کارت، ردیف، آیتم فهرست |
| `duration.section` | ۰.۳۴s | بخش/صفحه — سقف |
| `stagger` | ۰.۰۴۵s | فاصله‌ی آبشاری |
| `staggerMax` | ۰.۲۸s | **سقف کل آبشار** |

> `Stagger` تعداد فرزندان را می‌شمارد و فاصله را فشرده می‌کند تا کل آبشار از `staggerMax`
> بیشتر نشود — وگرنه فهرست ۵۰تایی ۲.۲۵ ثانیه طول می‌کشید و ردیف‌های آخر بعد از شروع
> خواندنِ کاربر می‌آمدند. این «کند» است، نه «نرم».

### جهت‌داری (RTL)

`SlideIn` لبه را **منطقی** می‌گیرد (`start`/`end`/`top`/`bottom`)، نه چپ/راست فیزیکی.
`useStartSign()` علامت محور X را از `document.documentElement.dir` می‌خواند
(`useSyncExternalStore` با snapshot سمت سرورِ `rtl`، تا hydration mismatch ندهد).

> **قاعده‌ی ۱۲:** `dir="rtl"` فقط در `app/layout.tsx` اپ. هیچ‌کدام از این کامپوننت‌ها
> آن را هاردکد نمی‌کنند.

### کلاس‌های CSS (`styles/motion.css`)

| کلاس | کار |
|---|---|
| `kt-press` | بازخورد پرس برای چیزی که دکمه نیست (کارت، ردیف، لینک) |
| `kt-card-interactive` | بالا آمدن روی هاور (فقط با اشاره‌گر) + فرو رفتن روی پرس |
| `kt-touch-target` / `kt-touch-target-square` | حداقل ۴۴px، فقط روی `pointer: coarse` |
| `kt-scroll-x` | اسکرول افقی داخل ظرف خودش (`overscroll-contain`) — جدول روی موبایل کل صفحه را نکشد |

> `[data-slot="button"]` را خودِ `button.tsx` مترونیک می‌گذارد، پس بازخورد پرسِ همه‌ی دکمه‌ها
> بدون لمس‌کردن cva دکمه و بدون از دست دادن هیچ واریانتی اعمال می‌شود.
>
> **هدف لمسی ۴۴px عمداً سراسری نشد**: نسخه‌ی سراسری یا چیدمان هر نوارابزاری را عوض می‌کند،
> یا با یک شبه‌المان بزرگ‌تر از جعبه کلیکِ دکمه‌ی بغلی را می‌دزدد. هر دو رگرسیون کارکردی‌اند.

### طرح‌ها — `Illustration`

```tsx
import { Illustration, ILLUSTRATIONS, type IllustrationName } from '@atlas/ui'
<Illustration name="cases" className="text-muted-foreground" />
```

۱۳ نام: `cases` · `clients` · `finance` · `checklist` · `staff` · `calendar` · `sessions` ·
`documents` · `chat` · `chart` · `search` · `inbox` · `comingSoon`

بیشتر جاها مستقیم لازم نیست — از طریق `EmptyState art=` و `ComingSoon art=` می‌آید.

---

## ۵. چطور مصرف می‌شود

### حالت خالی

```tsx
<EmptyState
  art="cases"                                   // ← طرح درون‌خطی
  title="پرونده‌ای ثبت نشده"
  description="با دکمه‌ی «افزودن پرونده» اولین پرونده را بسازید."
/>
```

`variant="plain"` وقتی محل فراخوانی از قبل داخل یک `Card`/سلول جدول است (کارت تودرتو زشت می‌شود).

> **امضای قدیمی هنوز کار می‌کند** (`illustration="11"` → `/media/illustrations/11.svg`) چون
> ~۸۰ محل فراخوانی در اعتبار/بازار/میزبان/کالاپیکس روی آن نشسته‌اند. ولی مسیر توصیه‌شده `art` است —
> هم به‌خاطر حالت تاریک، هم چون آن فایل‌های استاتیک در بعضی اپ‌ها **اصلاً وجود ندارند** (بند ۸).

### فهرست با سه حالت

```tsx
<StateTransition stateKey={loading ? 'loading' : rows.length === 0 ? 'empty' : 'list'}>
  {loading ? <SkeletonCardList count={3} />
   : rows.length === 0 ? <EmptyState art="cases" title="…" />
   : <Stagger className="space-y-3">
       {rows.map((r) => (
         <StaggerItem key={r.id}>
           <Card className="kt-card-interactive">…</Card>
         </StaggerItem>
       ))}
     </Stagger>}
</StateTransition>
```

> `stateKey` را **شامل تعداد نکنید** — وگرنه هر بار که یک ردیف اضافه می‌شود کل فهرست دوباره
> fade می‌خورد. فقط تعویض *نوع حالت* باید انیمیشن بگیرد.

### KPI شمارنده

```tsx
const faDigits = (n: number) => String(Math.round(n)).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)])

<StatTile label="پرونده‌های در جریان" value={<AnimatedNumber value={59} format={faDigits} />} />
```

> قالب‌بندی (رقم فارسی، جداکننده) **بیرون از `@atlas/ui`** می‌ماند — کامپوننت مشترک نباید هیچ
> فرضی درباره‌ی locale بکند (قاعده‌ی ۱۳/۱۴).

---

## ۶. یک اپ دیگر (اعتبار، بازار، میزبان، فیش حقوقی) چطور برش می‌دارد

سه قدم. هیچ‌کدام وابستگی جدید لازم ندارند.

**۱) لایه‌ی CSS را import کن** — در `app/globals.css`، **بعد از** import‌های مترونیک:

```css
@import "../styles/metronic/scrollable.css";
@import "../../../packages/core/ui/styles/motion.css";   /* ← این خط */
```

ترتیب مهم است: بلوک `prefers-reduced-motion` انتهای فایل باید بر انیمیشن‌های خالصِ CSS مترونیک
هم غلبه کند.

**۲) `MotionProvider` را mount کن** — در `app/providers.tsx`، داخلی‌ترین لایه:

```tsx
import { MotionProvider } from '@atlas/ui'
…
<QueryClientProvider client={queryClient}>
  <MotionProvider>{children}</MotionProvider>
</QueryClientProvider>
```

**۳) ترجمه‌ی `atlasUi` را داشته باش** — اگر اپ از قبل namespace `atlasUi` را در
`i18n/messages/fa.json` دارد (همه‌ی اپ‌های فعلی دارند)، چیزی لازم نیست. رشته‌های تازه‌ای در این
پچ اضافه **نشد**؛ همه‌ی متن‌های کاربرپسند از props می‌آیند.

بعد از آن، `art=` را به `EmptyState`های موجود اضافه کن و `Stagger`/`StateTransition` را
جایی که فهرست داری. هیچ‌کدام breaking نیست — همه additive است.

---

## ۷. تله‌هایی که واقعاً افتادیم (دوباره نیفتید)

**۱. `className="text-background"` روی یک شکل SVG، خط دورش را هم محو می‌کند.**
کلاس مقدار `color` را عوض می‌کند، پس **هم** `fill="currentColor"` **و هم** `stroke="currentColor"`
همان رنگ می‌شوند — سفید روی سفید. برای شکلی که «پرشده با رنگ A، خط دور با رنگ B» می‌خواهد:

```tsx
<rect fill="var(--background)" stroke="currentColor" strokeWidth="2.5" />
```

یعنی fill از متغیر توکن، و `currentColor` آزاد بماند تا از ظرف `<Art>` رنگ
`text-muted-foreground` را برای خط دور بیاورد. کلاس `text-*` فقط روی `<g>`هایی درست است که
**فقط** fill دارند (گروه primary). این ۲۱ شکل را محو کرده بود.

**۲. `as const` + مقدار پیش‌فرض پارامتر = تایپ لیترال.**
`motionTokens` با `as const` تعریف شده، پس `motionTokens.rise` تایپ `10` دارد (نه `number`)
و `function f(distance = motionTokens.rise)` پارامتر را به همان لیترال تنگ می‌کند — بعد
`f(20)` خطای تایپ می‌دهد. annotation صریح لازم است:

```ts
export function fadeRiseVariants(distance: number = motionTokens.rise) { … }
```

(داخل یک `interface` با `distance?: number` این مشکل پیش نمی‌آید — فقط توابع بدون annotation.)

**۳. `Stagger`/`StaggerItem` یک `<div>` رندر می‌کنند.**
اگر جای `<ul>/<li>` می‌نشینند، `role="list"`/`role="listitem"` بدهید وگرنه screen reader دیگر
«فهرست، ۴ مورد» نمی‌گوید.

**۴. اسکرین‌شات از پنل مرورگر ابزار، رنگ‌وفا نیست.**
پنل تصاویر را با تم تیره‌ی خودش رندر می‌کرد در حالی که اپ واقعاً `light` بود
(`getComputedStyle(document.body).backgroundColor === 'rgb(255,255,255)'`).
برای شواهد رنگی از Playwright مستقیم استفاده کنید، نه از عکس پنل.

---

## ۸. آنچه هنوز باز است

**۱. `/media/illustrations/*.svg` در بعضی اپ‌ها اصلاً وجود ندارد.**
مسیر قدیمی `EmptyState` به فایل استاتیک per-app وصل است و این فایل‌ها هماهنگ نیستند:

| اپ | فایل‌های غایب که کد به آن‌ها ارجاع می‌دهد |
|---|---|
| `bazaar` | `11.svg`، `18.svg` (در `user-list.tsx`، `organization-list.tsx`) |
| `mizban` | `1.svg`، `11.svg`، `18.svg` |

یعنی امروز آن صفحات آیکون تصویر شکسته نشان می‌دهند. **این از قبل خراب بوده و ربطی به این پچ
ندارد** — ولی رفعش همین است: `art="<name>"` به‌جای `illustration="<n>"`.

**۲. `calendar-panel.tsx:53` — خطای lint از پیش‌موجود.**
`react-hooks/set-state-in-effect`: افکت برای «ماه اولیه» به‌صورت همگام `setEvents(initialEvents)`
صدا می‌زند. این نشست آن فایل را **لمس نکرده**. رفع درستش یک تصمیم محصولی می‌خواهد
(موقع بارگذاری ماه جدید، رویدادهای ماه قبل بماند یا صفحه خالی شود؟) و چون تقویم تازه ساخته
شده، بدون آن تصمیم دست‌کاری‌اش ریسک رگرسیون دارد.

**۳. `kalapix` build سبز نیست** — `app/candidates/page.tsx` از `useSearchParams()` بدون
`Suspense` استفاده می‌کند. بی‌ربط به `@atlas/ui`؛ از قبل موجود.

**۴. `pnpm build` سراسری (turbo) روی این ماشین بلاک است** — `dist/` هفت پکیج مالکیت `root`
دارند (از اجرای کانتینر با کاربر root، ۱۴۰۵/۰۶/۲۷) و `rm -rf dist` در اسکریپت build
`Permission denied` می‌گیرد: `crypto`، `jobs`، `scraper`، `persian-text`، `nestjs`،
`woocommerce`، `excel-import`. رفعش `chown` با sudo است. دور زدنش: build هر اپ با
`pnpm --filter <app> build`.

**۵. دامنه‌ی خارج از کار:** صفحه‌ی فرود `app/(landing)/**`، قالب‌های رزومه `app/vakil/**`،
و خروجی چاپ `@atlas/print` عمداً لمس نشدند.

---

## ۹. نامتغیرهایی که دست نخوردند

این‌ها با هزینه به‌دست آمده‌اند و شکستنشان در تست معمولی دیده نمی‌شود. این نشست هیچ‌کدام را لمس نکرد:

1. **گیت قابلیت** — `components/layouts/sidebar/sidebar-menu.tsx` خط ۸۸–۹۲ و
   `bottom-nav/bottom-nav.tsx`. هر دو فایل **بایت‌به‌بایت دست‌نخورده‌اند**
   (`git log` روی بازه‌ی این نشست: خالی).
2. **مرز کلاینت/سرور قابلیت‌ها** — `can()` در `'use client'` صدا زده نشد.
3. **`import type` از `@/lib/db`** در مسیر کلاینت.
4. **`env(safe-area-inset-bottom)`** در نوار پایین.
5. **RTL** — `ps-`/`pe-`/`ms-`/`me-`؛ انیمیشن‌های جهت‌دار از `useStartSign()`.
6. **تاریخ جلالی** با `@atlas/persian-date`.
