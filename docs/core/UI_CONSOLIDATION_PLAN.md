# پلن حذف تکرار UI مترونیک (Metronic)

## مشکل

`packages/core/ui` (`@atlas/ui`) از قبل به‌عنوان workspace dependency در همه‌ی ۵ اپ ثبت شده و شامل مجموعه کامل کامپوننت‌های پایه‌ی Metronic است (`components/ui/*`, `components/common/*`). با این‌حال هر اپ به‌جای import از `@atlas/ui`، یک کپی کامل و مستقل از همین فایل‌ها را زیر `apps/<app>/components/ui` و `apps/<app>/components/common` نگه می‌دارد — این کپی‌ها **re-export نیستند، فایل‌های کامل جداگانه‌اند** (تأیید شده با بررسی `apps/ai-print/components/ui/button.tsx`).

## حجم تکرار (audit انجام‌شده)

| اپ | فایل UI تکراری | فایل common تکراری |
|---|---|---|
| ai-print | 25 | 1 |
| payroll | 21 | 2 |
| mizban | 23 | 4 |
| aatilis-panel | 45 | 4 |
| etebar | 49 | 7 |

جمعاً **~۱۲۰+ فایل** که در `packages/core/ui` معادل دارند (لیست کامل فایل‌های مرکزی: `packages/core/ui/components/ui/*.tsx` و `components/common/*.tsx`).

## چرا الان اجرا نشد

حذف مستقیم این فایل‌ها ریسک بالایی دارد: نسخه‌های لوکال ممکن است در طول زمان کمی drift کرده باشند (customization خاص یک اپ)، و هر تغییری باید بلافاصله با `tsc --noEmit` + build همان اپ verify شود. انجام همه‌ی ۵ اپ در یک نشست بدون verify مرحله‌به‌مرحله ریسک شکستن build را دارد — پس این کار باید **فازبندی و per-app commit** شود.

## پلن اجرا (فازبندی از کم‌ریسک به پرریسک)

ترتیب بر اساس حجم فایل: `ai-print (25) → payroll (21) → mizban (23) → aatilis-panel (45) → etebar (49)`

برای هر اپ:

1. `diff` هر فایل لوکال با معادل مرکزی‌اش در `packages/core/ui` — اگر یکسان یا فقط تفاوت جزئی بی‌اهمیت (whitespace/import path) دارد → کاندید حذف مستقیم.
2. اگر تفاوت واقعی دارد (customization خاص اپ) → یا آن تفاوت باید به‌صورت variant/prop عمومی به نسخه‌ی مرکزی اضافه شود، یا فایل به‌عنوان "app-specific override" باقی بماند (نه حذف اجباری).
3. برای فایل‌های کاندید حذف: تمام importهای `@/components/ui/<name>` یا `@/components/common/<name>` در آن اپ را با `@atlas/ui` جایگزین کن (اگر `index.ts` مرکزی همه را export می‌کند).
4. فایل لوکال را حذف کن.
5. `npx tsc --noEmit` (یا اسکریپت typecheck اپ) — باید بدون خطای جدید pass شود.
6. build اپ را اجرا و بررسی بصری صفحات کلیدی (اگر UI-facing است).
7. commit جداگانه به‌ازای هر اپ — تا در صورت مشکل، rollback هدفمند باشد.

## قانون جلوگیری از تکرار جدید

از این پس، `docs/core/AGENT_TEMPLATE.md` قانون ۰ را اضافه کرده: **قبل از کپی از `vendor/metronic/`، اول `packages/core/ui` چک شود.** کامپوننت جدید و عمومی باید مستقیماً در `packages/core/ui` اضافه شود، نه در اپ.

## وضعیت

✅ فاز ۱ (`ai-print`) **کامل** انجام شد — همه‌ی ۳۳ فایل تکراری (۲۸+۵ در `components/ui` + `common/container.tsx`) حذف شدند و importها به `@atlas/ui` ریدایرکت شدند.

