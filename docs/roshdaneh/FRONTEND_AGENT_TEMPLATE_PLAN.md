# طرح انطباق فرانت رشدانه با `AGENT_TEMPLATE.md` و ساختار مدرن Metronic

وضعیت: **طرح پیشنهادی، پیش از پیاده‌سازی** — ۱۴۰۵/۰۹/۲۴ (۲۰۲۶-۱۲-۱۵).
دامنه: کل فرانت `apps/roshdaneh` (صفحه‌ها، پوسته‌ها، کامپوننت‌ها، فرم‌ها، جدول‌ها و استایل‌ها).
مرجع اصلی: `docs/core/AGENT_TEMPLATE.md` (قوانین سریع Metronic برای Agent) و
`docs/core/TEMPLATE.md`؛ مرجع بصری/ساختاری: `vendor/metronic/` و `@atlas/ui`.

> **تصمیم پایه:** فرانت رشدانه باید ظاهر و ساختار Metronic/Persian-RTL را از طریق
> `@atlas/ui` رعایت کند و مثل بقیهٔ اپ‌های پلتفرم، از کامپوننت مشترک، DataGrid،
> Container/Toolbar، فرم‌های react-hook-form + zod، React Query، تاریخ جلالی و توکن‌های
> رنگ استفاده کند. هیچ کامپوننت عمومی محلی کپی نمی‌شود؛ هر نیاز عمومی در `@atlas/ui`
> ساخته می‌شود و نیازهای خاص کسب‌وکار در پوشهٔ همان فیچر می‌مانند.

## ۱. وضعیت فعلی (سنجیده‌شده از کد)

| موضوع | آمار فعلی | نمونه/نکته |
|---|---|---|
| صفحه‌ها | ۱۲۹ `page.tsx` (۶۷ صفحه `'use client'`) | بخش زیادی از صفحه‌ها کلاینت کامل‌اند و منطق fetch/فرم/جدول را در یک فایل جمع کرده‌اند |
| فایل‌های TSX | ۲۷۶ در `app`، ۲۵ در `components`، ۱۸ در `bonyad/components` | ساختار دوگانهٔ `components` و `bonyad/components` |
| استفاده از `@atlas/ui` | ۲۷۴ فایل import می‌کنند (نقطهٔ قوت) | پایهٔ خوبی هست، اما در کنارش کپی‌های محلی هم مانده |
| import محلی UI/Common | ۴۰ فایل از `@/components/common/*`، `@/bonyad/components/common/*` یا `components/ui` استفاده می‌کنند | `user-avatar` در دو مسیر کپی شده؛ `stat-box`، `person-status-badge`، `guest-edit-sheet` و… در هر دو شاخهٔ `components` و `bonyad/components` هستند |
| کپی‌های تکراری | ۳۰ فایل در `components/common` و `bonyad/components/common`؛ ۸ فایل بین دو نسخه اختلاف دارند | `cancel-person-dialog`، `delete-person-dialog`، `member-form`، `plate-input` و… drift کرده‌اند |
| تکرار پوشه‌های زیرساختی | `providers/` و `bonyad/providers/`، `config/` و `bonyad/config/` (اختلاف دارند)، `styles/` و `bonyad/styles/` | ریسک واگرایی تنظیمات/تم و استایل |
| `dir="rtl"` در کامپوننت‌ها | ۸۳ مورد در TSXها | در `app/layout.tsx` درست است؛ اما ده‌ها صفحه/پوسته `dir="rtl"` هاردکد دارند (نقض قانون ۱۲) |
| تاریخ شمسی | ۳۶ مورد `toLocaleDateString/toString('fa-IR')` در مقابل ۴۱ فایل import از `@atlas/persian-date` | `itekaf/page.tsx`، `itekaf/manage/page.tsx`، `payment/page.tsx` تاریخ را با `fa-IR` نمایش می‌دهند |
| کلاس‌های فیزیکی RTL | دست‌کم ۷۲ مورد `ml-/mr-/pl-/pr-/left-/right-/text-left` | `app-shell.tsx` پرکاربردترین نمونه است (`right-0`، `border-l`، `lg:right-72`، `lg:pr-72`، `-left-1`) |
| رنگ هاردکد | ۲۵۲ مورد در ۴۴ فایل (`text-emerald-*`، `bg-amber-*`، `text-red-*` و…) | به‌جای توکن‌های `text-success`، `bg-warning/10`، `text-destructive` و… |
| `style={{}}` | ۳۴ مورد | نقض قانون ۵/۶؛ باید با کلاس یا prop جایگزین شود |
| کامنت مرجع Metronic | ۱۲ فایل از کل TSXها `// Source: vendor/metronic/...` دارند | بیشتر در hosting/mizban؛ اکثر صفحه‌های اصلی رشدانه فاقد مسیر مرجع‌اند |
| آیکون | ۸۳ فایل import از `lucide-react`؛ ۱۶۹ استفاده از `KeenIcon` | الگوی آیکون دوگانه؛ استاندارد Metronic، `KeenIcon` از `@atlas/ui` است |
| DataGrid | ۳۲۲ ارجاع `DataGrid` در TSXها (نقطهٔ قوت در میزبان) | اما ۵۴ `<button>` خام و چند جدول HTML ساده در سایر بخش‌ها مانده |
| فرم‌ها | ۴۱ فایل react-hook-form/zod (بیشتر در `mizban` و `hosting/register`) | صفحه‌هایی مثل `itekaf`، `itekaf/manage`، `settings` فرم دستی با `useState` و fetch دستی دارند |
| داده‌گیری | ۳۹ `page.tsx` دارای `fetch(`، ۲۶ مورد `useEffect`، ۱۴ مورد `useQuery` | الگوهای موازی؛ بخشی با React Query وبخش زیادی با effect دستی |
| بازخورد و مودال | ۳۵ استفاده از toast/sonner، ۴ مورد modal دستی `fixed inset-0` | باید به الگوی ثابت `toast`، `Dialog`، `Sheet` و `AlertDialog` یکسان شود |
| پوستهٔ اصلی | `components/roshdaneh/app-shell.tsx` پیاده‌سازی سفارشی با لوکال‌استیت و polling دارد | پوستهٔ میزبان (`bonyad/components/hosting/hosting-shell.tsx`) از `Sidebar/HeaderBreadcrumb/HeaderUserMenu/Footer` در `@atlas/ui` استفاده می‌کند و الگوی بهتری است |
| مسیرهای تکراری | درخت‌های `app/dashboard/hosting/*` و `app/dashboard/roshdaneh/mizban/*` موازی‌اند | بخش زیادی از UI میزبان دو بار تکرار شده و باید پس از نقشه‌برداری مسیرها یکی/واسط شود |

