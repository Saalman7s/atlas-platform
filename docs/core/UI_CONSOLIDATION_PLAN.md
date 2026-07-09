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

✅ فاز ۱ (`ai-print`) انجام شد — از ۲۹ فایل تکراری (۲۸ در `components/ui` + `common/container.tsx`)، ۲۹ تای اول حذف و importها به `@atlas/ui` ریدایرکت شدند (تأیید با `tsc --noEmit` صفر خطا + `next build --webpack` موفق روی هر ۱۳ روت).

۵ فایل به‌عمد حذف **نشدند** چون تفاوت واقعی (نه فقط مسیر import) دارند — عمدتاً پشتیبانی RTL/فارسی که در نسخه‌ی مرکزی وجود ندارد (نسخه‌ی مرکزی LTR است): `alert-dialog.tsx`، `dialog.tsx`، `sheet.tsx` (کلاس‌های `text-start`/`overflow-y-auto`/`max-h-[85vh]` در بدنه‌ی دیالوگ)، `data-grid-table.tsx` و `data-grid-column-header.tsx` (`dir="rtl"`، `text-start`، لیبل فارسی). این‌ها به‌عنوان **app-specific override** باقی می‌مانند طبق قانون ۲ پلن، مگر اینکه تصمیم گرفته شود پشتیبانی RTL به‌صورت variant/prop به نسخه‌ی مرکزی اضافه شود (که چون همه‌ی ۵ اپ RTL/فارسی هستند، شاید بهتر باشد پیش‌فرض مرکزی هم RTL شود — این تصمیم هنوز گرفته نشده).

۳ فایل دیگر (`chart.tsx`, `file-upload.tsx`, `jalali-date-picker.tsx`) اصلاً معادل مرکزی ندارند و دست‌نخورده ماندند.

نکته‌ی محیطی: در worktree، `node_modules` مشترک با main checkout نیست؛ برای تایپ‌چک/build باید از main checkout سیملینک زده شود (این کار انجام شد). `next dev`/`build` با Turbopack به‌خاطر سیملینک‌های cross-worktree fail می‌کند (خطای «points out of the filesystem root») — این محدودیت محیط است نه باگ کد؛ `next build --webpack` جایگزین قابل‌اعتمادی برای verify بود.

فاز بعدی: `payroll` (۲۱ فایل).
