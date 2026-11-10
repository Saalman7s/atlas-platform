# HANDOFF — مدیریت پروژه با ERPNext (SMO-M41 ⇒ جانشین)

> ۱۴۰۵/۰۸/۲۰ · برنامه: `PLAN.md` (تأیید سعید ۰۸/۲۰، هر ۴ پرسش «بله»: فاز ۱ فقط داخلی آتیلیس؛ dev = سایت دوم روی CT 100،
> prod = `erp.aatilis.ir`؛ ساعت فاز ۱ دستی، فاز ۲ از دفتر نوبت‌ها؛ کارتابل PMO فقط با کد نوبت پیوند، تصمیم پس از دو هفته).

## وضعیت

| # | کارت | وضعیت | کامیت |
|---|---|---|---|
| ۱ | سایت dev ی CT 100 (`cards/01-core-erp-dev-site.md`) | ⏳ نزد **CORE-M71 `0c29109f`** (حساب zeynali) از راه PMO-M37. گزارش CORE (URL پایه، پذیرش ۱–۶) را PMO می‌رساند | 5b7d92d4، aea0f732 |
| ۲ | `scripts/erpnext/provision.mjs` + `desired.mjs` + selftest | ✅ selftest ۱۵⇒۰ changes، نگهبان prod خروج ۲؛ **زنده منتظر کارت ۱** | c583bf23 |
| ۳ | `@atlas/erpnext` (`packages/core/erpnext`) | ✅ tsc، build، vitest ۹/۹؛ smoke **منتظر کارت ۱** | da4708d2 |
| ۴ | Prisma `ErpSiteLink`/`ErpUserLink` | ✅ migration `20261110204731_pm_erp_links` اعمال‌شده روی dev، generate و tsc سبز | 6c3bdad2 |

## یافته‌ی مهم
`fetch` ی Node هدر `Host` را نمی‌فرستد ⇒ انتخاب سایت با Host از smart-org کار نمی‌کند. کارت ۳ به‌جایش `X-Frappe-Site-Name` می‌فرستد که
nginx ی frontend ی Frappe معمولاً بازنویسی‌اش می‌کند. پس کارت ۱ اصلاح شد: **frontend دوم روی `8085`** برای dev. اگر CORE راه Host را
برگزید، یا (الف) از او 8085 بخواه، یا (ب) `extra_hosts: erp-dev.aatilis.local:192.168.1.9` در `docker-compose.dev.yml` سرویس smart-org و
`ERPNEXT_DEV_BASE_URL=http://erp-dev.aatilis.local:8084`. `provision.mjs` هم هدر `Host` می‌گذارد — همان محدودیت؛ با 8085 بی‌اثر است.

## گام بعد (جانشین)
1. وقتی گزارش CORE رسید: `.env.local` را بسنج (فقط وجود کلیدها)، `node scripts/erpnext/provision.mjs` دو بار روی dev (دومی `0 changes`،
   `atlas_%` ⇒ ۷) و `node packages/core/erpnext/scripts/smoke.mjs` ⇒ آرایه. اگر `--webhook-url` آدرس CT 103:3019 را هنوز نداریم، Webhook ها در کارت ۹.
2. یک ردیف `ErpSiteLink` برای workspace ی آتیلیس روی dev (seed یا اسکریپت کوچک؛ secret با `apps/smart-org/lib/ai/crypto.ts`).
3. موج ب: کارت ۵ (تأمین کاربر، impl-feature؛ وابستگی `@atlas/erpnext` به `apps/smart-org/package.json` در همین کارت). بعد موج ج (۶+۷+۸ با
   wave-runner)، د (۹)، ه (۱۰ تست مرورگر یک‌باره روی 3019). کارت‌های پنل فقط پیاده‌سازی + tsc؛ سعید روی 3019 می‌سنجد.
4. production و هر کاری روی `erp.aatilis.ir` فقط با تأیید دوباره‌ی سعید (کارت ۱۱).

## یادداشت
- اسکیمای کپی‌شده‌ی اپ (`apps/smart-org/prisma/schema.prisma`) کهنه است (از کار دیگری) — طبق AGENTS.md دست نخورد.
- مدل `Task` ی Prisma دست نخورده (PLAN §۲).