جمع‌بندی: رشدانه زیرساخت `@atlas/ui`، React Query، RHF/Zod، Sonner و DataGrid را دارد، اما
هم‌زیستی کد قدیمی و تازه باعث نقض پراکندهٔ قوانین `AGENT_TEMPLATE.md`، تکرار کامپوننت و
ناهماهنگی تجربهٔ کاربری شده است. هدف این طرح رساندن **کل فرانت** به یک استاندارد واحد و
قابل نگه‌داری است، نه بازنویسی یک‌بارهٔ ۱۲۹ صفحه.

## ۲. شکاف‌ها به تفکیک قوانین `AGENT_TEMPLATE.md`

| قانون | وضعیت فعلی در رشدانه | اقدام لازم |
|---|---|---|
| ۰ — همه‌چیز از `@atlas/ui` | کپی‌های محلی `components/common/*`، `bonyad/components/common/*` و `ui/user-avatar`؛ ۴۰ فایل import محلی | انتقال کامپوننت‌های عمومی به `packages/core/ui`، حذف کپی‌های محلی، اصلاح importها |
| ۱ — کپی از Metronic | فقط بخشی از hosting/mizban کامنت Source دارند؛ اکثر صفحات اصلی الگوی Metronic ندارند | انتخاب مرجع Metronic برای هر نوع صفحه و بازچینی طبق آن |
| ۲ — حذف نکن، TODO کن | در بازنویسی‌ها ممکن است المان‌ها حذف شوند | قاعدهٔ بازبینی PR: المان بلااستفاده `{/* TODO */}` شود تا تصمیم آگاهانه گرفته شود |
| ۳ — ساختار فولدر | برخی صفحه‌ها یک فایل بزرگ کلاینتی‌اند؛ helperها پراکنده | الگوی `page.tsx` سرور + `_components` + `_hooks` + `schemas` + `constants` |
| ۴ — کپی dependency | بعضی وابستگی‌ها/کامپوننت‌ها محلی کپی شده‌اند | هر کامپوننت عمومی فقط در `@atlas/ui`؛ در صورت نبود، اضافه‌کردن به core با ترجمهٔ `atlasUi` |
| ۵ — import از `@atlas/ui` و بدون style inline | ۴۰ فایل import محلی، ۳۴ `style={{}}`، ۵۴ `<button>` خام | حذف importهای محلی UI، جایگزینی style با class/prop، استفاده از `Button`/`Input` مشترک |
| ۶ — رنگ از design token | ۲۵۲ رنگ palette هاردکد در ۴۴ فایل | جایگزینی با `bg-primary`, `text-success`, `border-border`, `bg-muted` و…؛ بررسی حالت dark |
| ۷ — تاریخ جلالی | ۳۶ مورد `fa-IR` locale | جایگزینی همه با `toJalali`/`toJalaliDateTime` از `@atlas/persian-date`؛ منع `toISOString()` برای تاریخ تقویمی |
| ۸ — RTL با start/end | ۷۲ مورد کلاس فیزیکی و ۸۳ مورد `dir="rtl"` | حذف `dir`های تکراری (فقط `<html dir="rtl">`)، جایگزینی با `ms/me/ps/pe/start/end/text-start` |
| ۹ — کامنت مسیر مرجع | ۱۲ فایل از ۳۱۹ TSX | افزودن `// Source: vendor/metronic/...` برای هر صفحه/کامپوننت کپی‌شده از Metronic |
| ۱۰ — typecheck | باید در طول کار سبز بماند | اجرای `tsc --noEmit` و `lint` در هر فاز/PR |
| ۱۱ — معیار Metronic upstream | مقایسه‌های پراکنده بین اپ‌ها | هر اختلاف با `vendor/metronic/...` حل شود، نه با کپی اکوسیستم |
| ۱۲ — RTL سراسری | `dir="rtl"` در ده‌ها صفحه/کامپوننت | فقط در `app/layout.tsx`؛ حذف از پوسته‌ها و صفحه‌ها |
| ۱۳ — رشتهٔ مشترک انگلیسی | هر رشتهٔ جدید در `@atlas/ui` باید انگلیسی + ترجمهٔ `atlasUi` باشد | رعایت در همهٔ کامپوننت‌های منتقل‌شده/جدید؛ فارسی فقط در `apps/roshdaneh/i18n/messages/fa.json` یا داخل صفحات اپ |
| ۱۴ — generic کردن به‌جای duplicate | دو نسخهٔ اختلافی common و پوسته/پروایدر تکراری | اول generic کردن در core، سپس حذف نسخه‌های تکراری |

