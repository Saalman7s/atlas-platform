# HANDOFF — مدیریت پروژه با ERPNext (SMO-M42 ⇒ جانشین)

> ۱۴۰۵/۰۸/۲۱ · برنامه: `PLAN.md` (§۵.۱ = یافته‌های زنده، بر بقیه مقدم). فاز ۱ dev تمام (روی 3019)؛ مانده فقط کارت ۱۱ (prod، منتظر سعید).

## وضعیت

| # | کارت | وضعیت | کامیت |
|---|---|---|---|
| ۱ | سایت dev ی CT 100 | ✅ CORE-M71 — `http://192.168.2.9:8085`، Company `Aatilis Dev` (setup wizard با REST تمام شد) | 5b7d92d4، aea0f732 |
| ۲ | `scripts/erpnext/provision.mjs` | ✅ زنده: ۷ Custom Field، ۵ Activity Type، ۳ Webhook؛ اجرای دوم `0 changes` | c583bf23، fed7b495، f5223594 |
| ۳ | `@atlas/erpnext` | ✅ smoke زنده (env: `ERPNEXT_PROVISIONER_KEY/SECRET` هم‌نام provision) | da4708d2، 4a22e7ba |
| ۴ | Prisma `ErpSiteLink`/`ErpUserLink` | ✅ | 6c3bdad2 |
| ۵ | تأمین کاربر per-membership + لغو | ✅ ۶ عضو تأمین؛ کلید 200 ⇒ لغو 401 ⇒ دوباره 200 | ec90da57 |
| ۶ | فهرست/جزئیات پروژه + لایه‌ی `lib/pm` + منو | ✅ tsc | e13eeef5 |
| ۷ | تسک: DataGrid، Sheet، کانبان، واگذاری | ✅ tsc + اسکریپت زنده ۱۰/۱۰ | 0ed3ab45، a8acb67a |
| ۸ | Timesheet (insert+submit) + overview | ✅ | 6fb9a22c |
| ۹ | Webhook ⇒ `/api/public/erp-webhook` ⇒ Notification | ✅ زنده: امضای غلط 401، واگذاری ⇒ اعلان ۴۰۳ms، لینک `/dashboard/projects/<id>/tasks` | fed7b495، f5223594 |
| ۱۰ | تست مرورگر | ✅ جریان کامل با Playwright مستقیم روی پنل موقت 3119 سبز؛ رانر `flow-check.mjs` زیر بار میزبان کامل سبز نشد (زیرساخت). باگ «دیرکرد» برای بی‌مهلت ⇒ رفع 63557890 | 6554b4cb، f28cb4d2، 46adde73 |
| ۱۱ | 🟢 prod (`erp.aatilis.ir`) | ✅ اجرا شد — CORE-M80 با تأیید سعید گام‌های ۰–۶ (بکاپ bench/ZFS/pg_dump، provisioner، provision.mjs، ErpSiteLink ⇒ `http://192.168.2.9:8084` + `erp.aatilis.ir`، ۶ کاربر)؛ webhook ی 3029 بی‌امضا ⇒ 401. HANDOFF ی CORE: aatilis_ops `5fcd58e`. ⏳ **پذیرش:** سعید روی `smart.aatilis.ir/dashboard/projects` یک پروژه + یک تسک بسازد ⇒ فاز ۱ بسته | 6f099f6f |

## باز
0. **SMO-M59 (۰۸/۲۱):** «پروژه‌ها خالی» ی 3019 = سایت ERP dev خالی بود (نه باگ) ⇒ `scripts/pm/seed-dev-projects.ts` ۴ پروژه + ۹ تسک (19f4ffee)؛ همه‌ی ۶ عضو می‌بینند.
1. **3019:** CORE-M73 پنل را تا `37f3e8b5` همگام کرد (webhook ی 3019 زنده 401 می‌دهد) و تست مرورگر نوبت موازی SMO-M42 (`f3ff04b7`)
   روی 3019 سبز بود (`f28cb4d2`). فقط رفع «دیرکرد» `63557890` در sync ی بعدی می‌رسد — در sync، build ی `packages/core/erpnext` فراموش نشود
   (dist گیت‌ایگنور). Webhook های ERP dev به `http://192.168.2.11:3019/api/public/erp-webhook` اشاره دارند. سعید روی 3019 می‌سنجد.
2. کارت ۱۱: Dockerfile ی prod ی smart-org باید `@atlas/erpnext` را build کند؛ `provision.mjs --i-know-this-is-prod` پس از بکاپ؛ provisioner prod نقش
   `Projects User` هم لازم دارد (v16 فقط آن روی Task مجوز دارد)؛ `link-erp-site.ts` برای workspace ی prod.
3. پس از فاز ۱ (کارت جدا): اعلان «مهلت نزدیک» (زمان‌بندی systemd)، تب «اعضا» ی پروژه (Project User)، انتخاب Customer، drag کانبان در `flow-check.mjs`.
4. یک ToDo ی یتیم آزمون روی dev مانده (provisioner مجوز حذف ToDo ندارد) — بی‌ضرر.

## یادداشت
- secret ی webhook فقط هنگام ساخت نوشته می‌شود (Frappe آن را ماسک برمی‌گرداند)؛ چرخش = حذف Webhook و اجرای دوباره.
- فیلتر تاریخ Frappe `ifnull(…,'0001-01-01')` است ⇒ هر «دیرکرد» باید `is set` داشته باشد.
- اسکیمای کپی اپ و مدل `Task` ی Prisma دست نخورده.
