# رشدانه (رشدانه+) — فهرست مستندات

اپ عملیاتی: `apps/roshdaneh` — روی `https://bonyad-roshd.ir` (LXC `services`،
compose در `/opt/atlas/bonyad-roshd`، کانتینر `atlas-bonyad-roshd-prod`).
کد یکپارچه‌شدهٔ میزبان/بنیاد در `apps/roshdaneh/bonyad` و مسیرهای API/صفحه‌های اپ اصلی است.

> این پوشه جایگزین مستندات قبلی `docs/bonyad-roshd` است. اطلاعات مفید آن (ثبت‌نام،
> انتقال میزبان، معماری، استقرار و کارت‌های اولیه) در همین پوشه با وضعیت فعلی رشدانه
> ادغام شد و `docs/bonyad-roshd` حذف شد.

## سندها

| سند | کار |
|---|---|
| [`IMPLEMENTATION_MAP.md`](./IMPLEMENTATION_MAP.md) | نقشهٔ فعلی پیاده‌سازی: ساختار داده، مسیرهای کاربری، APIها و بررسی‌های پیش از بهره‌برداری |
| [`ARCHITECTURE.md`](./ARCHITECTURE.md) | معماری، استک فنی، مسیرهای کد و متغیرهای محیطی |
| [`PRODUCTION_SERVER.md`](./PRODUCTION_SERVER.md) | راهنمای اجرای محلی/تولید قدیمی روی پورت ۳۰۲۲ (برای محیط توسعه/سرور قدیمی) |
| [`DEPLOYMENT.md`](./DEPLOYMENT.md) | چک‌لیست استقرار روی `services` با CI، compose، دیتابیس‌ها و backup |
| [`PUSH_NOTIFICATIONS.md`](./PUSH_NOTIFICATIONS.md) | اعلان پوش، VAPID، صف `PushJob` و cronها |
| [`ACTIVITY_ECOSYSTEM.md`](./ACTIVITY_ECOSYSTEM.md) | ثبت فعالیت، کاوش و پیام‌رسان |
| [`MESSAGING_PLAN.md`](./MESSAGING_PLAN.md) | طرح پیام‌رسان: چت، گروه باشگاه، کانال و اکسپلور زنده روی Centrifugo (Go) |
| [`FILE_STORAGE_PLAN.md`](./FILE_STORAGE_PLAN.md) | طرح ذخیره‌سازی فایل‌های اپ: انتقال آپلودها به MinIO/S3 داخلی، دسترسی خصوصی و مهاجرت داده‌های فعلی |
| [`FRONTEND_AGENT_TEMPLATE_PLAN.md`](./FRONTEND_AGENT_TEMPLATE_PLAN.md) | طرح انطباق فرانت کامل رشدانه با `AGENT_TEMPLATE.md`، Metronic و ساختار مدرن (RTL، توکن رنگ، DataGrid، فرم و پوستهٔ واحد) |
| [`MOBILE_APP_PLAN.md`](./MOBILE_APP_PLAN.md) | طرح اپلیکیشن موبایل رشدانه (اندروید، Expo/React Native): پوستهٔ white-label پلتفرم، نگاشت native vs WebView، آفلاین، اعلان، برند و فازهای اجرا |
| [`FOLLOW_UPS.md`](./FOLLOW_UPS.md) | فهرست کارهای باقی‌مانده و اولویت‌بندی |
| [`registration/PLAN.md`](./registration/PLAN.md) | طرح ثبت‌نام، OTP بله، تکمیل اطلاعات و اعتکاف |
| [`registration/CARD_TO_CARD_PAYMENT_PLAN.md`](./registration/CARD_TO_CARD_PAYMENT_PLAN.md) | طرح پرداخت کارت‌به‌کارت اعتکاف: کارت‌های فعال، بارگذاری فیش، وضعیت «بررسی واریزی» و تأیید مدیر |
| [طرح انتقال میزبان](MIZBAN_PORTING_PLAN.md) | نسخهٔ نهایی ۱٫۰ با ۱۳ تصمیم مصوب و شرط تکمیل Q8 پیش از پایلوت، همراه [دفتر API و نگاشت](MIZBAN_PORTING_INVENTORY.md) |
| [`features/hosting-port.md`](./features/hosting-port.md) | انتقال ماژول میزبان از Mizban به رشدانه و وضعیت کارت‌های اولیه |

## نکته‌های ثابت

- نام/دامنهٔ زیرساخت `bonyad-roshd` است؛ `bonyad-roshd.ir`، `/opt/atlas/bonyad-roshd`،
  `@prisma/bonyad-roshd-client` و دیتابیس `bonyad_roshd_db` (برای میزبان/بنیاد) حفظ شده‌اند.
- دیتابیس اصلی رشدانه `roshdaneh_db` با `@prisma/roshdaneh-client` است؛ دیتابیس میزبان
  `bonyad_roshd_db` با `@prisma/bonyad-roshd-client`؛ دیتابیس قدیمی `mizban_db` هم جدا است.
- شروع سریع توسعه:

```bash
pnpm install --frozen-lockfile
pnpm --filter @atlas/database db:generate:all
pnpm --filter @atlas/roshdaneh dev     # پورت ۳۰۲۲
pnpm --filter @atlas/roshdaneh build
```
