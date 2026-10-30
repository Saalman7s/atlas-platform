## کارت ۰۰ — ممیزی: کجا «رسمی/قراردادی/ارکان ثالث» یا کد پرسنلی شرط تطبیق عضو است

`agent:` impl-verify · `paths:` `docs/etebar/tasks/registration-v2/00-AUDIT-RESULT.md` (فقط همین یک فایل)
`commit:` `docs(etebar):`
`spec:` `PACK.md` بند ۱ تصمیم‌های سعید
`must:`
- **هیچ مرورگری باز نکن. هیچ فایل سورسی را ویرایش نکن.** این کارت فقط می‌خواند و یک سند می‌نویسد.
- جدول پایین **پیش‌پر شده است** (معمار خودش گشته). کار تو: هر ردیف را با `sed -n` روی همان فایل
  **تأیید یا تصحیح** کن (شمارهٔ خط عوض شده؟ حکم غلط است؟) و ردیف‌هایی که جا افتاده‌اند را اضافه کن.
- جست‌وجوی خودت را حداقل با این سه بزن و نتیجه را در سند بیاور:
  `grep -rn "employmentType" apps/etebar/app/api apps/etebar/app/\(auth\)` ·
  `grep -rn "personnelCode" apps/etebar/app/api/auth apps/etebar/app/api/personnel/me apps/etebar/app/dashboard/my-shares` ·
  `grep -rn "mode: 'CODE'\|'NATIONAL'" apps/etebar`
- حکم هر ردیف **دو حالته**: `حذف` (شرط تطبیق/جستجوی عضو است) یا `بماند — داده‌ی مدیر`
  (ابزار مدیر برای ثبت نوع استخدام / نمایش / ورود دسته‌ای).
- بند آخر سند: حکم **سه‌حالته** روی فرضیهٔ گزارش production «انتخاب رسمی + کد پرسنلی ⇒ جستجو با
  `personnelCode` ⇒ ردیف پیدا نشد»: `REAL` (با فایل:خط و مکانیزم) · `NOT-REPRODUCIBLE-IN-CODE`
  (+ محتمل‌ترین توضیح گزارش) · `UNDECIDABLE` (+ دقیقاً چه چیزی کم است). دوحالته نده.
- حداکثر ~۲۵ فراخوانی ابزار، بعد سند را بنویس **حتی اگر ناقص است**؛ هر چه نرسیدی `unknown` با یک عبارت دلیل.

### جدول پیش‌پر (تأیید/تصحیح کن)

