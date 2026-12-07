# طرح پورت ماژول میزبان

## هدف و مرز

قابلیت‌های میزبانی و مدیریت tenant از `apps/mizban` باید به feature package قابل‌مصرف از چند اپ تبدیل شود. مسیر مقصد طبق قرارداد لایه‌ها `packages/features/hosting` است؛ `packages/core` برای primitiveهای عمومی مثل auth و UI باقی می‌ماند. این پورت به معنی انتقال همهٔ محصول میزبان نیست: فرم‌ها و صفحات کامل، گزارش‌های مخصوص رویداد و نگاشت‌های مخصوص API در اپ مصرف‌کننده می‌مانند.

در فاز اول، package فقط قرارداد و تجربهٔ مدیریت tenant را ارائه می‌کند: tenant جاری، فهرست tenantهای قابل‌دسترسی، انتخاب/تعویض tenant، عضویت و نقش‌های آن. Bonyad یک tenant از میان tenantها است و رفتار اختصاصی بنیاد باید با adapter و capabilityهای اپ فراهم شود.

## منبع و مقصد

| بخش | مبدأ Mizban | مقصد |
|---|---|---|
| قواعد خالص tenant scope و role mapping | `apps/mizban/lib/tenant-scope.ts` و role enumها | `packages/features/hosting/src/core` |
| قرارداد خواندن/نوشتن | منطق Prisma/API فعلی | `packages/features/hosting/src/adapter.ts`؛ فقط interface و نوع‌های مستقل از Prisma |
| مبدل داده و احراز کاربر | query/service و session فعلی | `apps/bonyad-roshd/lib/adapters/hosting.ts` |
| UI قابل‌اشتراک | اجزای انتخاب/مدیریت tenant که به مدل Mizban وابسته نیستند | `packages/features/hosting/src/components` |
| صفحه‌ها، دسترسی‌ها و عملیات خاص بنیاد | صفحات اپ | `apps/bonyad-roshd/app/**` |
| دادهٔ پایدار | مدل‌های tenant/user در schema مرجع | schema canonical هر اپ در `packages/core/database/prisma/<app>`، فقط با PR هسته |

منطق auth/session و queryهای Mizban در اپ باقی می‌ماند؛ فقط منطق pure tenant scope و نگاشت نقش مشترک شده است. package نباید از `apps/*`، Prisma، `next/*` یا `@atlas/api/*` import کند. glob workspace برای `packages/features/*` اضافه شده است.

## قرارداد اولیهٔ feature

جزئیات امضاها هنگام استخراج با کد واقعی تثبیت می‌شوند؛ قرارداد باید دست‌کم این مفهوم‌ها را پوشش دهد:

- `TenantSummary`: شناسه، نام نمایشی، وضعیت و دادهٔ برندِ لازم برای shell؛ بدون فیلدهای اختصاصی Mizban.
- `Membership`: شناسهٔ tenant، شناسهٔ کاربر و نقشِ قابل‌نگاشت؛ نقش خام provider در adapter به نقش feature تبدیل می‌شود.
- `HostingAdapter`: فهرست tenantها و عضویت‌ها، tenant جاری، انتخاب tenant و CRUD عضویت.
- `HostingProvider`: تزریق adapter و نگهداری state انتخاب tenant؛ هیچ دسترسی مستقیم به session یا دیتابیس ندارد.
- کامپوننت انتخاب tenant فقط tenantهای مجاز adapter را نمایش می‌دهد؛ tenant جاری از query string یا ورودی غیرقابل‌اعتماد پذیرفته نمی‌شود.

نام نقش‌ها و قواعد authorization باید از کد Mizban و `@atlas/auth` استخراج و در جدول نگاشت ثبت شوند. نقش `SUPERADMIN` در Mizban و `SUPER_ADMIN` در بنیاد یکسان فرض نمی‌شوند.

## وابستگی schema و قفل هسته