از ۳ فایل «بدون معادل مرکزی» باقی‌مانده، ۲ تاشون در واقع تکراری بین چند اپ بودند و به `packages/core/ui` منتقل شدند:
- `chart.tsx` (بین ai-print و aatilis-panel، عیناً یکسان و منطبق با Metronic upstream) → منتقل شد به core، `recharts` به `package.json` مرکزی اضافه شد.
- `jalali-date-picker.tsx` (بین ai-print [بلااستفاده]، etebar [۹ مصرف]، mizban [۱ مصرف]، عیناً یکسان — فقط یک re-export پنج‌خطی از `@atlas/persian-date`) → منتقل شد به core، `@atlas/persian-date` به `package.json` مرکزی اضافه شد؛ هر ۹+۱ مصرف در etebar/mizban هم به `@atlas/ui` ریدایرکت شدند.

فقط `file-upload.tsx` باقی مونده که واقعاً بدون معادل مرکزیه، ولی **در ۳ اپ (ai-print, etebar, aatilis-panel) هم تکراره** — هنوز diff/centralize نشده، کاندید بعدی برای بررسیه.

**درس مهم برای فازهای بعدی:** ۵ فایل (`alert-dialog`, `dialog`, `sheet`, `data-grid-table`, `data-grid-column-header`) در ابتدا به‌خاطر تفاوت ظاهری با کلاس‌های RTL (`dir="rtl"`, `text-start`) نگه داشته شده بودند، ولی این تصمیم **اشتباه** بود:
- جهت RTL در متامترونیک از طریق i18n و `<html dir="rtl">` سراسری (در `app/layout.tsx`) اعمال می‌شود، نه به‌صورت هاردکد در هر کامپوننت. `dir="rtl"` هاردکدشده در نسخه‌ی لوکال ai-print زائد/اشتباه بود.
- معیار نهایی برای این تفاوت‌ها **خود Metronic upstream** است (`vendor/metronic/metronic-tailwind-react-{starter-kit,concepts,demos}`). چک مستقیم upstream نشان داد نسخه‌ی `packages/core/ui` دقیقاً با Metronic مطابق است (`text-left rtl:text-right`، `space-x-2.5`، لیبل انگلیسی `Unpin ... column`) و نسخه‌ی لوکال ai-print از upstream منحرف شده بود، نه برعکس.
- ترجمه‌ی رشته‌های سخت‌کدشده (مثل aria-label فارسی) باید در آینده از طریق i18n فایل‌های `en.json`/`fa.json` انجام شود، نه هاردکد در خود کامپوننت مشترک — چون Metronic مدام آپدیت می‌شود و اگر فارسی را در کامپوننت مرکزی هاردکد کنیم، merge با نسخه‌های بعدی Metronic سخت می‌شود. فعلاً متن انگلیسی upstream در core باقی می‌ماند.
- تفاوت‌های غیر-RTL دیگر (مثل کلاس اضافه‌ی `border-border` روی سلول‌ها) هم با چک upstream حل شد: upstream این کلاس اضافه را ندارد، پس نسخه‌ی core درست بود.

**روش برای فازهای بعدی (payroll, mizban, aatilis-panel, etebar):** برای هر فایلی که با core تفاوت واقعی دارد، **اول upstream Metronic را چک کن**، نه اینکه فرض کنی نسخه‌ی اپ درست‌تره. اگر واقعاً چیزی در upstream نیست و توجیه منطقی دارد (نه فقط سلیقه)، سوال بپرس؛ در غیر این صورت نسخه‌ی core/Metronic را معیار بگیر و نسخه‌ی اپ را حذف کن. **در هیچ اپی fork لوکال نگه نمی‌داریم** مگر کامپوننت واقعاً معادل مرکزی نداشته باشد.