### شکاف‌های «ساختار مدرن» فراتر از جدول قوانین

1. **مرز Server/Client:** ۶۷ صفحه کلاینتی هستند و metadata/guard/داده‌گیری سمت سرور را سخت
   می‌کنند؛ صفحه‌های بزرگ باید به Server Component (پوسته، metadata، مجوز) + Client View
   تقسیم شوند.
2. **یکنواختی داده‌گیری:** `useEffect + fetch` در برابر React Query؛ باید hookهای `use-*` با
   queryKey، خطای مشترک و invalidation بعد از mutation یکسان شوند.
3. **یکنواختی جدول/فیلتر:** DataGrid در میزبان خوب جا افتاده اما در بخش‌های کاربری جدول‌ها
   ساده/دستی‌اند؛ الگوی واحد `DataGrid` + toolbar جست‌وجو/فیلتر/صفحه‌بندی لازم است.
4. **یکنواختی فرم و بازخورد:** فرم‌های دستی، خطای inline و modalهای دستی؛ باید به
   `react-hook-form + zodResolver`، `Form`/`Input`/`Select`، `toast.success/error` و
   `AlertDialog` برای حذف تبدیل شوند.
5. **حالت‌های صفحه:** `loading.tsx`/`error.tsx` و `EmptyState`/`ErrorState` (در `@atlas/ui`)
   باید برای صفحه‌های فهرست/جزئیات استفاده شوند، نه Loaderهای پراکنده.
6. **پوستهٔ ناوبری:** `app-shell` سفارشی باید با الگوی پوستهٔ Metronic (`Sidebar`،
   `HeaderBreadcrumb`، `HeaderUserMenu`، `Footer` از `@atlas/ui`) یکسان و RTL-safe شود.
7. **دسترس‌پذیری و موبایل:** برچسب‌های فرم (`Label`)، `aria-*`، فوکوس‌پذیری، ناوبری کیبورد و
   بررسی عرض‌های موبایل در چک‌لیست هر صفحه.

## ۳. معماری و ساختار هدف

### اصول

1. **ظاهر و کامپوننت مشترک:** هر صفحه از ترکیب `@atlas/ui` (Container/Toolbar/Card/DataGrid/
   Dialog/Sheet/Form/Tabs/Badge/Button/KeenIcon/EmptyState/ErrorState/Skeleton) و الگوی
   Metronic ساخته می‌شود؛ هیچ `components/ui` یا `components/common` عمومی در اپ رشدانه
   نمی‌ماند.
