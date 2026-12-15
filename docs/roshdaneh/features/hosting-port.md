# طرح انتقال کامل ماژول میزبان به بنیاد رشد

> این سند از `docs/bonyad-roshd/features/hosting-port.md` به مستندات رشدانه منتقل شد
> (۱۴۰۵/۰۹/۲۵). مسیرها و APIهای توضیح‌داده‌شده اکنون در `apps/roshdaneh` پیاده شده‌اند.

## هدف و دامنهٔ جدید

ماژول مستقل «میزبان» در اپ بنیاد رشد باید پوستهٔ اصلی Mizban، ناوبری کامل، صفحات عملیاتی و مدیریت دوره‌ها را با هویت و نشست بنیاد ارائه کند. این دامنه از انتقال قبلی `@atlas/hosting` بزرگ‌تر است؛ package فعلی فقط tenant و membership مشترک را پوشش می‌دهد و جایگزین محصول میزبان نیست.

مسیر مستقل ماژول در اپ بنیاد رشد `/dashboard/hosting` است. این جداسازی، داشبورد اعضای بنیاد و ثبت‌نام اعتکاف را از عملیات میزبانی جدا نگه می‌دارد. نام و متن UI ماژول «میزبان» باقی می‌ماند.

## اجزای رابط که منتقل می‌شوند

- پوستهٔ داشبورد راست‌چین Mizban: sidebar ثابت و جمع‌شونده در دسکتاپ، header ثابت با breadcrumb و منوی کاربر، منوی کشویی موبایل و footer.
- badge دورهٔ فعال و انتخاب مجموعه/سازمان در header، با دادهٔ معتبر adapter بنیاد.
- منوی کامل Mizban:

| گروه | آیتم | مسیر ماژول |
|---|---|---|
| پیشخوان | داشبورد | `/dashboard/hosting/overview` |
| پیشخوان | میهمانان | `/dashboard/hosting/guests` |
| پیشخوان | وسایل نقلیه | `/dashboard/hosting/vehicles` |
| پیشخوان | خادمان | `/dashboard/hosting/khadems` |
| عملیات | پذیرش | `/dashboard/hosting/reception` |
| عملیات | تردد | `/dashboard/hosting/gate` |
| عملیات | امانات | `/dashboard/hosting/deposits` |
| مدیریت | دوره‌ها | `/dashboard/hosting/events` |
| مدیریت | میهمانان همهٔ دوره‌ها | `/dashboard/hosting/guests?eventId=all` |
| مدیریت | گزارش دوره‌ها | `/dashboard/hosting/reports` |
| مدیریت | نظرسنجی | `/dashboard/hosting/survey` |
| مدیریت | بخش‌های خادمان | `/dashboard/hosting/khadem-departments` |
| مدیریت | کاربران | `/dashboard/hosting/users` |
| مدیریت | تنظیمات | `/dashboard/hosting/settings` |
| سامانه | مجموعه‌ها | `/dashboard/hosting/tenants` |

کنترل دسترسی منو به مجوزهای سمت سرور بنیاد متصل است؛ پنهان‌کردن آیتم در UI به‌تنهایی کنترل دسترسی نیست. roleهای Mizban به role بنیاد نگاشت می‌شوند و `RECEPTION`, `GATE`, `DEPOSIT` capability هستند.

## دامنهٔ عملیاتی موردنیاز

صفحات و عملیات متناظر Mizban که باید در مقصد حفظ شوند: overview و آمار، رویداد/دوره و فعال‌سازی/بستن، میهمانان و گروه‌ها، ثبت پذیرش و کارت، ثبت ورود/خروج و اسکن، خودروها، خادمان و حضور، ساختار بخش خادمان، امانات و برگشت، گزارش و خروجی، نظرسنجی و موضوعات، تنظیمات و پیامک، کاربران و سطوح دسترسی، و مدیریت مجموعه‌ها. مسیرهای عمومی ثبت‌نام و نظرسنجی باید پس از تعیین قرارداد URL بنیاد جداگانه منتقل شوند؛ آن‌ها زیر dashboard قرار نمی‌گیرند.

## تصمیم‌های تثبیت‌شده و مرز هسته

