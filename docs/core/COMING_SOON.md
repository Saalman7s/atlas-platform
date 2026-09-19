# سیستم یکدست «به‌زودی» (ComingSoon)

منشأ: `S1-S` (اسپرینت ۱ وکیل‌یار). این سند مرجع مشترک همه‌ی اپ‌های Atlas است — اپ بعدی که
قابلیتی هنوز پیاده نشده دارد، این سند را بخواند، نه اینکه روکش دست‌ساز خودش را بسازد.

## چرا این سیستم

الزام محصول: هر چیزی که در فازهای بعدی می‌آید، همین حالا در منو/صفحه/کارت دیده شود — با
داده‌ی نمونه‌ی واقع‌نما و یک زبان بصری یکدست «به‌زودی»، نه غایب و نه با یک روکش سلیقه‌ای
مخصوص همان صفحه. الگوی مرجع اولیه `shaback/frontend` بود؛ نسخه‌ی هسته یکدست‌تر و با
توکن‌های تم (نه رنگ هاردکد) بازنویسی شد.

منبع: `packages/core/ui/components/common/coming-soon.tsx` (خروجی از `@atlas/ui`) — **هیچ
اپی این را کپی یا بازسازی نکند.**

## چهار ابزار

### ۱) `<ComingSoon>` — بدنه‌ی اصلی، چهار `variant`

```tsx
import { ComingSoon } from '@atlas/ui'

<ComingSoon
  title="آرشیو مدارک پرونده"
  description="همه‌ی مدارک هر پرونده در یک جا…"
  expectedSprint="۳"
  icon="folder"           // نام آیکون KeenIcons، پیش‌فرض "rocket"
  bullets={['بارگذاری تصویر و PDF', 'اتصال به پرونده و موکل']}
  variant="overlay"        // page (پیش‌فرض) · section · card · overlay
/>
```

| `variant` | کاربرد | مثال زنده در وکیل‌یار |
|---|---|---|
| `page` (پیش‌فرض) | صفحه‌ی کامل هنوز پیاده‌نشده — تنها محتوای صفحه | `app/dashboard/voice/page.tsx` |
| `overlay` | بخشی از صفحه: محتوای نمونه‌ی محو (`blur`) پشت یک روکش شناور — برای اینکه کارفرما ساختار واقعی را هم ببیند | `app/dashboard/documents/page.tsx`, `app/dashboard/bi/page.tsx` (کودکان `children` = کارت/جدول نمونه) |
| `card` | یک کارت مجزا داخل یک شبکه‌ی داشبورد (بقیه‌ی کارت‌ها فعال‌اند، این یکی نه) | — هنوز در وکیل‌یار استفاده نشده؛ برای زمانی که یک KPI/ویجت خاص در شبکه‌ی داشبورد آماده نیست |
| `section` | یک بخش با `border-dashed` داخل یک صفحه‌ی فعال (نه کل صفحه) | — هنوز در وکیل‌یار استفاده نشده |

⚠️ **نکته‌ی نام‌گذاری:** `docs/vakil-yar/tasks/mvp/TASKS.md` این حالت چهارم را «`inline` — نشان
کوچک کنار آیتم منو یا دکمه» توصیف کرده بود. در پیاده‌سازی نهایی، آن نقش (نشان کنار آیتم منو)
را `<ComingSoonBadge>` مجزا برعهده گرفت (پایین را ببینید)، و نام واقعی `ComingSoonVariant`
چهارم در کد `section` است، نه `inline`. اگر جایی به «حالت inline» اشاره شد، منظور همان
`section` است — به کد رجوع کنید، نه به نام قدیمی در سند تسک.

`variant="overlay"` تنها حالتی است که `children` می‌گیرد: محتوای نمونه (کارت/جدول واقعی با
داده‌ی `lib/sample-data`) پشت روکش با `opacity-40 blur-[2px]` و `aria-hidden` رندر می‌شود —
غیرقابل‌کلیک و مخفی از screen reader، فقط برای نشان‌دادن شکل نهایی صفحه به کارفرما.

### ۲) `<ComingSoonBadge>` — نشان کوچک «در فاز X»

```tsx
import { ComingSoonBadge } from '@atlas/ui'

<span className="flex items-center gap-2">
  {title}
  <ComingSoonBadge expectedSprint="۳" />
</span>
```

خودِ `<ComingSoon>` این را داخلش می‌سازد (کنار `title`) — جدا صدایش بزنید فقط وقتی نشان را
بیرون از بدنه‌ی `ComingSoon` لازم دارید: کنار عنوان صفحه در `<PageShell comingSoon
expectedSprint="۳">` (که خودش از `ComingSoonBadge` استفاده می‌کند)، یا کنار آیتم منو در
سایدبار (`components/layouts/sidebar/sidebar-menu.tsx` با `className="ms-auto"` — از
`ms-`/`me-` استفاده کنید، نه `ml-`/`mr-`، وگرنه در RTL جای نشان عوض می‌شود).

### ۳) `comingSoonToast(feature?, expectedSprint?)`

```tsx
import { comingSoonToast } from '@atlas/ui'

<Button onClick={() => comingSoonToast('قابلیت X', '۲')}>…</Button>
```