2. **مرز منطقی:** منطق کسب‌وکار اپ در `apps/roshdaneh` و کامپوننت عمومی در
   `packages/core/ui`؛ اگر کامپوننت مختص میزبان/اعتکاف/باشگاه است، در پوشهٔ همان فیچر
   (`_components` یا `bonyad/components/<feature>`) می‌ماند.
3. **Server-first:** هر مسیر صفحه با `page.tsx` سرور (metadata، بررسی نشست/مجوز، واکشی اولیه
   در صورت نیاز) شروع می‌شود و تعامل‌ها در کامپوننت‌های کلاینتی کوچک `_components` انجام
   می‌شود. `'use client'` فقط روی بخش تعاملی می‌آید، نه کل صفحه.
4. **ساختار پوشهٔ فیچر مطابق Metronic:**
   ```
   app/dashboard/<feature>/
   ├── page.tsx                 ← Server: metadata + guard + Container/Toolbar/PageShell
   ├── loading.tsx
   ├── error.tsx
   ├── _components/             ← بخش‌های UI همان فیچر
   ├── _hooks/                  ← hookهای React Query/فرم همان فیچر
   ├── schemas/ یا lib/validations ← zod schema
   └── constants/               ← برچسب وضعیت، ستون‌ها، گزینه‌ها
   ```
   برای جزئیات + تب‌ها: `layout.tsx` (Toolbar + UserHero + Tabs) و `[id]/page.tsx`ها طبق
   الگوی `AGENT_TEMPLATE.md`.
5. **RTL سراسری:** `<html lang="fa" dir="rtl">` فقط در `app/layout.tsx`؛ همه‌جا از
   `ms/me/ps/pe/start/end/text-start` و `gap` استفاده می‌شود. هیچ `dir="rtl"` در کامپوننت
   مشترک یا صفحه نیست.
6. **تاریخ/عدد/مبلغ:** تاریخ با `@atlas/persian-date` (`toJalali`/`toJalaliDateTime`)؛
   `JalaliDatePicker` برای ورود تاریخ؛ نمایش مبلغ با helper مشترک تومان/ریال؛ بدون
   `toLocaleDateString('fa-IR')` و بدون `toISOString()` برای تاریخ تقویمی.
7. **رنگ‌ها و تم:** فقط توکن‌های معنایی Metronic/Tailwind (`bg-card`, `text-foreground`,
   `text-muted-foreground`, `border-border`, `bg-primary/10`, `text-success`,
   `text-warning`, `text-destructive`, `bg-muted`)؛ هیچ رنگ palette هاردکد و هیچ
   `style={{}}` بی‌دلیل.
8. **آیکون:** `KeenIcon` از `@atlas/ui` پیش‌فرض است. Lucide فقط برای آیکون‌هایی که معادل
   KeenIcon ندارند با تحمل استثنای مستند؛ در هر صفحه یک روش غالب.
9. **داده و فرم:** React Query برای server state (queryKey یکتا، error toast مشترک در
   `QueryCache` که هست، mutation + invalidation)، `react-hook-form + zodResolver` برای فرم‌ها،
   `DataGrid` برای فهرست‌ها، `Sonner` برای پیام موفق/خطا، `AlertDialog` برای حذف/تأیید.
10. **حفظ API و مسیرها:** این طرح فقط فرانت است؛ قرارداد APIها، نام و مسیر URLها (مگر
    ادغام کنترل‌شدهٔ مسیرهای تکراری با redirect) و داده‌ها تغییر نمی‌کند.

### نقشهٔ صفحه → مرجع Metronic (پیشنهادی)

| بخش رشدانه | مرجع Metronic |
|---|---|
| پوستهٔ اصلی و منو | `metronic-tailwind-react-starter-kit/` (layoutهای Sidebar/Header) و `@atlas/ui` `Sidebar/HeaderBreadcrumb/HeaderUserMenu/Footer` |
| داشبورد و KPI (`dashboard/roshdaneh`, hosting overview) | `metronic-tailwind-react-demos/app/(protected)/store-admin/` |
| فهرست‌ها (باشگاه‌ها، کاربران، میهمانان، خادمان، برنامه‌ها، پرداخت‌ها، ثبت‌نام‌ها) | `.../user-management/users/` و `network/user-table/` (DataGrid + Toolbar) |
| جزئیات + تب‌ها (باشگاه، گروه، پروفایل، اعتکاف، برنامه) | `.../user-management/users/[id]/` و `account/members/team-info/` |
| پروفایل عمومی/کاربر | `.../public-profile/profiles/default/` |
| ویرایش پروفایل/تنظیمات | `account/home/user-profile/` و `account/home/settings-*` |
| فرم ایجاد/ویرایش | `store-inventory/components/product-form-sheet.tsx` (Sheet) و `Dialog` برای فرم‌های کوتاه |
| ثبت‌نام/ورود | صفحه‌های auth Metronic در `metronic-tailwind-react-starter-kit` و الگوهای `@atlas/ui` |
| گزارش‌ها و نمودارها | `store-admin/` و کامپوننت‌های Chart در `@atlas/ui` |
| صفحه‌های خطا | `error/error-404.html` و `error/error-500.html` با `app/not-found.tsx`/`error.tsx` |

