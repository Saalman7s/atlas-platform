---
app: etebar
owner role: impl-tester
dev url/port: http://localhost:4120 (production build only, per card 09)
updated: 1405/09/05 (2026-11-25)
---

# دفترچهٔ تست مرورگری — ETB-M28 (SMS)

## نتیجهٔ ران ۱۴۰۵/۰۹/۰۵ (دوم)

**Card 09 still blocked, 0/8 rows run.** Build (`pnpm --filter @atlas/etebar build`) now
succeeds — the `a826d0f4` fix worked, confirmed clean. But `PORT=4120 next start` crashes
immediately on every attempt (exit 1) with `EACCES: permission denied, stat
'apps/etebar/public/fonts/fonts'`: that path is a **git-tracked symlink** to an absolute
path under `/home/saeed/...` and `/home/saeed` is `drwx------` (saeed-only) — structurally
unreachable for `tech01`, confirmed with `namei -l`. This is a committed repo defect
(someone's local-machine symlink got committed), not an app-logic bug and not something
this card may fix (edit-no-app-source + never touch saeed's home). No server ever listened
on 4120; `check.mjs` was not run. `SmsSetting` untouched (still no row — see «seed»).

## نتیجهٔ ران ۱۴۰۵/۰۹/۰۵ (اول)

**Card 09 blocked, 0/8 rows run.** `pnpm --filter @atlas/etebar build` fails to compile —
see «تله‌ها» پایین. No production server could be started, so nothing against port 4120
was ever exercised. `check.mjs` is written and ready; it has not been run successfully
end-to-end. `SmsSetting` was untouched (still the pre-run state: no row — see «seed»).

## ورود در dev

- همهٔ کاربرهای seed رمز `123456` دارند (`packages/core/database/prisma/etebar/seed.ts:25`).
- نقش‌ها با SQL، نه نام: `select email, phone, role from "User" where password is not null order by role limit 20;` —
  یک `SUPER_ADMIN` (`saeed@aatilis.ir`)، یک `ADMIN` (`seyed@tavonigas.ir`، بدون phone)، شش `PERSONNEL` (`09990000001..6`, `09153124175`).
- ورود با `Client.signIn('password', { identifier, password })` از `apps/etebar/scripts/e2e-phase-a/lib.mjs` — کوکی را به کانتکست Playwright با `page.context().addCookies(...)` منتقل کن تا مرورگر هم وارد باشد.

## selector های پایدار (از سورس خوانده شده، هنوز با مرورگر تأیید نشده)

- `[data-testid=sms-settings-form]`, `[data-testid=sms-api-key-input]` (type=password) — `apps/etebar/app/dashboard/settings/_components/sms-settings-form.tsx`.
- `[data-testid=sms-recipient-count]` **دوبار** در `app/dashboard/sms/new/page.tsx` ظاهر می‌شود: یکی در مرحلهٔ ۱ (کنار جدول، از `previewCount` ی API)، یکی در مرحلهٔ ۲ (از همان `resolvedCount`). هیچ‌کدام به `rowSelection` واکنش نمی‌دهند — ردیف ۵ کارت را زیر «تله‌ها» ببین.
- `[data-testid=sms-campaign-submit]`, `[data-testid=sms-campaign-detail]` — پایدار به نظر می‌رسند، تأیید زنده نشده.

## داده‌ی seed

- `SmsSetting` قبل از این ران: **بدون ردیف** (۰ سطر؛ یعنی فعلاً کاملاً روی env fallback است). اگر سشن بعدی ردیفی ساخت، باید دقیقاً به «بدون ردیف» برگرداند (`delete from "SmsSetting"`), نه یک ردیف خالی.
- `.env.local` اپ از قبل `ETEBAR_SMS_DEV_MODE=true` و یک `ETEBAR_SMS_API_KEY` placeholder دارد — کلید محیطی واقعی به بیرون نمی‌رود چون dev mode روشن است (card 02).
- `ETEBAR_SMS_ENC_KEY` در `.env.local` نبود؛ یک مقدار throwaway ۳۲+ بایتی base64 اضافه شد (گیت‌ایگنور است، در گیت نیست).
- ۷ `Personnel` با `status=ACTIVE`، ۶ تا با `mobile` پر — کافی برای فیلتر «سهامداران/وضعیت فعال».

## تله‌ها

- 🔴 **۱۴۰۵/۰۹/۰۵ (دوم) — `next start` روی ۴۱۲۰ بلافاصله exit 1 می‌کند، همهٔ ۸ ردیف را مسدود می‌کند.**
  `apps/etebar/public/fonts/fonts` یک symlink **تحت گیت** به مسیر مطلق
  `/home/saeed/projects/etebar/core/apps/etebar/public/fonts` است؛ `/home/saeed` با
  `drwx------` فقط برای saeed باز است (`namei -l` تأیید کرد) ⇒ `EACCES` و کرش فوری.
  این یک عیب مخزن است (symlink محلی ماشین کسی کامیت شده)، نه کد اپ و نه مسیر مالکیتی این
  کارت ⇒ ادیت نشد (هم «بدون ادیت سورس» هم «دست‌نزدن به خانهٔ saeed»). ران بعدی باید این را
  رفع‌شده ببیند، وگرنه دوباره مسدود می‌شود.
- 🔴 **۱۴۰۵/۰۹/۰۵ (اول) — `pnpm --filter @atlas/etebar build` شکست می‌خورد، همهٔ ۸ ردیف را مسدود می‌کند.**
  `apps/etebar/app/dashboard/sms/new/page.tsx` فایل `'use client'` است ولی `export const metadata = {...}` هم دارد
  (خط ۵۷) — Next.js این را ممنوع می‌کند («metadata must be resolved on the server»). مالک: کارت ۰۷ (قبلاً commit شده، `ec9c6a62`).
  این فایل خارج از مسیر مالکیتی کارت ۰۹ است؛ ادیت نشد. ران بعدی باید اول این را به مدیر گزارش/رفع‌شده ببیند.
- `apps/etebar/scripts/e2e-phase-a/lib.mjs` پورت پیش‌فرض `4100` دارد، نه `4120` — `BASE=http://localhost:4120` صریح بده.
- پکیج `@atlas/persian-text` روی این ماشین `dist/` نداشت (فقط symlink) ⇒ `pnpm --filter @atlas/etebar build` با «Module not found» شکست می‌خورد تا وقتی `pnpm --filter @atlas/persian-text build` دستی اجرا شود. این مال محیط است، نه کد — اگر دوباره دید، همین را بزن.
- `apps/etebar/lib/sms/resolve.ts` وقتی `SmsSetting.apiKey` نیست از `createAppSMSProvider('etebar')` (env) استفاده می‌کند — ردیف ۸ درست همین مسیر را امتحان می‌کند؛ لاگ `[SMS.IR Dev Mode]` باید در stdout سرور باشد، نه در پاسخ API.

## هشدار نادرست

- (هنوز چیزی ثبت نشده — این ران حتی به مرحلهٔ اجرای زنده نرسید.)

## فایل‌های flows

- `apps/etebar/scripts/sms/check.mjs` — نوشته شده، اجرا نشده (بالا را ببین).

## سابقهٔ موج‌ها

- ۱۴۰۵/۰۹/۰۵ (دوم) — wave 6 (card 09) re-run — **blocked**: build green now, but `next start`
  crashes (EACCES, saeed-home symlink). sha `a826d0f4` (HEAD at start of this run).
- ۱۴۰۵/۰۹/۰۵ (اول) — wave 6 (card 09) — **blocked**: build fails, 0/8 rows. sha `5390fc1a` (HEAD at start).
