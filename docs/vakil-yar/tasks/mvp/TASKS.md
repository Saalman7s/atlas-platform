# وکیل یار — تسک‌های اسپرینت ۱

> اسپرینت ۱ از ۴ · ۱۴۰۵/۰۵/۱۰ تا **۱۴۰۵/۰۶/۲۴**
> هیچ تسکی بدون معیار پذیرش بسته نمی‌شود.

## S1-A — Scaffold اپ

- [x] `apps/vakil-yar` با ساختار `apps/etebar` (`app/`، `components/`، `lib/`، `hooks/`، `providers/`، `prisma/`) — عملاً از روی `apps/mizban` (به‌روزتر، الگوی چندمستأجری ساده‌تر) کپی و برای برندینگ/فیلد `mobile` تطبیق داده شد
- [x] `package.json` با نام `@atlas/vakil-yar` + وابستگی‌های استاندارد مونوریپو
- [x] اسکریپت `dev:vakil-yar` در `package.json` ریشه
- [x] `.env.example`
- [x] docker compose dev هم‌راستا با بقیه‌ی اپ‌ها (سرویس `atlas-vakil-yar-dev`، پورت میزبان ۳۰۰۹)

**پذیرش:** `pnpm dev:vakil-yar` بالا می‌آید و `pnpm build` کل مونوریپو سبز می‌ماند. ✅ (دو-تایید‌شده: کانتینر `atlas-vakil-yar-dev` بالاست و `pnpm build` کل مونوریپو سبز است)

## S1-B — مدل داده

schema کانونی: `packages/core/database/prisma/vakil-yar/schema.prisma` + `prisma.config.vakil-yar.ts`

- [x] `Tenant`, `TenantSettings` — الگو از `prisma/mizban/schema.prisma`
- [x] `User`, `Membership { userId, tenantId, roleKey }`
- [x] `Subscription { userId, tier, startsAt, expiresAt, paidByTenantId? }`
- [x] `PermissionGrant { membershipId, capability }`
- [x] **`Client` (موکل)** — از همین اسپرینت، نه بعداً
- [x] `Case` با فیلدهای واقعی: شماره پرونده، شعبه، دادگاه، نوع دعوا، طرف مقابل، موضوع، وضعیت، تاریخ‌های کلیدی
- [x] `CourtSession`, `Transaction`, `Letterhead`, `ChecklistItem`, `LawReference`
- [x] `LawyerProfile`, `Specialty` (taxonomy ثابت), `ProfileReviewLog`
- [x] migration + seed: یک مؤسسه‌ی نمونه، هر سه نقش، هر دو طرح

**پذیرش:** seed اجرا می‌شود و هر شش ترکیب نقش×طرح قابل ورود است. ✅ (با ورود رمزعبوری موقت — جریان OTP واقعی در S1-C)

> ⚠️ Prisma ۷: `datasource` بدون `url`. همه‌ی دستورها `--config` می‌خواهند نه `--schema`. schema کانونی را ویرایش کن، نه کپی داخل `apps/`.

## S1-C — احراز هویت و دسترسی

- [x] ورود با موبایل + OTP روی `@atlas/sms` (الگوی `etebar`: `/api/auth/identify`) — به‌علاوه‌ی فراموشی رمز عبور (`/reset-password` + سه endpoint `password/forgot/*`)، هر دو کپی‌شده از الگوی etebar
- [x] `lib/auth/capabilities.ts` — ماتریس واحد `(roleKey × tier) → Set<capability>`
- [x] هلپرهای `requireCapability()` و `requireTenant()` (در `lib/current-user.ts`)
- [x] هر endpoint `tenantId` را از سشن بگیرد، **هرگز از ورودی کاربر**

**پذیرش:** کاربر مؤسسه‌ی A با دستکاری دستی درخواست، نتواند داده‌ی مؤسسه‌ی B را بگیرد. تست دستی روی حداقل ۳ endpoint. ✅ (`GET /api/clients`, `/api/cases`, `/api/transactions` — تست شد با دو کاربر واقعی از دو مؤسسه‌ی مختلف؛ چون tenantId فقط از `requireTenant()`/سشن خوانده می‌شود و هیچ ورودی کاربری برای override وجود ندارد، هر endpoint فقط داده‌ی مؤسسه‌ی خودِ کاربر را برمی‌گرداند)

## S1-D — معماری ماژولار

- [x] registry منو / ویجت داشبورد / قابلیت (`lib/modules/registry.ts` — `getModuleMenuItems()`/`getModuleWidgets()`/`getModuleCapabilities()`)
- [x] ماژول نمونه‌ی `hello-module` به‌عنوان اثبات معماری
- [x] `docs/vakil-yar/architecture/MODULES.md` تکمیل شود با مثال واقعی

**پذیرش:** حذف `hello-module` از registry هیچ فایل هسته‌ای را نمی‌شکند. ✅ (تست واقعی: import + آیتم آرایه‌ی `MODULES` موقتاً حذف شد، `npx tsc --noEmit` پاک ماند، سایدبار/breadcrumb/داشبورد بدون خطا فقط موارد core را نشان دادند، `/dashboard/hello` مستقیم هنوز کار می‌کرد؛ سپس ثبت برگردانده شد)

## S1-E — رزومه، نسخه‌ی MVP ⭐

گران‌ترین بخش پروژه. مشخصات کامل: [`../../features/RESUME_SEO.md`](../../features/RESUME_SEO.md)