### الگوهای مرجع عملی: اپ‌های `shaback` و `etebar`

این دو اپ، الگوی عملی خوبی برای ساختار فرانت رشدانه‌اند. مرجع‌گیری از آن‌ها برای
**ساختار صفحه، جداسازی فیچر، ترکیب کامپوننت و جریان داده** است، نه کپی کد یا تکرار
تخلف‌های قدیمی‌شان. قوانین `AGENT_TEMPLATE.md` و `@atlas/ui` همچنان معیار نهایی‌اند.

| اپ | الگوهای خوب | استفاده در رشدانه |
|---|---|---|
| `apps/shaback` (شبک) | پوستهٔ `app/(protected)/layout.tsx` + `MainLayout`؛ صفحه‌های `workspace/teams` و `channels/all` با `Container` + `Toolbar` + `ToolbarHeading/Actions` و جداکردن `content`/`components`؛ دیالوگ‌ها، لیست، سایدبار و hook فیچر جدا (مثل `use-teams`)؛ صفحه‌های حساب/تنظیمات/کانال با ساختار بخش‌بندی‌شده | پوستهٔ اصلی و منو؛ صفحه‌های باشگاه/پیام/کانال؛ تنظیمات و پروفایل؛ الگوی صفحهٔ فهرست + جزئیات |
| `apps/etebar` (اعتبار) | `app/dashboard/<feature>/page.tsx` + `_components/<feature>-table.tsx` و `_components/<feature>-form.tsx`؛ hookهای `hooks/use-*`؛ layout مستقل هر ماژول؛ جدول‌های DataGrid با React Query، toast و فرم‌های react-hook-form + zod (مثل `sms/new`، `shares`، `revenues` و `purchase-requests`)؛ تفکیک `components/layouts` به header/sidebar/bottom-nav | صفحه‌های داده‌محور و مدیریتی: اعتکاف، پرداخت، ثبت‌نام، میزبان، گزارش‌ها و تنظیمات مدیر |

**آنچه از این دو اپ گرفته می‌شود:** ترکیب صفحه (Container/Toolbar)، مرز صفحه و کامپوننت
فیچر، جداسازی جدول/فرم/دیالوگ/hook، الگوی DataGrid و React Query، و سازمان‌دهی پوسته و
منو.

**آنچه کپی نمی‌شود:** کپی‌های محلی `components/ui`، `dir="rtl"` داخل صفحه‌ها،
`toLocaleDateString('fa-IR')`، رنگ هاردکد و وابستگی‌های مخصوص همان اپ. هر دو اپ هنوز چنین
مواردی دارند (مثلاً `fa-IR` در شابک ۵۳ و در اعتبار ۸۴ مورد؛ `dir="rtl"` در شابک ۲۸ و در
اعتبار ۱۰ مورد). در رشدانه الگوی ساختاری آن‌ها با `@atlas/ui`، توکن رنگ و
`@atlas/persian-date` بازنویسی می‌شود.

**نحوهٔ استفاده در فازها:** فاز ۱ پوسته را بر اساس `MainLayout` شابک و layoutهای اعتبار
می‌سازد؛ فازهای ۲ و ۳ جدول‌ها را از الگوی `*-table.tsx` اعتبار و صفحه‌های فهرست/جزئیات را
از الگوی `page + content + components` شابک می‌گیرند؛ فاز ۴ همان الگو را برای میزبان و
مدیریت به کار می‌برد. در بازبینی PR، import از `apps/shaback/components/ui` یا
`apps/etebar/components/ui` ممنوع است؛ فقط معادل `@atlas/ui`.

### نمونهٔ ساختار هدف برای یک صفحهٔ فهرست