**قانون جدید کشف‌شده در همین فاز:** وقتی فایلی بین چند اپ (نه فقط core) تکرار داره، به‌جای اینکه هر اپ رو جدا در فاز خودش بررسی کنیم، همون لحظه که تکرار cross-app پیدا شد، فایل رو مستقیم به `packages/core/ui` منتقل کن و همه‌ی اپ‌های مصرف‌کننده رو با هم ریدایرکت کن (چون این فایل‌ها معمولاً کوچیک و کم‌ریسک‌اند). این باعث شد فاز ۱ چند فایل از فازهای بعدی (payroll/mizban/aatilis-panel/etebar) رو هم زودتر پاک کنه.

نکته‌ی محیطی: در worktree ابتدا `node_modules` نداشت؛ symlink از main checkout زده شد ولی چون بعداً نیاز به تغییر `package.json` (اضافه‌کردن dependency جدید به core/ui) پیش اومد، symlinkها برداشته شدن و `pnpm install` مستقیم داخل خود worktree اجرا شد (node_modules واقعی و مستقل، بدون دست‌زدن به main checkout). با node_modules واقعی، `next build`/`next dev` با Turbopack هم درست کار کرد (مشکل قبلی فقط به‌خاطر سیملینک cross-checkout بود). برای build کامل هر اپ نیاز بود Prisma client مربوطه ساخته بشه (`npx prisma generate --schema prisma/<app>/schema.prisma` در `packages/core/database`، برای هر ۵ اپ) و `@aipp/core` build بشه (`tsc -p .` در `packages/ai-print/core`) — این‌ها artifact‌های build‌ای هستن که با `pnpm install` ساخته نمی‌شن، فقط یک‌بار لازمه.

## ✅ همه‌ی ۵ فاز کامل شد (۲۰۲۶-۰۷-۱۰)

فاز ۲ (`payroll`): ۲۱ فایل `components/ui` + `container.tsx`/`toolbar.tsx` حذف شدند. `toolbar.tsx`'s `ToolbarBreadcrumbs` (بردکرامب خودکار از روی منوی سایدبار، در ۳ صفحه استفاده می‌شه) هیچ معادلی نه در Metronic نه در core نداشت — به‌صورت generic (با prop `items: ToolbarBreadcrumbItem[]`، بدون وابستگی به هوک/تایپ مخصوص payroll) به core اضافه شد.

فاز ۳ (`mizban`): ۳۱ فایل `components/ui` + ۴ فایل `common` حذف شدند. `list-toolbar.tsx` (که اصلا معادل Metronic نداره، کاملا مختص Atlas) نسخه‌ی بهتری در mizban/etebar داشت (input غیرکنترل‌شده + ref sync برای جلوگیری از پرش کرسر، پلاس prop اختیاری `searchClassName`) — این بهبود به core منتقل شد.

**کشف مهم:** هنگام دیف aatilis-panel (که نسخه‌ی لوکالش هنوز واقعاً با Metronic مطابق بود)، مشخص شد `packages/core/ui` از قبل (قبل از این نشست) چند رشته را به فارسی هاردکد کرده بود که در Metronic انگلیسی هستن: `data-grid-column-header.tsx` (Asc/Desc/Pin to left/Move to Left/Columns)، `data-grid-pagination.tsx` (Go to previous/next page، Rows per page، قالب info)، `data-grid-table.tsx` (No data available)، `content-loader.tsx`/`screen-loader.tsx` (Loading...). همه به انگلیسی Metronic برگردانده شدن (کامیت `01e9ed9b`) — چون این فایل‌ها زودتر (قبل از فاز ai-print) بدون چک upstream ساخته شده بودن و کسی genau متوجه نشده بود چون diff فقط بین دو نسخه‌ی "هر دو فارسی" مقایسه می‌شد، نه در برابر Metronic واقعی.

`screen-loader.tsx` هم یک باگ واقعی داشت: مسیر لوگوی هاردکدشده (`tavonigas.png`، مخصوص etebar) در فایل مشترک core بود — به یک prop اختیاری `src` (پیش‌فرض generic Metronic) تبدیل شد.