- [x] فرم ویرایش پروفایل در پنل وکیل — همه‌ی فیلدهای بخش «اطلاعات پروفایل» (`app/dashboard/resume/`، ماژول `lib/modules/resume/`)
- [x] آپلود عکس پرسنلی روی `@atlas/s3` (bucket `lawyer-photos`، از طریق `/api/upload` مشترک + `useS3FileUpload`)
- [x] جریان تأیید: پیش‌نویس ← ارسال ← تأیید (انتشار فوری) / رد (بازگشت به پیش‌نویس + دلیل، بدون وضعیت جدای «ردشده») — `lib/resume/profile-service.ts`
- [x] نقش مدیریت پلتفرم مستقل از Tenant (`PlatformAdmin`/`PlatformPermissionGrant`، نقش‌های SUPER_ADMIN/ADMIN/SUPPORT) + صف بررسی در `app/dashboard/admin/resume-review/`
- [x] صفحه‌ی عمومی `/vakil/[slug]` — Server Component
- [x] `generateMetadata` اختصاصی هر صفحه
- [x] JSON-LD نوع `Attorney` (+ `LegalService`) / `Person`
- [x] `canonical` صریح
- [x] `app/sitemap.ts` داینامیک (فقط پروفایل‌های منتشرشده)
- [x] `app/robots.ts` — داشبورد و مسیرهای مدیریتی `disallow` (پروفایل تأییدنشده هم `notFound()` می‌شود، هرگز رندر عمومی نمی‌گیرد)
- [x] نشان «پروانه‌ی تأییدشده» (`licenseVerified`، هنگام تأیید مدیر `true` می‌شود)

**پذیرش:** ✅ دستی تست شد — وکیل نمونه (۰۹۱۲۰۰۰۰۰۰۳) پروفایل را پر و ارسال کرد، مدیر سامانه (۰۹۱۲۰۰۰۰۰۰۰) تأیید کرد، `/vakil/وکیل-مستقل-پایه` منتشر شد با JSON-LD/canonical/badge صحیح، و در `sitemap.xml` ظاهر شد. تست خودکار Google Rich Results انجام نشده (نیاز به دامنه‌ی عمومی دارد) — ساختار JSON-LD دستی در برابر schema.org Attorney/Person بررسی شد.

> نکته‌ی فنی مهم: Next.js 16.2.10 با Turbopack گاهی segment داینامیک غیرلاتین (اسلاگ فارسی) را در `generateMetadata` به‌درستی decode نمی‌کند و رشته‌ی خام percent-encoded برمی‌گرداند، در حالی که کامپوننت صفحه رشته‌ی decode‌شده‌ی درست را می‌گیرد — همین ناهم‌خوانی باعث ۴۰۴ کاذب می‌شد. راه‌حل: `findProfileByRawOrDecodedSlug` در `app/vakil/[slug]/page.tsx` هر دو حالت را امتحان می‌کند.

## S1-F — پرونده و تقویم (طرح پایه، هر سه نقش)

- [x] مستقل: ثبت و مدیریت پرونده‌ی شخصی + فیلترهای پایه (`app/dashboard/cases/`، `lib/case/case-service.ts`)
- [x] کارآموز: مشاهده‌ی فقط‌خواندنی پرونده‌های ارجاعی (`case.view.assigned`، بدون دکمه‌ی ایجاد/تخصیص)
- [x] سرپرست: تعریف کارآموز (`app/dashboard/team/`) + تخصیص پرونده + لیست کل پرونده‌های دفتر (`case.view.office`)
- [x] ثبت جلسه‌ی دادگاه (تاریخ جلالی با `@atlas/persian-date`، `lib/case/session-service.ts`)
- [x] یادآوری پیامکی پیش از جلسه (`@atlas/scheduler` جدید + `lib/jobs/session-reminders.ts` + `app/api/cron`)
- [x] بونس (تصمیم کاربر در این نشست): ثبت هزینه/درآمد ساده (`POST /api/transactions`) — طبق «تست دود پایان اسپرینت» لازم بود

**پذیرش:** ✅ تست دود پایان اسپرینت (پایین) تا انتهای بخش پرونده/جلسه/یادآوری/هزینه در مرورگر و با API واقعی اجرا و تأیید شد — رجوع به CHANGELOG برای جزئیات.

## تست دود پایان اسپرینت ۱

```
ثبت‌نام مؤسسه
  ← ساخت کاربر سرپرست + مستقل + کارآموز
  ← سرپرست پرونده می‌سازد و به کارآموز تخصیص می‌دهد
  ← کارآموز جلسه را می‌بیند و پیامک یادآوری می‌رسد
  ← مستقل هزینه ثبت می‌کند
  ← هر سه نقش پروفایل رزومه را پر می‌کنند
  ← مدیر تأیید می‌کند
  ← هر سه صفحه در sitemap ظاهر می‌شوند و JSON-LD معتبر دارند
```

## اگر عقب افتادیم

ترتیب انتقال به اسپرینت ۲ (از پایین به بالا). هر انتقال باید در گزارش پایان اسپرینت کتباً به کارفرما اعلام شود:

۱. جست‌وجوی بانک قوانین — ⬜ منبع داده‌اش هم هنوز از کارفرما نرسیده
۲. سربرگ و خروجی PDF
۳. مالی ساده (ثبت هزینه و درآمد)
۴. چک‌لیست روزانه

`S1-A` تا `S1-F` جابه‌جا نمی‌شوند.
