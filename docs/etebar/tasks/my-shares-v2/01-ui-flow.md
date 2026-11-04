## کارت ۰۱ — دکمهٔ هوشمند، مرحلهٔ تأیید، اصلاح کد ملی

`agent:` impl-feature (الگو موجود است؛ چند حالت دکمه ولی تصمیم تجاری نیست) · `commit:` `feat(etebar): my-shares-v2 — ` · `اجرا:` host
⛔ پیش‌شرط: کارت ۰۰ سبز + کارت ۰۱ ی بستهٔ `credit-module-toggle` (هر دو `i18n/messages/*.json` را می‌نویسند).

`paths:`
- `apps/etebar/app/dashboard/my-shares/_components/share-plan-card.tsx` · `buy-shares-dialog.tsx`
- `apps/etebar/app/dashboard/my-shares/page.tsx` (فقط نوع `ShareData`، خط ۱۹-۴۳: `profileConfirmed`)
- `apps/etebar/app/dashboard/my-shares/complete-profile/page.tsx` · `_components/identity-verification-card.tsx`
- `apps/etebar/components/shared/identity-problems-banner.tsx`
- `apps/etebar/i18n/messages/fa.json` · `en.json` (کلیدهای `shares.*`، هر دو زبان)

`copy:` همان فایل‌ها — الگوی خودشان را دنبال کن؛ کامپوننت‌ها فقط از `@atlas/ui` (`Alert`, `Button`, `Checkbox` — سنجیده: `import { Checkbox } from '@atlas/ui'` در `app/(auth)/register/personnel/step-1/page.tsx:11`).

`must:`
- **دکمه** (`share-plan-card.tsx:94-101`): با `share.shareEligibility` و جدول PACK §۲: دلیل ∈ {`PROFILE_INCOMPLETE`, `IDENTITY_UNVERIFIED`, `IDENTITY_NEEDS_REVIEW`} ⇒ دکمه «تکمیل اطلاعات» = `<Button asChild><Link href="/dashboard/my-shares/complete-profile">` (همیشه فعال؛ `canBuy` (خط ۶۵) فقط روی «خرید سهام»)؛ وگرنه «خرید سهام». آلرت‌های خط ۱۲۹-۱۳۹ و ۱۴۱-۱۵۳ با دکمه تکراری نشوند.
- **مرحلهٔ تأیید** در `BuySharesDialog` (`buy-shares-dialog.tsx:32-43`): بالای فرم تعداد، خلاصهٔ اطلاعات عضو (نام، کد ملی، تاریخ تولد با `toJalali` از `@atlas/persian-date`، موبایل، آدرس…) از `GET /api/personnel/me`؛ اخطار ثابت (عیناً متن PACK §۲) در `Alert variant="warning"`؛ تیک «اطلاعات بالا را بررسی کرده و صحت آن را تأیید می‌کنم»؛ ادامه تا تیک نخورد غیرفعال. `onSubmit`: ابتدا `POST /api/shares/confirm-profile {accepted:true}` (حتی اگر `profileConfirmed` از قبل true است — ایده‌پوتنت)، سپس `POST /api/shares/purchase` ⇒ `window.location.href = paymentUrl` (همان خط ۴۳). خطای ۴۰۳ ⇒ `message` سرور نشان داده شود.
- **بنر** (`identity-problems-banner.tsx:47-48`): برای `NATIONAL_CODE_INVALID`، `IDENTITY_NOT_VERIFIED` و `IDENTITY_NOT_MATCHED` به‌جای `<span>` متنی، `Button variant="outline" asChild` با لینک `/dashboard/my-shares/complete-profile` (همان الگوی خط ۴۴-۴۶). متن‌ها راهنما بمانند.
- **اصلاح کد ملی** (`complete-profile/page.tsx:199` ورودی `disabled`؛ `identity-verification-card.tsx:21-56`): وقتی `profile.nationalCodeLocked === false` ورودی کد ملی در `IdentityVerificationCard` قابل‌ویرایش باشد و مقدارش به `POST /api/personnel/me/identity/verify` برود (همان بدنهٔ فعلی، خط ۳۹)؛ `true` ⇒ `disabled` + راهنمای «برای تغییر با مدیر تماس بگیرید». موفقیت ⇒ `onVerified` (reload). `canVerify` (خط ۵۶) بی‌تغییر.
- پس از ذخیرهٔ فرم پروفایل (`handleSubmit`) اگر پروفایل کامل و احراز شده بود، `router.push('/dashboard/my-shares')` تا جریان واحد باشد؛ پیام راهنما «اکنون می‌توانید خرید و تأیید نهایی را انجام دهید». کلیدهای i18n در `shares.*` و **هر دو** زبان.
- `AGENTS.md`: بدون `style={{}}`، رنگ ثابت، `pl/pr` (به‌جایش `ps/pe`).

`acceptance:` (host، بی مرورگر)
1. `cd apps/etebar && npx tsc --noEmit` ⇒ ۰ خطا · `pnpm --filter @atlas/etebar lint` ⇒ بی خطا روی فایل‌های لمس‌شده.
2. `grep -n "تأخیر خواهد افتاد" apps/etebar/i18n/messages/fa.json` ⇒ دقیقاً متن PACK §۲؛ `en.json` معادل دارد؛ `node -e "JSON.parse(require('fs').readFileSync('apps/etebar/i18n/messages/fa.json','utf8'));JSON.parse(require('fs').readFileSync('apps/etebar/i18n/messages/en.json','utf8'))"` ⇒ بی خطا.
3. `grep -c "confirm-profile" apps/etebar/app/dashboard/my-shares/_components/buy-shares-dialog.tsx` ⇒ `1`؛ `grep -n "nationalCodeLocked" apps/etebar/app/dashboard/my-shares/complete-profile/_components/identity-verification-card.tsx apps/etebar/app/dashboard/my-shares/complete-profile/page.tsx` ⇒ حداقل یک تطبیق.
