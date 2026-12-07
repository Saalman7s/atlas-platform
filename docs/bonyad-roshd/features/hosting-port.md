# طرح انتقال کامل ماژول میزبان به بنیاد رشد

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

کنترل دسترسی منو باید به مجوزهای سمت سرور بنیاد متصل شود؛ پنهان‌کردن آیتم در UI به‌تنهایی کنترل دسترسی نیست. نقش‌های Mizban (`SUPERADMIN`, `ADMIN`, `RECEPTION`, `GATE`, `DEPOSIT`) با role یا capabilityهای بنیاد نگاشت صریح می‌شوند.

## دامنهٔ عملیاتی موردنیاز

صفحات و عملیات متناظر Mizban که باید در مقصد حفظ شوند: overview و آمار، رویداد/دوره و فعال‌سازی/بستن، میهمانان و گروه‌ها، ثبت پذیرش و کارت، ثبت ورود/خروج و اسکن، خودروها، خادمان و حضور، ساختار بخش خادمان، امانات و برگشت، گزارش و خروجی، نظرسنجی و موضوعات، تنظیمات و پیامک، کاربران و سطوح دسترسی، و مدیریت مجموعه‌ها. مسیرهای عمومی ثبت‌نام و نظرسنجی باید پس از تعیین قرارداد URL بنیاد جداگانه منتقل شوند؛ آن‌ها زیر dashboard قرار نمی‌گیرند.

## تصمیم‌های تثبیت‌شده و مرز هسته

- Mizban منبع رفتار و UI است؛ auth و session از بنیاد رشد می‌آیند.
- `packages/features/hosting` برای منطق tenant و membership مشترک باقی می‌ماند؛ منطق رویداد/میهمان و UI محصولی به آن package منتقل نمی‌شود.
- `packages/core` قفل است. schema بنیاد (`Organization`, `OrganizationMembership`, `User`) مدل‌های دامنهٔ Mizban را ندارد. انتقال عملیات پایدار به مدل‌ها و migrationهای `Event`, `Person/Guest`, `Group`, `Vehicle`, `Deposit`, `GateEntry`, `Khadem`, `Survey`, تنظیمات و مجوزها نیاز دارد.
- پیش از هر تغییر در `packages/core/database/prisma/bonyad-roshd` باید طرح schema، نگاشت Organization به tenant و migration/backfill به کاربر ارائه و اجازهٔ جداگانه گرفته شود. تا آن زمان فقط پوسته، ناوبری و زیرساخت app-local بدون ادعای عملیات کامل قابل انتقال است.
- داده‌ها باید با `organizationId` scope شوند؛ هر API، گزارش، خروجی و عملیات تردد باید دسترسی سازمان جاری را سمت سرور اعمال کند.
- هیچ API یا صفحه‌ای نباید صرفاً با تغییر `organizationId` ارسالی کاربر به دادهٔ سازمان دیگر دسترسی دهد.

## تله‌ها و وابستگی‌ها

- صفحات Mizban از مدل و enum client مخصوص schema `mizban` استفاده می‌کنند و با Prisma client بنیاد کامپایل نمی‌شوند.
- URLهای فعلی Mizban ریشه‌ای هستند؛ هنگام نصب زیر `/dashboard/hosting` تمام لینک‌ها، callbackها، breadcrumbها و APIها باید با base path جدید سازگار شوند.
- کاربر بنیاد با موبایل/نام و نقش سازمانی احراز می‌شود؛ کاربر Mizban با username، fullName، ماژول‌های عملیاتی و tenantId. این دو مدل نباید با cast یا نقش پیش‌فرض به هم تبدیل شوند.
- endpointهای پیامک و اطلاعات دسترسی tenant باید از تنظیمات امن و scoped استفاده کنند؛ secrets در کد یا مستندات قرار نمی‌گیرند.
- footer، sidebar و header باید از theme/provider اپ بنیاد استفاده کنند و styleهای سراسری Mizban را روی صفحات بنیاد تحمیل نکنند.

## مراحل اجرا

1. بررسی layout، منو، مسیرها، APIها و وابستگی schema در هر دو اپ.
2. ساخت layout مستقل و responsive در `/dashboard/hosting` با header، sidebar، footer، breadcrumb، انتخاب سازمان و منوی کامل نقش‌محور.
3. فراهم‌کردن صفحه‌های عملیاتی با API و data model بنیاد، پس از تصویب طرح تغییر هسته و آماده‌شدن schema/client/migration.
4. انتقال عملیات به‌ترتیب: مدیریت رویداد و میهمان، پذیرش و تردد، خودرو/امانات، خادمان، گزارش/نظرسنجی، کاربران/تنظیمات.
5. تکمیل و اجرای typecheck و build اپ؛ بررسی دستی layout در دسکتاپ و موبایل.

## وضعیت

- package tenant/membership مشترک و قابلیت‌های قبلی بنیاد موجود است.
- پورت کامل پوسته و منوی مستقل در حال انجام است.
- پورت عملیات هنوز به schema دامنهٔ Mizban در بنیاد و migration نیاز دارد؛ این بخش تا تأیید جداگانهٔ کار روی هسته شروع نمی‌شود.
