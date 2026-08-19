# تاریخچه تغییرات — وکیل یار

## [منتشرنشده]

### افزوده شد
- ساختار اولیه‌ی مستندات پروژه در `docs/vakil-yar/`
- نقشه‌راه چهار اسپرینت، تسک‌های اسپرینت ۱، سند معماری، و مشخصات فیچر رزومه
- **S1-A**: scaffold اپ `apps/vakil-yar` (`@atlas/vakil-yar`) با ساختار `apps/mizban` — الگوی چندمستأجریِ ساده‌تر mizban به‌جای الگوی OTP کامل etebar انتخاب شد چون به‌روزتر و نزدیک‌تر به مدل داده‌ی این اپ بود؛ داشبورد/سایدبار/هدر/فوتر و layout ورود کپی و برای برندینگ «وکیل یار» و فیلد `mobile` به‌جای `username` تطبیق داده شدند. اسکریپت `dev:vakil-yar`/`build:vakil-yar` در ریشه، سرویس `atlas-vakil-yar-dev` در `docker-compose.dev.yml` (پورت میزبان ۳۰۰۹) و ورودی `vakil-yar` در `.claude/launch.json` (پورت لوکال ۳۰۱۰ — عمداً متفاوت از پورت داکر، طبق الگوی etebar/payroll، تا از کلاس باگ «تناقض پورت» جلوگیری شود)
- **S1-B**: schema کانونی `packages/core/database/prisma/vakil-yar/schema.prisma` — `Tenant`/`TenantSettings` (الگو از mizban)، `User`+`Membership{userId,tenantId,roleKey}`، `Subscription{userId,tier,startsAt,expiresAt,paidByTenantId?}`، `PermissionGrant{membershipId,capability}` (STAFF-only، capability به‌صورت `String` تا افزودن قابلیت جدید migration نخواهد)، `Client`، `Case` (شماره پرونده/شعبه/دادگاه/نوع دعوا/طرف مقابل/موضوع/وضعیت/تاریخ‌های کلیدی)، `CourtSession`، `Transaction`، `Letterhead`، `ChecklistItem`، `LawReference` (سراسری، بدون tenantId)، `LawyerProfile`+`Specialty`+`ProfileReviewLog`. اولین migration (`20260818205225_init`) و seed (یک مؤسسه‌ی نمونه + ۶ کاربر — هر سه roleKey × هر دو tier، رمز عبور `123456`) روی `atlas-vakil-yar-dev` اجرا و تأیید شد.
- ورود رمزعبوری موقت (`mobile`+`password` روی `next-auth` credentials) برای تأیید معیار پذیرش «شش ترکیب roleKey×tier قابل ورودند» — جریان OTP واقعی روی `@atlas/sms`، `lib/auth/capabilities.ts` و هلپرهای `requireCapability()`/`requireTenant()` در S1-C می‌آیند (این نشست عمداً به S1-A/S1-B محدود بود)

### یادداشت برای S1-C
- `lib/current-user.ts` فقط `requireAuth()`/`requireRole()` ساده دارد — بدون `requireTenant()`/ماتریس capability؛ اینها طبق برنامه در S1-C اضافه می‌شوند.
- منوی سایدبار (`config/menu.ts`) فعلاً فقط یک آیتم «داشبورد» دارد؛ ماژول‌های پرونده/تقویم/مالی/رزومه در S1-D..S1-F اضافه می‌شوند.
- production Docker (bake/Dockerfile) برای vakil-yar هنوز سیم‌کشی نشده — dev-only در این اسپرینت.
