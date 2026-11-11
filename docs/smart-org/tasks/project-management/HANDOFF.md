# HANDOFF — مدیریت پروژه با ERPNext (SMO-M41 ⇒ جانشین)

> ۱۴۰۵/۰۸/۲۰ · برنامه: `PLAN.md` (تأیید سعید ۰۸/۲۰، هر ۴ پرسش «بله»: فاز ۱ فقط داخلی آتیلیس؛ dev = سایت دوم روی CT 100،
> prod = `erp.aatilis.ir`؛ ساعت فاز ۱ دستی، فاز ۲ از دفتر نوبت‌ها؛ کارتابل PMO فقط با کد نوبت پیوند، تصمیم پس از دو هفته).

## وضعیت (SMO-M42، ۱۴۰۵/۰۸/۲۰)

| # | کارت | وضعیت | کامیت |
|---|---|---|---|
| ۱ | سایت dev ی CT 100 | ✅ CORE-M71: `http://192.168.2.9:8085`، setup wizard را SMO-M42 با REST تمام کرد (Company `Aatilis Dev`) | — |
| ۲ | provision.mjs | ✅ زنده: ۱۲ ⇒ ۰ changes، ۷ فیلد `atlas_`؛ ۳ Webhook نصب به 3019، idempotent | c583bf23، fed7b495، f5223594 |
| ۳ | `@atlas/erpnext` | ✅ smoke زنده ⇒ آرایه | da4708d2، 4a22e7ba |
| ۴ | Prisma | ✅ | 6c3bdad2 |
| ۵ | تأمین کاربر | ✅ ۶ عضو تأمین؛ کلید 200 ⇒ لغو 401 ⇒ دوباره 200؛ ErpSiteLink ی آتیلیس ساخته | ec90da57 |
| ۶ | پروژه‌ها + لایه‌ی `lib/pm` | ✅ tsc | e13eeef5 |
| ۷ | تسک/Sheet/کانبان/واگذاری | ✅ tsc + اسکریپت زنده ۱۰/۱۰ | 0ed3ab45، a8acb67a |
| ۸ | Timesheet + overview | ✅ insert+submit ⇒ actual_time | 6fb9a22c |
| ۹ | Webhook ⇒ Notification | ✅ امضای غلط 401؛ واگذاری ⇒ اعلان ۴۰۳ms، لینک `/dashboard/projects/<id>/tasks` | fed7b495، f5223594 |
| ۱۰ | تست مرورگر | ✅ روی **3019** (همگام CORE-M73، `37f3e8b5`): پروژه، تسک سه‌فیلدی و «پیش‌نویس»، واگذاری ⇒ اعلان با لینک درست، کانبان PATCH ۲۰۰، ثبت ساعت ۲۰۱؛ هیچ باگ کدی. نسنجیده با چشم: عدد overview و ظاهر زنگوله/کانبان ⇒ سعید روی 3019 | f28cb4d2، (pm.json داخل 9afc3c36 ی SMO-M49) |
| ۱۱ | prod | ⛔ نگه‌داشته تا سعید (دستور SMO-M48 از قول سعید) | — |

## باز
- 3019 همگام شد (CORE-M73)؛ Webhook های ERP dev به `http://192.168.2.11:3019/api/public/erp-webhook` برگشتند؛ پنل موقت 3119 بسته شد.
  sync های بعدی 3019: build ی `packages/core/erpnext` فراموش نشود (dist گیت‌ایگنور).
- ورود در تست: سقف ۵ OTP/ساعت (`lib/console/auth/otp.ts`) — دفترچه خط ۱۶.
- prod (کارت ۱۱): Dockerfile ی smart-org باید `@atlas/erpnext` را build کند؛ `provision.mjs --i-know-this-is-prod` پس از بکاپ؛ provisioner prod نقش `Projects User` هم بخواهد.
- «مهلت نزدیک» (اعلان زمان‌بندی‌شده) کارت جدا با systemd. تب «اعضا» ی پروژه TODO (Project User تأمین نمی‌شود).

## (تاریخچه) گام بعد (جانشین)
1. وقتی گزارش CORE رسید: `.env.local` را بسنج (فقط وجود کلیدها)، `node scripts/erpnext/provision.mjs` دو بار روی dev (دومی `0 changes`،
   `atlas_%` ⇒ ۷) و `node packages/core/erpnext/scripts/smoke.mjs` ⇒ آرایه. اگر `--webhook-url` آدرس CT 103:3019 را هنوز نداریم، Webhook ها در کارت ۹.
2. یک ردیف `ErpSiteLink` برای workspace ی آتیلیس روی dev (seed یا اسکریپت کوچک؛ secret با `apps/smart-org/lib/ai/crypto.ts`).
3. موج ب: کارت ۵ (تأمین کاربر، impl-feature؛ وابستگی `@atlas/erpnext` به `apps/smart-org/package.json` در همین کارت). بعد موج ج (۶+۷+۸ با
   wave-runner)، د (۹)، ه (۱۰ تست مرورگر یک‌باره روی 3019). کارت‌های پنل فقط پیاده‌سازی + tsc؛ سعید روی 3019 می‌سنجد.
4. production و هر کاری روی `erp.aatilis.ir` فقط با تأیید دوباره‌ی سعید (کارت ۱۱).

## یادداشت
- اسکیمای کپی‌شده‌ی اپ (`apps/smart-org/prisma/schema.prisma`) کهنه است (از کار دیگری) — طبق AGENTS.md دست نخورد.
- مدل `Task` ی Prisma دست نخورده (PLAN §۲).