```
app/dashboard/payment/
├── page.tsx                 ← server: metadata + guard + <PaymentListPage />
├── loading.tsx
├── error.tsx
├── _components/
│   ├── payment-list.tsx     ← Container + Toolbar + DataGrid + EmptyState
│   ├── payment-status.tsx   ← Badge با توکن‌های رنگ
│   └── payment-result-dialog.tsx
├── _hooks/
│   └── use-payments.ts      ← useQuery/useMutation
└── schemas/ یا lib/validations ← zod در صورت فرم
```

## ۴. ساماندهی کپی‌ها و تکرارها

1. **`components/common` و `bonyad/components/common`:** ابتدا فهرست هر ۳۰ فایل و تفاوت دو
   نسخه تهیه می‌شود. سپس:
   - عمومی‌های بدون منطق کسب‌وکار (مثل `stat-box` → `KpiCard`، `copy-text-block` →
     `useCopyToClipboard`/کامپوننت عمومی، `person-status-badge` در صورت عمومی بودن،
     `user-avatar` که مشابه `@atlas/ui` است) به `packages/core/ui` منتقل/استفاده می‌شوند.
   - کامپوننت‌های خاص میزبان/بخش (مثل `guest-edit-sheet`، `plate-input`،
     `vehicle-plate`، `camera-scan-dialog`، `photo-capture-dialog`،
     `member-form`) در یک پوشهٔ فیچر واحد (مثلاً `bonyad/components/hosting/...` یا
     `components/hosting/...`) جمع می‌شوند و importهای تکراری حذف می‌شوند.
   - در صورت نیاز به رشتهٔ UI در core، طبق قانون ۱۳ انگلیسی + کلید `atlasUi` در
     `apps/roshdaneh/i18n/messages/fa.json` و `bonyad/i18n` بررسی می‌شود.
2. **`components/ui/user-avatar.tsx` و نسخهٔ `bonyad`:** با `UserAvatar` در `@atlas/ui`
   جایگزین یا در صورت اختلاف واقعی، props به‌صورت generic در core پوشش داده می‌شود.
3. **`providers/`، `config/` و `styles/`:** نسخهٔ `bonyad` با نسخهٔ اصلی یکی می‌شود؛
   تفاوت‌های واقعی (مثل branding یا config فعالیت) به prop/فایل مشترک منتقل می‌شود؛
   `bonyad/styles/metronic` کپی تکراری حذف و از `styles/metronic` واحد استفاده می‌شود.
4. **دو درخت مسیر `hosting` و `roshdaneh/mizban`:** نقشه‌برداری لینک‌ها و استفاده‌ها انجام
   و یک درخت به‌عنوان مرجع انتخاب می‌شود؛ مسیر دیگر تا انتقال کامل با redirect/لینک
   سازگار می‌ماند. کامپوننت‌های مشترک این دو درخت یکی می‌شوند تا تغییرات دو بار اعمال
   نشوند.
5. **پوسته‌ها:** `app-shell` بازنویسی/هم‌راستا با `hosting-shell` و کامپوننت‌های layout
   `@atlas/ui`؛ `BottomNav` و منوهای موبایل با همان الگو و RTL منطقی.

## ۵. فازهای اجرا و معیار پذیرش

### فاز ۰ — ممیزی و خط پایه

- تهیهٔ فهرست کامل ۱۲۹ صفحه با وضعیت (نوع صفحه، کلاینتی/سرور، تخلف‌ها، اولویت) و ثبت در
  همین سند یا `FOLLOW_UPS.md`.
- تعیین baseline `typecheck`/`lint`/build و اسکرین‌شات/چک‌لیست بصری صفحه‌های اصلی.
- توافق روی مرجع Metronic هر گروه صفحه و قواعد استثنا (Lucide، کامپوننت خاص فیچر).

**پذیرش:** ماتریس صفحه‌ها و اولویت‌ها آماده؛ baseline سبز/مشخص؛ تصمیم‌های باز بسته شده.

### فاز ۱ — پایه‌ها: پوسته، RTL، تم و تاریخ

- یکسان‌سازی پوستهٔ اصلی و میزبان با `@atlas/ui` و الگوی `MainLayout` شابک/layoutهای
  اعتبار؛ حذف `dir="rtl"`های تکراری و اصلاح کلاس‌های فیزیکی به logical؛ رفع رنگ‌های
  هاردکد پوسته و `style={{}}`.
- یکسان‌سازی helperهای تاریخ/مبلغ و حذف کامل `fa-IR` locale از صفحه‌های زنده.
- انتقال `providers/config/styles` تکراری به نسخهٔ واحد؛ تنظیم `Toaster` و QueryCache مشترک.
- پاک‌سازی error/loading/not-found طبق الگو.