schema بنیاد از `Organization`/`organizationId` استفاده می‌کند؛ schema Mizban از `Tenant`/`tenantId` و مدل‌های دامنهٔ بیشتری. این دو schema با تغییر نام سطحی یکی نمی‌شوند. تصمیم تثبیت‌شده این است که قرارداد feature از `Organization` بنیاد مصرف کند و عضویت چندسازمانی را با `OrganizationMembership` پشتیبانی کند.

هر تغییر لازم در `packages/core/database/prisma/bonyad-roshd`، Prisma config/generatorهای canonical، migration و client تولیدی، کار هسته است. کاربر این تغییر را در شاخه و PR مستقل هسته تأیید کرده است؛ اپ پس از آماده‌شدن schema از آن مصرف می‌کند. هنوز هیچ فایل core تغییر نکرده است.

## ترتیب اجرا

1. ✅ بررسی رفتار Mizban و نگه‌داشتن auth/session و صفحات رویداد در اپ.
2. ✅ ساخت `@atlas/hosting` با core خالص، adapter، provider و gallery.
3. ✅ اتصال pure tenant-scope به Mizban و اتصال adapter/API/switcher بنیاد.
4. ✅ افزودن `OrganizationMembership`، migration افزایشی و backfill در شاخهٔ مستقل هسته؛ کاربر این تغییر را تأیید کرده است.
5. ✅ تکمیل CRUD عضویت و UI مدیریت کاربران سازمان؛ حفظ رفتار موجود Mizban.

## پذیرش

- package از Mizban و Bonyad قابل‌مصرف است و هیچ import از `apps/*`، `packages/core/database`، `next/*` یا backend اختصاصی ندارد.
- adapterها تنها محل نگاشت session/Prisma/API به قرارداد feature هستند.
- tenant selection و authorization از دادهٔ معتبر adapter می‌آیند؛ تغییر tenant URL به‌تنهایی دسترسی نمی‌دهد.
- gallery با adapter ساختگی tenantها، عضویت‌ها، نقش‌ها و خطاهای adapter را نمایش می‌دهد.
- typecheck/build مصرف‌کننده‌ها سبز است و رفتار قبلی Mizban حفظ می‌شود.
- schema هسته فقط در شاخهٔ مستقل تغییر کرده و migration همراه دارد؛ این تغییر را کاربر تأیید کرده است.

## وضعیت فعلی

- `packages/features/hosting` ایجاد شده و core نقش/tenant scope، adapter، provider و switcher دارد.
- `apps/mizban/lib/tenant-scope.ts` از توابع pure مشترک استفاده می‌کند.
- Bonyad adapter و API برای فهرست tenant، انتخاب tenant و مدیریت عضویت دارد؛ تغییر tenant از callback احرازی JWT عبور می‌کند که membership را سمت سرور بررسی می‌کند.
- `OrganizationMembership` و migration افزایشی در شاخهٔ مستقل هسته اضافه شده‌اند؛ `User.organizationId` برای سازمان پیش‌فرض حفظ شده و membershipهای موجود در migration backfill می‌شوند.
- Prisma schema اعتبارسنجی و client تولید شده؛ typecheck feature و دو اپ و buildهای Bonyad/Mizban موفق‌اند.
- Gallery ساختگی، typecheck package و API/UI افزودن با شماره یا ایمیل، تغییر نقش، غیرفعال‌سازی و فعال‌سازی عضویت آماده‌اند؛ آخرین مدیر فعال قابل تنزل/غیرفعال‌سازی نیست.
- typecheck کل workspace با `pnpm typecheck` سبز است (۴۵/۴۵). Bonyad اسکریپت test ندارد؛ build موفق است.
- داشبورد Bonyad در موبایل و دسکتاپ لینک‌های خانه، ثبت‌نام، اعضا و بررسی درخواست‌ها را دارد؛ سازمان جاری حتی وقتی فقط یک سازمان مجاز وجود دارد نمایش داده می‌شود.
- این پورت ماژول مشترک tenant/hosting است؛ دامنه‌های مخصوص محصول Mizban مثل دوره، میهمان، پذیرش، تردد، گزارش و واریزی عمداً داخل این ماژول مشترک کپی نشده‌اند.