فاز ۴ (`aatilis-panel`): ۵۱ فایل `components/ui` + ۳ فایل `common` حذف شدند (۶۲۶+ import ریدایرکت شد). `container.tsx` به‌عمد لوکال باقی موند — این تنها اپیه که زیرساخت `SettingsProvider` واقعی و فعال داره (mount شده در root layout) که کانتینر Metronic ازش برای عرض قابل‌تنظیم استفاده می‌کنه؛ ۴ اپ دیگه این provider رو ندارن، پس فعلاً override محلیه (باید یک روز به بقیه اپ‌ها هم اضافه بشه).

**پاکسازی جانبی:** با بررسی این‌که آیا فایل‌های اضافه در aatilis-panel صرفاً کپی بی‌استفاده از دموی Metronic هستن، تأیید شد و حذف شدند (کامیت `0243ea88`): کل مسیر `app/(protected)/store-admin/*` (۲۱ فایل — گروه منوی «Store - Admin» با `disabled: true` غیرقابل‌کلیک بود)، ۱۹ کامپوننت «عجیب» بلااستفاده (carousel, kanban, marquee, tree, word-rotate, و...)، و یک `config/menu.config.tsx` تکراری بلااستفاده. `datefield.tsx` و `scrollspy.tsx` نگه داشته شدن چون واقعاً در صفحات فعال استفاده می‌شن.

فاز ۵ (`etebar`، آخرین و بزرگ‌ترین اپ): ۵۴ فایل `components/ui` + هر ۷ فایل `common` + `hooks/use-copy-to-clipboard.ts` حذف شدند. چون تقریباً همه‌ی فایل‌های core از etebar کپی شده بودن («Source: apps/etebar/...»)، اکثر diffها یا بی‌اهمیت بودن یا همون مشکلات از‌قبل‌حل‌شده‌ی فارسی/RTL. یک بهبود واقعی دیگه پیدا و منتقل شد: `user-hero.tsx`'s `badges` prop (نمایش لیبل:مقدار زیر اسم، در `personnel/[id]/layout.tsx` استفاده می‌شه) که در core نبود.

**نتیجه نهایی:** هر ۵ اپ دیگه هیچ fork لوکالی از کامپوننت‌های `@atlas/ui` ندارن (فقط فایل‌های واقعاً app-specific بدون معادل مرکزی باقی موندن، مثل `rating.tsx`/`user-avatar.tsx` در etebar، `datefield.tsx`/`scrollspy.tsx` در aatilis-panel، `container.tsx` در aatilis-panel به‌خاطر settings-provider). تک‌تک اپ‌ها با `tsc --noEmit`، `eslint .` (۰ خطا)، و `next build` (Turbopack، بدون مشکل سیملینک) تأیید شدن.

## کارهای باقی‌مانده (برای نشست بعدی)

- `file-upload.tsx` هنوز به‌طور کامل بررسی نشده بود ولی در فاز جداگانه‌ای centralize شد (کامیت `51a51be9`) — این بخش از پلن به‌روزرسانی نشد چون قبل از فازهای payroll/mizban/aatilis-panel/etebar انجام شد.
- `app/components/layouts` در برابر `layouts/` و `app/components/partials` در برابر `partials/` در aatilis-panel: یک Explore agent در حین بررسی store-admin متوجه شد این دو مسیر تقریباً فایل‌به‌فایل تکرارن، ولی کدوم مسیر واقعاً استفاده می‌شه نامشخصه (نیاز به بررسی مجزا، جدا از این پلن UI).
- `container.tsx`ی aatilis-panel با `useSettings()`: اگه قراره روزی معیار همه‌ی اپ‌ها بشه، باید `SettingsProvider` به ۴ اپ دیگه هم اضافه بشه — فعلاً override محلیه.
