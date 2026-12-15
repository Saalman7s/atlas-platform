# رشدانه — نقشهٔ فعلی پیاده‌سازی

این سند وضعیت کد را در commit `d35c1493d` ثبت می‌کند. موارد زیر با وجود فایل‌ها و مسیرهای اپ تطبیق داده شده‌اند؛ تکمیل این مسیرها به‌تنهایی به معنی آماده بودن سرویس عملیاتی یا تأیید امنیت مستقل نیست.

## ساختار و داده

- اپ اصلی Next.js در `apps/roshdaneh` است و سطح‌های قبلی رشدانه، ورود، ثبت‌نام و میزبان را یک‌جا نگه می‌دارد.
- داده‌های اجتماعی و حساب رشدانه در `packages/core/database/prisma/roshdaneh/schema.prisma` قرار دارند.
- کدهای یکپارچه‌شدهٔ رشدانه+ در `apps/roshdaneh/bonyad` و مسیرهای API و صفحهٔ اپ اصلی قرار دارند. دیتابیس میزبان رشدانه+ همچنان schema و Prisma client جداگانهٔ `bonyad-roshd` دارد؛ دیتابیس mizban نیز جداست.
- تنظیمات Next برای هر سه Prisma client مسیر tracing مستقل دارد. تغییر schema نیازمند migration هماهنگ با دستورالعمل `docs/core/DATABASE_MIGRATIONS.md` است.

## مسیرهای کاربری حاضر در کد

| حوزه | مسیرها و قابلیت‌های قابل مشاهده در اپ |
|---|---|
| ورود و ثبت‌نام | `/login`، `/login/verify-otp`، `/signup`، `/signup/details`، `/dashboard/register-level2`؛ OTP بله، ثبت‌نام مرحله‌ای و تکمیل اطلاعات |
| خانه و جامعه | `/dashboard`، `/dashboard/feed`، `/dashboard/compose`، `/dashboard/search`، `/dashboard/messages`، `/dashboard/notifications` |
| رشد فردی | `/dashboard/profile`، `/dashboard/goals`، `/dashboard/growth`، `/dashboard/challenges`، `/dashboard/reviews`، `/dashboard/assessments` |
| کتاب و محتوا | `/dashboard/books`، `/dashboard/library`، `/dashboard/shelves`، `/dashboard/shop`، `/dashboard/saved-messages` |
| باشگاه | `/dashboard/clubs` و APIهای درخواست عضویت، مدیریت اعضا و نقش‌ها، واگذاری مدیریت/مالکیت و پست‌های باشگاه |
| اعتکاف | `/dashboard/itekaf` و `/dashboard/itekaf/manage`؛ درخواست متصل به API، اطلاعات تماس اضطراری/سلامت، ظرفیت/صف انتظار، ساخت برنامه و بررسی مدیر، لغو و ارتقای صف انتظار؛ پرداخت هزینهٔ برنامه پس از پذیرش |
| میزبان | `/dashboard/hosting`؛ رویدادها، پذیرش و خروج، درگاه، خادمان، سپرده‌ها، گزارش، نظرسنجی و تنظیمات |
| حساب و تکمیل اطلاعات | `/dashboard/registration`، `/dashboard/pending`، `/dashboard/members`، `/dashboard/settings` |

## APIهای مهم رشدانه+

- `/api/auth/*`: تشخیص/ورود و ثبت‌نام OTP، بازیابی رمز و تکمیل سطح دوم
- `/api/itekaf/*`: درخواست و مدیریت ثبت‌نام اعتکاف
- `/api/itekaf/payments` و `/api/itekaf/payment-callback`: ایجاد درخواست پرداخت سمت سرور و تأیید تراکنش با زیبال؛ نیازمند `ZIBAL_MERCHANT_ID` در محیط اجرایی و migration جدید `bonyad-roshd`
- `/api/clubs/*`: باشگاه، عضویت و کنترل نقش مدیران
- `/api/explore/*`: خوراک، واکنش، دیدگاه، گزارش و مدیریت محتوا
- `/api/profile/*` و `/api/assessments/*`: پروفایل و ارزیابی
- `/api/hosting/*`: عملیات سامانهٔ میزبان