**پذیرش:** در `app-shell`، `hosting-shell` و layoutها هیچ `dir="rtl"` تکراری/کلاس فیزیکی
نماند؛ `tsc`/`lint` سبز؛ آزمون بصری RTL/موبایل پوسته‌ها؛ هیچ regression در مسیرهای
ورود/داشبورد/میزبان.

### فاز ۲ — حذف کپی‌های کامپوننت و ساخت پایه‌های مشترک

- انتقال/ساخت کامپوننت‌های عمومی در `@atlas/ui` (با رشتهٔ انگلیسی + ترجمهٔ `atlasUi` در
  صورت نیاز) و جایگزینی ۴۰ فایل import محلی.
- حذف پوشه‌های `components/common`، `bonyad/components/common` و `ui/user-avatar` پس از
  انتقال؛ جمع‌کردن کامپوننت‌های خاص فیچر در پوشهٔ درست.
- استانداردسازی آیکون (KeenIcon پیش‌فرض؛ فهرست محدود استثناهای Lucide) و Badge/Button
  variants مجاز.
- تست `typecheck`/build و بررسی importها با grep gate.

**پذیرش:** هیچ import از `@/components/common`/`@/components/ui` در اپ نماند (به‌جز
کامپوننت‌های خاص فیچر در پوشهٔ فیچر)؛ build/typecheck سبز؛ اسکرین‌شات صفحه‌های نماینده
بدون تغییر ناخواسته.

### فاز ۳ — بازآرایی صفحه‌های اصلی کاربر (اولویت بالا)

- به‌ترتیب: احراز هویت/ثبت‌نام → داشبورد/فید/کاوش → پروفایل → باشگاه‌ها → پیام‌ها/اعلان‌ها →
  اعتکاف/پرداخت → کتاب/کتابخانه/اهداف/ارزیابی → جست‌وجو.
- هر صفحه با ساختار `page.tsx` سرور + `_components` + `_hooks` + `schemas` + `constants`؛
  استفاده از Container/Toolbar/DataGrid/Card/Tabs/EmptyState/Skeleton/ErrorState،
  React Query و RHF+Zod، toast/AlertDialog. جدول‌ها از الگوی `*-table.tsx` اعتبار و
  صفحه‌های فهرست/جزئیات از الگوی `page + content + components` شابک الگو می‌گیرند.
- تبدیل جدول‌های دستی به `DataGrid`، فرم‌های دستی به `Form` و مودال‌های دستی به
  `Dialog`/`Sheet`؛ افزودن `loading.tsx`/`error.tsx` و حالت خالی.

**پذیرش:** برای هر گروه صفحه، چک‌لیست قوانین بدون تخلف؛ آزمون دستی جریان اصلی + موبایل؛
عدم تغییر قرارداد API؛ `tsc`/`lint`/build سبز.

### فاز ۴ — بازآرایی صفحه‌های میزبان/مدیریت و ادغام تکرارها

- یکسان‌سازی `hosting` و `roshdaneh/mizban` (مسیر مرجع + redirectهای سازگار)؛
  بازآرایی گزارش‌ها/داشبورد KPI/تنظیمات/کاربران/دوره‌ها با الگوهای Metronic؛ افزودن
  کامنت `// Source: vendor/metronic/...` برای فایل‌های کپی‌شده.
- تکمیل پوشش جدول‌ها با DataGrid و حذف `<button>`/`<table>` خام باقی‌مانده.
- رفع `style={{}}` و رنگ‌های هاردکد باقی‌مانده در کل اپ.

**پذیرش:** grep gateها روی کل `apps/roshdaneh` صفر شوند: `dir="rtl"` فقط در
`app/layout.tsx`؛ بدون `toLocaleDateString('fa-IR')`؛ بدون `style={{}}` در صفحه‌ها؛
رنگ palette هاردکد صفر؛ `fa-IR` و کلاس‌های فیزیکی صفر؛ typecheck/lint/build سبز.

### فاز ۵ — قفل ماندگاری و مستندسازی

- افزودن قواعد lint/CI سبک برای جلوگیری از بازگشت (مثلاً `no-restricted-syntax` روی
  `style`, `dir="rtl"`, `toLocaleDateString('fa-IR')`, physical margin/padding؛ اسکریپت
  grep در CI).
- به‌روزرسانی `docs/roshdaneh/IMPLEMENTATION_MAP.md`، `docs/roshdaneh/README.md` و
  `FOLLOW_UPS.md`؛ ثبت استثناهای مجاز (Lucide/کامپوننت خاص فیچر).
