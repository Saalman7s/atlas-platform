## کارت ۰۰ — ستون تأیید + دروازهٔ سرور

`agent:` impl-build (schema + migration + دروازهٔ پرداخت؛ اشتباه گران است) · `commit:` `feat(etebar): my-shares-v2 — ` · `اجرا:` host

`paths:`
- `packages/core/database/prisma/etebar/schema.prisma` (+ کپی `apps/etebar/prisma/schema.prisma`، همان تغییر)
- `packages/core/database/prisma/etebar/migrations/<ts>_add_profile_confirmation/migration.sql` (تازه)
- `apps/etebar/lib/personnel/profile-confirmation.ts` + `.spec.ts` (تازه)
- `apps/etebar/lib/personnel/share-eligibility.ts` · `share-eligibility-messages.ts` · `share-eligibility.spec.ts` (تازه)
- `apps/etebar/app/api/shares/confirm-profile/route.ts` (تازه) · `app/api/shares/purchase/route.ts` · `app/api/shares/me/route.ts`
- `apps/etebar/app/api/personnel/me/route.ts` · `app/api/personnel/[id]/route.ts` · `app/api/personnel/me/identity/verify/route.ts`

`copy:`
- الگوی ماشین‌حساب snapshot: `apps/etebar/lib/identity/status.ts:22-36` (تابع خالص + spec کنار: `status.spec.ts`).
- migration افزایشی: `packages/core/database/prisma/etebar/migrations/20261030120000_add_registration_approval/` (ساختار `migration.sql`).
- route عضو: `apps/etebar/app/api/personnel/me/identity/verify/route.ts:21-37` (`requireSession` + یافتن Personnel با `phone`/`email`).

`must:`
- **schema (هر دو نسخه، کنار `identityReviewNote` ~خط ۳۷۵):** `profileConfirmedAt DateTime?` و `profileConfirmedHash String?`؛ additive، بدون default. Prisma ۷: `pnpm --filter @atlas/database db:generate:etebar` (از `--config` استفاده می‌کند؛ `--schema` نه) و `db:push:etebar` برای dev. migration دستی `ALTER TABLE "Personnel" ADD COLUMN …` (۲ ستون nullable).
- `computeProfileHash(p)`: sha256 (`node:crypto`) روی JSON پایدار (کلیدهای مرتب) از `firstName, lastName` + همهٔ کلیدهای `PROFILE_REQUIRED_FIELDS` (`lib/utils/personnel-profile.ts:8-21`)؛ `birthDate` با `toJalaliBirthDate` (`@atlas/kyc/utils`) نرمال شود؛ رشتهٔ خالی = `null`. `isProfileConfirmed(p)` = `profileConfirmedAt != null && profileConfirmedHash === computeProfileHash(p)`.
- `getShareEligibility` (`share-eligibility.ts:29-47`): ترتیب و قاعدهٔ PACK §۱.۳ و §۱.۴؛ `identityMode` دیگر جلوی احراز را نمی‌گیرد (`NEEDS_REVIEW` + `isIdentityCurrent && isMobileCurrent` همیشه)؛ `PROFILE_NOT_CONFIRMED` آخر. `isProfileComplete` را **فقط صدا بزن**. پیام فارسی راهنما برای دلیل تازه در `share-eligibility-messages.ts` (switch کامل بماند؛ TS خطا می‌دهد اگر نماند). نوع `ShareEligibilityPersonnel` ستون‌های تازه را بگیرد.
- `POST /api/shares/confirm-profile`: `requireSession` ← Personnel خود کاربر (همان `OR phone/email`) ← بدنه `{ accepted: true }` (zod؛ `false` ⇒ ۴۲۲) ← پیش‌نیاز: `getShareEligibility` با `reason` غیر از `PROFILE_NOT_CONFIRMED` ⇒ ۴۰۳ `{success:false,error:<reason>,message}` ← `update` دو ستون (`new Date()` و `computeProfileHash`). هیچ مسیر دیگری این دو ستون را **پر** نکند (`grep -rn profileConfirmed apps/etebar` فقط این route + پاک‌کننده‌ها + خواننده‌ها).
- `purchase/route.ts`: فراخوانی `getShareEligibility` موجود (خط ۶۰، رد در ۱۰۷-۱۱۶) همین حالا دلیل تازه را ۴۰۳ می‌کند — فقط تأیید کن که `shareEligibilityMessage` پیام می‌آورد؛ منطق دوم ننویس. استعلام خودکار `PROVIDER_ERROR` (خط ۶۲-۱۰۵) دست نخورد.
- `shares/me/route.ts` (~خط ۶۳): `profileConfirmed: isProfileConfirmed(personnel)`. `personnel/me/route.ts` (GET، ~خط ۴۱): `nationalCodeLocked: isIdentityCurrent(personnel)`.
- ابطال صریح: `personnel/me/route.ts:161` (`PATCH`)، `personnel/[id]/route.ts:85` (`PUT`) و `:174` (`PATCH`، داخل `updateData`) ⇒ `profileConfirmedAt: null`.
- قفل کد ملی: در `personnel/me/identity/verify/route.ts` بعد از parse (خط ~۳۷): اگر `isIdentityCurrent(personnel)` و `normalizeNationalCode(nationalCode) !== personnel.identityVerifiedNationalCode` ⇒ `jsonError('کد ملی احرازشده را فقط مدیر می‌تواند تغییر دهد', 409)`.
- تست: `profile-confirmation.spec.ts` — hash مستقل از ترتیب کلید؛ `birthDate` به‌شکل `Date` و رشتهٔ هم‌روز یکسان؛ تغییر هر فیلد ⇒ `isProfileConfirmed` false؛ `profileConfirmedAt: null` ⇒ false. `share-eligibility.spec.ts` (mock `@/lib/identity/settings`): ترتیب دلایل، و اینکه `identityMode='off'` دیگر احراز را دور نمی‌زند.

`acceptance:` (همه host، بی مرورگر)
1. `cd apps/etebar && npx tsc --noEmit` ⇒ ۰ خطا · `pnpm --filter @atlas/etebar test -- profile-confirmation share-eligibility` ⇒ سبز.
2. SQL (`psql postgresql://atlas:atlas@localhost:15432/etebar_db`): `\d "Personnel"` دو ستون را نشان دهد؛ `SELECT count(*) FROM "Personnel" WHERE "profileConfirmedAt" IS NOT NULL` ⇒ `0` پس از migration روی داده‌ی موجود.
3. curl بی کوکی: `curl -s -o /dev/null -w '%{http_code}' -X POST localhost:4100/api/shares/confirm-profile` ⇒ `401`. با کوکی عضو آزمایشی (اگر به‌دست‌آوردنی نبود فقط گزارش کن): عضو کامل+احرازشده ⇒ `POST /api/shares/purchase` پیش از confirm ⇒ ۴۰۳ `PROFILE_NOT_CONFIRMED`؛ پس از confirm ⇒ ۲۰۰ با `paymentUrl`؛ `PATCH /api/personnel/me` سپس purchase ⇒ دوباره ۴۰۳.