پاسخ یکسان به کلیک روی هر کنترل کاملاً غیرفعال (نه یک صفحه‌ی جدا، فقط یک دکمه/آیتم بدون
مقصد). در سایدبار، فقط برای `item.disabled === true` صدا زده می‌شود — آیتمی که `comingSoon:
true` دارد ولی `disabled` نیست، مستقیم به صفحه‌ی خودش (که خودش `<ComingSoon>` نشان می‌دهد)
می‌رود. تابعی است نه هوک، پس بیرون از کامپوننت React هم قابل‌فراخوانی است.

### ۴) `<SampleDataNotice expectedSprint?>`

```tsx
import { SampleDataNotice } from '@atlas/ui'

<SampleDataNotice expectedSprint="۳" />
```

نوار هشدار «داده‌ی این صفحه نمونه است، در حساب شما ذخیره نمی‌شود» — روی هر صفحه‌ای که با
`lib/sample-data` کار می‌کند بگذارید تا کاربر نمونه را با داده‌ی واقعی اشتباه نگیرد. وقتی
صفحه به داده‌ی واقعی وصل شد، این کامپوننت و `import` از `lib/sample-data` هر دو باید از
صفحه حذف شوند.

## پراپ `expectedSprint`

هر چهار ابزار بالا `expectedSprint?: string | number` می‌گیرند. با آن، متن از «به‌زودی» به
«در فاز {{phase}}» تبدیل می‌شود — یک وعده‌ی مبهم نیست، شماره‌ی فاز واقعی محصول است. بدون آن
فقط «به‌زودی» نشان داده می‌شود.

## فیلدهای `comingSoon` / `permissions` روی آیتم منو

نوع مشترک منو (`MenuItem` در `@atlas/ui`، `ModuleMenuItem` در `lib/modules/types.ts`)
این فیلدها را دارد:

```ts
{
  title: 'آرشیو مدارک',
  path: '/dashboard/documents',
  icon: 'folder',
  permissions: ['document.archive.manage'],  // دیدپذیری واقعی — can() هسته
  comingSoon: true,                          // نشان S1-S + رفتار «باز می‌شود ولی نشان دارد»
  expectedSprint: '۳',
  // disabled?: true                         // اگر اصلاً صفحه‌ای پشتش نیست — کلیک = toast، نه navigate
}
```

سایدبار خودش نشان را می‌گذارد و رفتار کلیک را مدیریت می‌کند — هیچ صفحه‌ای این منطق را
دستی تکرار نکند. `permissions` مستقل از `comingSoon` است: قابلیت هنوز پیاده‌نشده هم باید
زیر همان دروازه‌ی نقش/طرحی باشد که در نسخه‌ی نهایی خواهد داشت (تا وقتی فعال شد، رفتار
دیدپذیری همان‌جا از قبل درست باشد) — مگر اینکه صفحه فقط `requireAuth()` بخواهد چون هنوز
مشخص نیست کدام نقش صاحبش می‌شود.

## رشته‌ها و ترجمه

طبق قاعده‌ی ۱۳ `AGENT_TEMPLATE.md`: متن پیش‌فرض این چهار ابزار در کد **انگلیسی** است
(`i18next.t('atlasUi.comingSoon.*', { defaultValue: '…' })`). ترجمه‌ی فارسی/انگلیسی هر اپ
در `apps/<app>/i18n/messages/{fa,en}.json` زیر namespace `atlasUi.comingSoon` می‌آید. اگر
اپ جدید این namespace را ترجمه نکند، متن انگلیسی fallback دیده می‌شود (نه کرش) — ولی برای
تحویل فارسی، ترجمه را اضافه کنید.

## چک‌شده در حالت تاریک و راست‌چین (S1-S، ۱۴۰۵/۰۶/۲۹)

هر چهار `variant` + `ComingSoonBadge` + `comingSoonToast()` + `SampleDataNotice` در حالت
روشن/تاریک و راست‌چین در مرورگر تست شدند (صفحات واقعی وکیل‌یار: `documents`, `bi`,
`marketplace/templates` برای overlay؛ `voice`, `subscription` و… برای `page`؛ یک صفحه‌ی
موقت برای `card`/`section` که هنوز مصرف‌کننده‌ی واقعی ندارند). نتیجه: **هیچ اشکالی پیدا
نشد** — رنگ‌ها همه از طریق توکن‌های CSS (`--color-warning-soft`/`--color-warning-accent` با
fallback مقیاس زرد Tailwind) می‌آیند و با `dark:` جدا تعریف شده‌اند (به‌جز رنگ متن آیکون و
`SampleDataNotice` که از یک زرد میانی مشترک بین دو حالت استفاده می‌کنند — الگوی تکرارشده در
`badge.tsx`/`alert.tsx` هم همین است؛ نسبت کنتراست اندازه‌گیری‌شده در حالت تاریک ≈ ۵:۱، بالای
حداقل AA). هیچ کلاس جهت‌دار هاردکد (`pl-`/`pr-`/`ml-`/`mr-`) در `coming-soon.tsx` نیست؛
سایدبار هم برای نشان از `ms-auto` استفاده می‌کند.

## سند مرتبط

- `docs/vakil-yar/features/sprint1-remaining.md` — تله‌های RTL/تاریک مشترک همه‌ی نشست‌های
  اسپرینت ۱ (بند ۲).
- `docs/vakil-yar/tasks/mvp/TASKS.md` بخش `S1-S` — چک‌لیست پیاده‌سازی اولیه.