- Mizban منبع رفتار و UI است؛ auth و session از بنیاد رشد می‌آیند.
- `packages/features/hosting` برای منطق tenant و membership مشترک باقی می‌ماند؛ منطق رویداد/میهمان و UI محصولی به آن package منتقل نمی‌شود.
- schema هسته با تأیید کاربر گسترش یافته است. مدل `Tenant` به `Organization` متصل می‌شود و domain records از tenantId متناظر با سازمان استفاده می‌کنند.
- اجرای migration روی دیتابیس زنده جزو این تغییر نیست؛ migration فقط schema و تنظیمات پیش‌فرض سازمان‌های موجود را اضافه می‌کند.
- داده‌ها باید با `organizationId` scope شوند؛ هر API، گزارش، خروجی و عملیات تردد باید دسترسی سازمان جاری را سمت سرور اعمال کند.
- هیچ API یا صفحه‌ای نباید صرفاً با تغییر `organizationId` ارسالی کاربر به دادهٔ سازمان دیگر دسترسی دهد.

## تله‌ها و وابستگی‌ها

- صفحات Mizban از مدل و enum client مخصوص schema `mizban` استفاده می‌کردند؛ اکنون از Prisma client بنیاد و API prefix مستقل استفاده می‌کنند.
- URLهای فعلی Mizban ریشه‌ای بودند؛ لینک‌های داخلی و عمومی به `/dashboard/hosting`, `/api/hosting` و `/hosting` منتقل شده‌اند.
- کاربر بنیاد با موبایل/نام و نقش سازمانی احراز می‌شود؛ کاربر Mizban با username، fullName، ماژول‌های عملیاتی و tenantId. این دو مدل نباید با cast یا نقش پیش‌فرض به هم تبدیل شوند.
- endpointهای پیامک و اطلاعات دسترسی tenant باید از تنظیمات امن و scoped استفاده کنند؛ secrets در کد یا مستندات قرار نمی‌گیرند.
- footer، sidebar و header باید از theme/provider اپ بنیاد استفاده کنند و styleهای سراسری Mizban را روی صفحات بنیاد تحمیل نکنند.

## مراحل اجرا

1. ✅ بررسی layout، منو، مسیرها، APIها و وابستگی schema در هر دو اپ.
2. ✅ ساخت layout مستقل و responsive در `/dashboard/hosting` با header، sidebar، footer، breadcrumb، انتخاب سازمان و منوی کامل نقش‌محور.
3. ✅ افزودن مدل‌ها، capabilityهای membership، Prisma client و migration افزایشی.
4. ✅ انتقال عملیات: دوره/میهمان، پذیرش/تردد، خودرو/امانات، خادمان، گزارش/نظرسنجی، کاربران/تنظیمات و مسیرهای عمومی.
5. ✅ typecheck و build اپ. migration روی دیتابیس زنده اجرا نشده است.

## وضعیت

- package tenant/membership مشترک و قابلیت‌های قبلی بنیاد موجود است.
- layout، منوی کامل و صفحه‌ها/APIهای عملیات در شاخهٔ feature پیاده شده‌اند.
- migration در `packages/core` آماده است؛ باید روی محیط مقصد deploy شود تا داده‌های میزبان قابل ذخیره شوند.
- داده‌های تاریخی دیتابیس Mizban به این migration منتقل نمی‌شوند؛ migration فقط tenant/settings پایه برای سازمان‌های موجود می‌سازد.

## تأیید و طرح پیاده‌سازی عملیات

کاربر در ۲۰۲۶-۱۲-۰۷ انتقال مدل‌های داده و migration هسته برای عملیاتی‌کردن ماژول را تأیید کرد. طرح اجرایی:

1. افزودن مدل‌های دامنهٔ Mizban به schema بنیاد، با `Tenant` داخلی متصل به `Organization` و شناسهٔ tenant متناظر با سازمان جاری.
2. نگه‌داشتن یک منبع هویت: احراز هویت با `User` بنیاد؛ role/capability میزبان از `OrganizationMembership` خوانده می‌شود و کاربر/رمز مستقل Mizban ساخته نمی‌شود.
3. انتقال APIها و سرویس‌ها به route prefix اختصاصی `/api/hosting`; تمام درخواست‌ها tenant scope را از عضویت سازمانی نشست می‌گیرند.
4. انتقال صفحه‌ها به `/dashboard/hosting` و بازنویسی tenant/users/settings عمومی برای مدل بنیاد؛ جابه‌جایی organization از URL فقط پس از اعتبارسنجی سمت سرور پذیرفته می‌شود.
5. ساخت migration افزایشی، تولید client بنیاد، typecheck و build؛ اجرای migrate روی دیتابیس زنده انجام نمی‌شود.