## بررسی‌های لازم پیش از بهره‌برداری

1. اجرای build، typecheck و lint از ریشهٔ workspace با نسخهٔ pnpm و Node پشتیبانی‌شده.
2. اجرای migrationهای مربوط به هر Prisma schema روی staging خالی، سپس rehearsal جداگانه برای دیتابیس‌های موجود.
3. پیکربندی و آزمون OTP بله، فضای فایل‌ها، دامنه‌ها و callbackهای ورود در staging.
4. آزمون دسترسی‌های سازمان/باشگاه، جلوگیری از افشای داده و رفتار هم‌زمانی ثبت‌نام با آزمون‌های یکپارچه و بازبینی مستقل.
5. ساخت برنامهٔ واقعی اعتکاف (زمان، مکان، ظرفیت، هزینه و سیاست لغو) توسط مدیر مجاز؛ این اطلاعات از کد قابل حدس نیستند.
6. پیکربندی کلید پذیرندهٔ زیبال در secretهای محیطی، اجرای migration `20261209150000_add_zibal_payments` و انجام پرداخت آزمایشی/تطبیق تراکنش در staging پیش از دریافت وجه واقعی.

## یادداشت ممیزی

در این ممیزی، صفحهٔ اعتکاف نمونه‌ای که از اطلاعات ساختگی استفاده می‌کرد به API اعتکاف متصل و رابط کاربری مدیریت برنامه و درخواست‌ها اضافه شد. پیوندهای نوار پایین اپ که به مسیرهای ناموجود زیر `/dashboard/roshdaneh/mizban/*` می‌رفتند و دو مسیر تکراری ثبت‌نام میزبان نیز اصلاح شدند.

در ادامه، صفحهٔ پرداخت ساختگی با سوابق تراکنش واقعی جایگزین شد. هزینه را مدیر برنامه به تومان تعیین می‌کند؛ API مبلغ را از پایگاه داده می‌خواند، فقط درخواست پذیرفته‌شده را می‌پذیرد و callback را از سمت سرور با زیبال تأیید می‌کند. مسیر پرداخت تا زمان تنظیم `ZIBAL_MERCHANT_ID` غیرفعال می‌ماند. تغییر بهینه‌سازی context سازمان/عضویت از شاخهٔ کارایی به ساختار فعلی منتقل شده است؛ شاخه‌های قدیمی‌تر که snapshotهای متفاوت اپ بودند یک‌جا merge نشده‌اند.

در commit `050e0c98c` تغییرات ممیزی و پوستهٔ اصلی در شاخهٔ محلی، GitHub (`feat/salman/bonyad-bale-otp` و `feat/salman/roshdaneh-audit-20261209`) و شاخهٔ ممیزی گیت داخلی ذخیره شده‌اند. صفحهٔ آغاز پس از ورود به فید کاوش می‌رود و پوستهٔ یکپارچهٔ رشدانه در داشبورد فعال است. schema و migration پرداخت در submodule داخلی `packages/core` روی commit `845b335` ثبت و push شده‌اند. شاخه‌های قدیمی‌تر با تاریخچه یا snapshot متفاوت یک‌جا ادغام نشده‌اند؛ بهینه‌سازی context مفید از شاخهٔ کارایی به پیاده‌سازی فعلی منتقل شده است. این وضعیت به معنی اجرای migration روی دیتابیس عملیاتی یا فعال بودن درگاه نیست.


## Messaging integration

See [the messaging guide](messaging/README.md) for API contracts, deployment prerequisites and verification. Server policy and transport live in the app’s lib/messaging directory. The inbox and thread are under /dashboard/messages. Club administration is available in the inbox, and /dashboard/explore/community hosts the organization feed.
