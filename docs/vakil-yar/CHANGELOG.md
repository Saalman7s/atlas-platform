# تاریخچه تغییرات — وکیل یار

## [منتشرنشده]

### افزوده شد
- ساختار اولیه‌ی مستندات پروژه در `docs/vakil-yar/`
- نقشه‌راه چهار اسپرینت، تسک‌های اسپرینت ۱، سند معماری، و مشخصات فیچر رزومه
- **S1-A**: scaffold اپ `apps/vakil-yar` (`@atlas/vakil-yar`) با ساختار `apps/mizban` — الگوی چندمستأجریِ ساده‌تر mizban به‌جای الگوی OTP کامل etebar انتخاب شد چون به‌روزتر و نزدیک‌تر به مدل داده‌ی این اپ بود؛ داشبورد/سایدبار/هدر/فوتر و layout ورود کپی و برای برندینگ «وکیل یار» و فیلد `mobile` به‌جای `username` تطبیق داده شدند. اسکریپت `dev:vakil-yar`/`build:vakil-yar` در ریشه، سرویس `atlas-vakil-yar-dev` در `docker-compose.dev.yml` (پورت میزبان ۳۰۰۹) و ورودی `vakil-yar` در `.claude/launch.json` (پورت لوکال ۳۰۱۰ — عمداً متفاوت از پورت داکر، طبق الگوی etebar/payroll، تا از کلاس باگ «تناقض پورت» جلوگیری شود)
- **S1-B**: schema کانونی `packages/core/database/prisma/vakil-yar/schema.prisma` — `Tenant`/`TenantSettings` (الگو از mizban)، `User`+`Membership{userId,tenantId,roleKey}`، `Subscription{userId,tier,startsAt,expiresAt,paidByTenantId?}`، `PermissionGrant{membershipId,capability}` (STAFF-only، capability به‌صورت `String` تا افزودن قابلیت جدید migration نخواهد)، `Client`، `Case` (شماره پرونده/شعبه/دادگاه/نوع دعوا/طرف مقابل/موضوع/وضعیت/تاریخ‌های کلیدی)، `CourtSession`، `Transaction`، `Letterhead`، `ChecklistItem`، `LawReference` (سراسری، بدون tenantId)، `LawyerProfile`+`Specialty`+`ProfileReviewLog`. اولین migration (`20260818205225_init`) و seed (یک مؤسسه‌ی نمونه + ۶ کاربر — هر سه roleKey × هر دو tier، رمز عبور `123456`) روی `atlas-vakil-yar-dev` اجرا و تأیید شد.
- ورود رمزعبوری موقت (`mobile`+`password` روی `next-auth` credentials) برای تأیید معیار پذیرش «شش ترکیب roleKey×tier قابل ورودند» — جریان OTP واقعی روی `@atlas/sms`، `lib/auth/capabilities.ts` و هلپرهای `requireCapability()`/`requireTenant()` در S1-C می‌آیند (این نشست عمداً به S1-A/S1-B محدود بود)

- **S1-C**: احراز هویت واقعی — دو `CredentialsProvider` در `lib/auth.ts`: `otp` (پیش‌فرض) و `password` (جایگزین)، دقیقاً الگوی etebar. مدل `OTP` به schema اضافه شد (migration `20260819171100_add_otp`). `lib/otp.ts` (ارسال/تأیید/rate-limit ۵ در ساعت/resetToken HMAC) از `lib/sms-service.ts` استفاده می‌کند که — برخلاف env-based `createAppSMSProvider` اتبار — کانفیگ پیامک را per-tenant از `TenantSettings` می‌خواند (الگوی `apps/mizban/lib/services/sms-service.ts`) و `provider.sendOTP()` صدا می‌زند نه `sendVerify()`، چون فقط `sendOTP()` در `packages/core/sms` یک dev-mode fallback دارد که کد را در کنسول لاگ می‌کند به‌جای تماس واقعی — لازم برای تست محلی بدون اکانت SMS.IR واقعی؛ seed مقدار `smsApiKey: 'dev-mode'` را روی `TenantSettings` هر دو مؤسسه‌ی نمونه می‌گذارد تا provider ساخته شود.
  - Endpointها: `POST /api/auth/identify`، `POST /api/auth/login-otp/send`، `POST /api/auth/password/forgot/{send-otp,verify-otp,reset}` — همه کپی از الگوی etebar، بدون قدم «choose-type» (ثبت‌نام عمومی پرسنل/فروشگاه) چون این اپ self-registration ندارد.
  - صفحه‌ی `/login` بازنویسی شد به جریان دو-مرحله‌ای (موبایل → OTP خودکار submit / رمز عبور جایگزین)؛ `/reset-password` صفحه‌ی جدید برای فراموشی رمز. هر دو از `components/layouts/auth-layout.tsx` مشترک استفاده می‌کنند (استخراج‌شده از `app/login/layout.tsx` قبلی، چون دو route جدا بدون route group نمی‌توانستند layout را به‌اشتراک بگذارند).
  - `lib/auth/capabilities.ts`: ماتریس ثابت `(roleKey × tier) → Set<Capability>` بر اساس PROJECT_CONTEXT §۴؛ `STAFF` همیشه مجموعه‌ی خالی برمی‌گرداند و فقط از `PermissionGrant` دیتابیس می‌گیرد.
  - `lib/current-user.ts`: `can()`/`requireCapability()`/`requireTenant()` اضافه شد. `requireTenant()` همیشه `tenantId` را از سشن برمی‌گرداند — هیچ endpointی امکان override از body/query ندارد.
  - سه endpoint حداقلی تنانت-محدود برای اثبات معیار پذیرش (نه CRUD کامل — آن در S1-F می‌آید): `GET /api/clients`, `/api/cases`, `/api/transactions`. تست دستی با دو کاربر واقعی از دو مؤسسه‌ی جدا (seed یک مؤسسه‌ی B هم می‌سازد) تأیید کرد هر کاربر فقط داده‌ی مؤسسه‌ی خودش را می‌بیند؛ درخواست بدون session هم ۴۰۱ می‌گیرد (`proxy.ts`).
  - جریان کامل (identify → OTP → dashboard، و forgot-password → OTP → رمز جدید → ورود با رمز جدید) در مرورگر تا انتها تست و تأیید شد.

### یادداشت برای S1-D
- منوی سایدبار (`config/menu.ts`) فعلاً فقط یک آیتم «داشبورد» دارد؛ ماژول‌های پرونده/تقویم/مالی/رزومه در S1-D..S1-F اضافه می‌شوند.
- production Docker (bake/Dockerfile) برای vakil-yar هنوز سیم‌کشی نشده — dev-only در این اسپرینت.
- self-registration عمومی (ثبت‌نام وکیل جدید بدون دخالت سرپرست) در دامنه‌ی S1-C نبود و ساخته نشد؛ اگر لازم شود باید جداگانه طرح‌ریزی شود.