### نقش‌ها و دسترسی

- `SUPER_ADMIN` بنیاد به مدیریت سازمان‌ها و تمام قابلیت‌های میزبان دسترسی دارد.
- `ADMIN` سازمان به عملیات و مدیریت میزبان همان سازمان دسترسی دارد.
- `OPERATOR`/`PERSONNEL` فقط به ماژول‌های میزبان واگذارشده در membership دسترسی می‌گیرند.
- برای capabilityهای عملیات، enum `HostingModule` و فیلد `hostingModules` روی `OrganizationMembership` افزوده می‌شود. هیچ حساب مدیر Mizban جداگانه ساخته یا کپی نمی‌شود.
# نقشهٔ پیاده‌سازی — بonyad-roshd

## کارت‌های پیشنهادی (فاز ۰)

| کارت | عنوان | وضعیت |
|------|-------|-------|
| BNY-01 | اسکلت اپ: کپی `apps/mizban` → `apps/bonyad-roshd` | ✅ |
| BNY-02 | branding در `config/branding.ts` (الگوی payroll) | ✅ |
| BNY-03 | health route از `apps/etebar` | ✅ |
| BNY-04 | Prisma schema + `prisma.config.bonyad-roshd.ts` | ✅ |
| BNY-05 | `db:generate:bonyad-roshd` در `db:generate:all` | ✅ |
| BNY-06 | typecheck + build | ✅ (`pnpm typecheck`: 45/45؛ build بنیاد موفق) |
| BNY-07 | compose dev/prod + پورت | ✅ dev روی ۳۰۲۱؛ prod profile روی ۳۰۱۹ پشت reverse proxy |
| BNY-08 | PR اول (اسکلت + پلن) | ✅ شاخه push شده؛ PR را مالک مخزن باز می‌کند |

## پورت ماژول میزبان

| کارت | عنوان | وضعیت |
|------|-------|-------|
| HOST-01 | تعیین مرز و قرارداد پورت | ✅ طرح در `features/hosting-port.md` |
| HOST-02 | استخراج tenant scope و role mapping خالص | ✅ `apps/mizban/lib/tenant-scope.ts` مصرف‌کنندهٔ `@atlas/hosting/core` است |
| HOST-03 | افزودن `packages/features/hosting` و workspace glob | ✅ |
| HOST-04 | provider/switcher، gallery ساختگی و typecheck feature | ✅ |
| HOST-05 | schema بنیاد و migration عضویت‌ها در شاخهٔ مستقل هسته | ✅ schema/client آماده؛ migration روی DB توسعه اعمال و یک membership backfill تأیید شد |
| HOST-06 | اتصال adapterهای Mizban و Bonyad | ✅ scope خالص در Mizban مشترک؛ Bonyad tenant API، switcher و انتخاب امن سازمان وصل است |
| HOST-07 | API امن مدیریت عضویت و UI مدیریت کاربران سازمان | ✅ افزودن/تغییر نقش/غیرفعال‌سازی؛ محافظت از آخرین مدیر فعال |

## پوستهٔ موبایل (تعهد Q7)

| کارت | عنوان | وضعیت |
|------|-------|-------|
| MOB-01 | bottom-nav واکنش‌گرا با خانه/اعضای سازمان، حالت فعال و safe-area موبایل | ✅ |
| MOB-02 | انتقال مدیریت اعضا به مسیر مستقل `/dashboard/members` و دسترسی از ناوبری موبایل | ✅ |

## فاز بعدی

قابلیت‌های دامنه باید از سند مرجع بنیاد در مخزن عملیات استخراج شوند؛ این مخزن فقط پیوند و خلاصهٔ آن سند را دارد. تا قبل از استخراج نیازها، ماژول دامنه‌ای جدید حدس زده نمی‌شود.
```