- آزمون نهایی صفحه‌های اصلی در دسکتاپ/موبایل، حالت dark/light و RTL؛ smoke تست
  استقرار روی `bonyad-roshd.ir`.

**پذیرش:** CI gate فعال؛ مستندات به‌روز؛ خروجی نهایی صفر تخلف؛ استقرار smoke سبز.

## ۶. ریسک‌ها و کاهش‌ها

| ریسک | کاهش |
|---|---|
| شکستن ۱۲۹ صفحه با بازنویسی یک‌باره | اجرای فازی و گروهی، حفظ APIها و مسیرها، commit/PR کوچک برای هر گروه، تست صفحه‌ای |
| حذف کپی‌ها و از دست رفتن رفتار ویژه | مقایسهٔ دو نسخهٔ تکراری قبل از ادغام؛ انتقال رفتار به props/کامپوننت مشترک؛ تست دستی صفحه‌های مصرف‌کننده |
| بروز اختلاف RTL پس از حذف `dir`های محلی | اتکا به `<html dir="rtl">` + کلاس‌های logical؛ آزمون بصری در هر فاز؛ بررسی خودکار grep |
| کمبودن معادل در `@atlas/ui` و برگشت به فورک محلی | هر نیاز عمومی در core اضافه می‌شود (با رشتهٔ انگلیسی و ترجمهٔ `atlasUi`)؛ فورک محلی ممنوع |
| تغییر قرارداد API یا رفتار فرم‌ها | جدا نگه‌داشتن لایهٔ API؛ تست دستی جریان‌ها و مقایسهٔ payload؛ تغییر بک‌اند در این طرح نیست |
| ادغام مسیرهای تکراری hosting/mizban | ابتدا نقشه‌برداری لینک‌ها و redirect؛ حذف فقط پس از اطمینان از نبود لینک/ارجاع بیرونی |
| کاهش سرعت به‌خاطر Client Componentهای بیشتر | Server-first کردن صفحه‌ها، جداسازی `_components` کلاینتی، DataGrid با pagination سمت سرور |
| بازگشت تخلف‌ها در توسعهٔ بعدی | lint/CI gate و چک‌لیست PR در فاز ۵ |

## ۷. تصمیم‌ها و پیش‌فرض‌ها

### تصمیم‌های ثبت‌شده (سعید، ۱۴۰۵/۰۹/۲۴)

1. فرانت کامل رشدانه باید قوانین `docs/core/AGENT_TEMPLATE.md` و ساختار مدرن Metronic را
   رعایت کند؛ این کار در گام بعدی پیاده‌سازی می‌شود.

### پیش‌فرض‌های پیشنهادی (در صورت نبود پاسخ دیگر مبنا هستند)

1. **دامنه:** کل `apps/roshdaneh` شامل صفحه‌های کاربر، احراز هویت، اعتکاف/پرداخت، باشگاه‌ها
   و میزبان/مدیریت؛ دارایی‌های ثابت و APIها خارج از دامنهٔ بصری‌اند.
2. **UI پایه:** همه‌چیز از `@atlas/ui`؛ هیچ `components/ui` یا `components/common` عمومی
   در اپ نمی‌ماند. موارد عمومی جدید در `packages/core/ui` با رشتهٔ انگلیسی و ترجمهٔ
   `atlasUi` ساخته می‌شوند.
3. **پوسته:** پوستهٔ واحد Metronic با `Sidebar`/`HeaderBreadcrumb`/`HeaderUserMenu`/`Footer`
   و `BottomNav` موبایل؛ `dir="rtl"` فقط در `app/layout.tsx`.
4. **آیکون:** `KeenIcon` پیش‌فرض؛ Lucide فقط برای آیکون بدون معادل با توضیح در کامنت.
5. **داده/فرم:** React Query برای داده‌های سروری، RHF+Zod برای فرم‌ها، DataGrid برای
   فهرست‌ها، Sonner/AlertDialog برای بازخورد؛ الگوهای خاص فعلی حفظ می‌شوند تا مهاجرتشان
   انجام شود.
6. **مسیرهای مکرر:** `dashboard/hosting` مرجع اصلی میزبان می‌ماند و `dashboard/roshdaneh/mizban`
   در فاز ۴ با redirect/انتقال کنترل‌شده یکی می‌شود؛ هیچ لینک بیرونی نمی‌شکند.
7. **معیار پایان:** صفر تخلف قابل‌تشخیص با grep/lint در قوانین ۰، ۵، ۶، ۷، ۸، ۹، ۱۲ و
   green بودن `typecheck`/`lint`/build به‌ازای هر گروه صفحه.