| # | فایل:خط | چه چیزی | حکم پیشنهادی |
|---|---|---|---|
| ۱ | `apps/etebar/lib/validations/personnel-auth.ts:30-50` | `personnelVerifySchema` = `discriminatedUnion('mode')`؛ `CODE` کد پرسنلی و نام را اجباری می‌کند | حذف |
| ۲ | `apps/etebar/app/api/auth/personnel/verify/route.ts:38-41` | `identifierWhere` = در `CODE` جستجو با `personnelCode`، در `NATIONAL` با `nationalCode` | **حذف — علت محتمل گزارش production** |
| ۳ | `apps/etebar/app/api/auth/personnel/verify/route.ts:47` | `personnelNameMatches(...)` شرط پیدا شدن رکورد | حذف |
| ۴ | `apps/etebar/lib/utils/personnel-name-match.ts:3` | تنها مصرف‌کننده‌اش همان خط ۴۷ بالاست | حذف (فایل بلااستفاده می‌شود) |
| ۵ | `apps/etebar/app/(auth)/register/personnel/step-1/page.tsx:30-33` | `MODE_OPTIONS` = «پرسنل رسمی یا قراردادی» / «پرسنل ارکان ثالث» | حذف |
| ۶ | `apps/etebar/app/(auth)/register/personnel/step-1/page.tsx:206-234` | فیلد کد پرسنلی + نام + نام‌خانوادگی در فرم | حذف |
| ۷ | `apps/etebar/app/(auth)/register/personnel/retired/step-1/page.tsx:38-44` | نام/نام‌خانوادگی/کد پرسنلی ورودی کاربر | حذف (کل مسیر، کارت ۰۴/۰۸) |
| ۸ | `apps/etebar/lib/validations/personnel-auth.ts:79-87` | `retiredPersonnelCreateSchema` نام و کد پرسنلی می‌گیرد | حذف |
| ۹ | `apps/etebar/app/api/auth/personnel/retired/create/route.ts:58-63,96-112` | تطبیق/یکتایی با `personnelCode` و نوشتن نام ورودی | حذف (منطق ساختش به کارت ۰۶ منتقل می‌شود) |
| ۱۰ | `apps/etebar/lib/validations/auth.ts:23-24,37-49` | `registerSchema` ی ثبت‌نام عمومی: `employmentType` اجباری + «کد پرسنلی برای رسمی و قراردادی الزامی است» | حذف — مسیرش مرده است (ردیف ۱۱) |
| ۱۱ | `apps/etebar/app/api/auth/register/route.ts:1-42` | این route **زنده** است و `User` بی `role`/`organizationId` می‌سازد، در حالی که `app/(auth)/register/page.tsx:9-11` صفحه را به `/login` ری‌دایرکت می‌کند | حذف — route مردهٔ قابل‌فراخوانی |
| ۱۲ | `apps/etebar/app/api/auth/identify/route.ts:20` | جستجو با `User.phone` — بی ربط به نوع استخدام | بماند |
| ۱۳ | `apps/etebar/app/api/auth/personnel-link/route.ts:22-25` | جستجو با `Personnel.mobile` | بماند |
| ۱۴ | `apps/etebar/app/api/personnel/me/identity/verify/route.ts` | «احراز دوباره در پروفایل» — با کد ملی/تاریخ تولد/موبایل **خود رکورد**، بی نوع استخدام | بماند |
| ۱۵ | `apps/etebar/app/dashboard/my-shares/complete-profile/_components/identity-verification-card.tsx` | کارت احراز هویت عضو — بی نوع استخدام و بی کد پرسنلی | بماند |
| ۱۶ | `apps/etebar/app/dashboard/personnel/[id]/components/edit-work-info.tsx:203-233` · `_components/personnel-form.tsx:133,215` | انتخاب `employmentType` در فرم **مدیر** | بماند — داده‌ی مدیر |
| ۱۷ | `apps/etebar/lib/personnel/roster-import/plan-list.ts:16-29` | نگاشت نوع لیست → `employmentType` در ورود لیست کارکنان | بماند — داده‌ی مدیر |
| ۱۸ | `apps/etebar/app/api/shares/{route,bulk-import,needs-correction,purchases}` | `personnelCode` فقط برای نمایش/ورود دسته‌ای مدیر | بماند |
| ۱۹ | `apps/etebar/lib/shares/cooperative-export.ts:75-77,107-118` | خروجی اتاق تعاون **از `registry*` استفاده می‌کند** (تصمیم ۴ از قبل رعایت شده) | بماند — تأیید کن، کارتی لازم نیست |
| ۲۰ | `apps/etebar/lib/identity/apply-verification.ts:60-67` | `registry*` **خام** نوشته می‌شود، `firstName/lastName` نرمال‌شده — طبق تصمیم ۴ | بماند — تأیید کن |

`test:` host
```bash
cd /home/tech01/projects/atlas-platform/.claude/worktrees/etb-m6
grep -c '^| ' docs/etebar/tasks/registration-v2/00-AUDIT-RESULT.md
grep -cE 'حذف|بماند' docs/etebar/tasks/registration-v2/00-AUDIT-RESULT.md
grep -cE 'REAL|NOT-REPRODUCIBLE-IN-CODE|UNDECIDABLE' docs/etebar/tasks/registration-v2/00-AUDIT-RESULT.md
```
`pass:` فایل `00-AUDIT-RESULT.md` وجود دارد؛ تعداد ردیف‌های جدول ≥ ۲۰ (سرستون + جداکننده جدا)؛ هر ردیف
دقیقاً یک حکم `حذف` یا `بماند` دارد و `فایل:خط` نام می‌برد؛ و **دقیقاً یکی** از سه رشتهٔ
`REAL` / `NOT-REPRODUCIBLE-IN-CODE` / `UNDECIDABLE` در بند آخر آمده است.
