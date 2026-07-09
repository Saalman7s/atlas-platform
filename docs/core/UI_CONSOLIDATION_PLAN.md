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

نکته‌ی محیطی: در worktree ابتدا `node_modules` نداشت؛ symlink از main checkout زده شد ولی چون بعداً نیاز به تغییر `package.json` (اضافه‌کردن dependency جدید به core/ui) پیش اومد، symlinkها برداشته شدن و `pnpm install` مستقیم داخل خود worktree اجرا شد (node_modules واقعی و مستقل، بدون دست‌زدن به main checkout). برای build کامل هم نیاز بود `@aipp/core` (`pnpm --filter ... build` یا `tsc -p .` در `packages/ai-print/core`) و Prisma client ai-print (`npx prisma generate --schema prisma/ai-print/schema.prisma` در `packages/core/database`) دستی ساخته بشن — این‌ها artifact‌های build‌ای هستن که با `pnpm install` ساخته نمی‌شن. `next dev`/`build` با Turbopack همچنان مشکل داشت (سرور dev بالا نیومد)؛ `next build --webpack` روش verify قابل‌اعتماد بود.

فاز بعدی: `payroll` (۲۱ فایل).
