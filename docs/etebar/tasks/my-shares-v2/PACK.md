# سهام من v2 — تکمیل، تأیید عضو و دروازهٔ پرداخت

spec: [`BRIEF.md`](./BRIEF.md) (پاسخ‌های قطعی سعید در انتهای آن) · قواعد مخزن: `AGENTS.md` ریشه (Prisma ۷) · مدیر: ETB-M8
worktree: `/home/tech01/projects/atlas-platform/.claude/worktrees/etb-m7` — شاخه `etebar/etb-m7`.
> ⚠️ کارت‌ها فارسی و `NN-*.md`‌اند (انحراف آگاهانه از `IMPLEMENTATION_MANAGEMENT.md` §۴-۰، مثل بسته‌های قبلی).
> 🔴 **مرورگر ممنوع** در همهٔ کارت‌ها (بودجهٔ توکن، سعید ۱۴۰۵/۰۸/۰۹) — پذیرش = `tsc`، vitest، curl/API، SQL. یک تست مرورگری یکپارچه **بعد** از این بسته و بیرون از آن انجام می‌شود.

## ۱. تصمیم‌ها (کارت‌ها عوضشان نمی‌کنند)

۱. **یک ستون تازه + یک اثر انگشت**: `Personnel.profileConfirmedAt DateTime?` و `Personnel.profileConfirmedHash String?`.
   فقط `POST /api/shares/confirm-profile` (عمل خود عضو) آن‌ها را پر می‌کند. هیچ مسیر ورود/اکسل/seed/مدیر پرشان نمی‌کند ⇒ داده‌ی واردشده از فایل سهامداران = «تأییدنشده».
۲. **ابطال دوگانه** (مثل الگوی snapshot هویت، `lib/identity/status.ts:1-6`): (الف) تأیید فقط وقتی معتبر است که `profileConfirmedAt != null` **و** `profileConfirmedHash === computeProfileHash(personnel)`؛ هر مسیری (از ~۲۰ نقطهٔ `personnel.update`) که فیلدی را عوض کند خودبه‌خود باطلش می‌کند. (ب) سه مسیر ویرایش صریح (`PATCH /api/personnel/me` خط ۱۶۱، `PUT` خط ۸۵ و `PATCH` خط ۱۷۴ در `personnel/[id]/route.ts`) علاوه بر آن `profileConfirmedAt: null` می‌نویسند — تا «ویرایش و برگرداندن به مقدار قبلی» هم تأیید را بپراند. ⚠️ **پیش‌فرض مدیر** (محافظه‌کارانه‌ترین تعبیر «هر ویرایش ⇒ تأیید دوباره»).
۳. **دروازهٔ سرور = `getShareEligibility`** (`lib/personnel/share-eligibility.ts:29`) — همان یک منبع برای `POST /api/shares/purchase` (خط ۶۰ و ۱۰۷)، `GET /api/shares/me` (خط ۴۲) و UI. دلیل تازه: `PROFILE_NOT_CONFIRMED`. ترتیب: roster ← `PROFILE_INCOMPLETE` ← احراز ← `PROFILE_NOT_CONFIRMED`.
۴. **احراز کامل زحل برای خرید همیشه الزامی است**: `NEEDS_REVIEW` ⇒ رد؛ و `isIdentityCurrent && isMobileCurrent` (`lib/identity/status.ts:22,30`) **صرف‌نظر از** `identity_mode_share_purchase` (امروز در `off` رد نمی‌شد، `share-eligibility.ts:38-44`). ⚠️ **پیش‌فرض مدیر** — نقل سعید: «فقط و فقط پس از … احراز کامل زحل».
۵. **«کامل بودن پروفایل» = همان `isProfileComplete`** (`lib/utils/personnel-profile.ts:37`) — بازنویسی ممنوع.
۶. **اصلاح کد ملی** (پاسخ ۲ سعید): فقط وقتی `!isIdentityCurrent(personnel)`؛ از مسیر موجود `POST /api/personnel/me/identity/verify` (استعلام آنی زحل؛ `nationalCode` را هم ذخیره می‌کند: `lib/identity/apply-verification.ts:42-50`). کد ملی احرازشده ⇒ سرور ۴۰۹ (فقط مدیر). امروز `PATCH /api/personnel/me` کد ملی را نمی‌پذیرد و ورودی صفحه `disabled` است (`complete-profile/page.tsx:199`) — علت «دکمهٔ نوار کار نمی‌کند»: بنر برای `NATIONAL_CODE_INVALID` فقط یک `<span>` متنی دارد (`components/shared/identity-problems-banner.tsx:47-48`).
۷. **مرحلهٔ تأیید عضو** = داخل `BuySharesDialog`، همان لحظه: خلاصه + تیک + اخطار ثابت ⇒ `confirm-profile` ⇒ `purchase` ⇒ درگاه. صف بررسی پیش از پرداخت **نیست**.
۸. لحن: راهنما، نه سرزنش («فاز منفی نداشته باشیم»).

## ۲. قرارداد مشترک

| نام | مقدار |
|---|---|
| ستون‌ها | `profileConfirmedAt`, `profileConfirmedHash` |
| تابع‌ها (`lib/personnel/profile-confirmation.ts`) | `computeProfileHash(p): string` · `isProfileConfirmed(p): boolean` |
| دلیل رد | `ShareEligibilityReason` += `'PROFILE_NOT_CONFIRMED'` |
| API | `POST /api/shares/confirm-profile` ← بدنه `{accepted:true}` → `{success:true,data:{profileConfirmedAt}}` · ۴۰۳ با `error: <ShareEligibilityReason>` وقتی پیش‌نیاز کم است |
| فیلد تازه در `GET /api/shares/me` | `profileConfirmed: boolean` |
| فیلد تازه در `GET /api/personnel/me` | `nationalCodeLocked: boolean` (= `isIdentityCurrent`) |
| اخطار ثابت (عیناً) | «در صورت صحیح نبودن اطلاعات شما، فرایند سهامدار شدن شما تا دور بعدی افزایش سرمایه تعاونی تأخیر خواهد افتاد.» |
| برچسب دکمه (`share-plan-card.tsx:94-101`) | `PROFILE_INCOMPLETE`/`IDENTITY_UNVERIFIED`/`IDENTITY_NEEDS_REVIEW` ⇒ «تکمیل اطلاعات» (لینک `/dashboard/my-shares/complete-profile`) · بقیه ⇒ «خرید سهام» |

## ۳. فهرست کارت‌ها

| # | موج | مسیرها | agent | اندازه | وضعیت | کامیت |
|---|---|---|---|---|---|---|
| [۰۰](./00-schema-and-gate.md) | ۱ | schema (دو نسخه) + migration + `lib/personnel/profile-confirmation*` + `lib/personnel/share-eligibility*` + routeهای `shares/confirm-profile`، `shares/purchase`، `shares/me`، `personnel/me`، `personnel/[id]`، `personnel/me/identity/verify` | impl-build | بزرگ | ✅ | `3b795f62` |
| [۰۱](./01-ui-flow.md) | ۲ (بعد از ۰۰) | `app/dashboard/my-shares/**` + `components/shared/identity-problems-banner.tsx` + `i18n/messages/{fa,en}.json` | impl-feature | متوسط | ✅ | `d3624e6a` |
| [۰۲](./02-docs.md) | ۲ (موازی با ۰۱) | `docs/etebar/**` (نقشه، CHANGELOG) | impl-chore | کوچک | ✅ | `ae407d33` |

مسیرها دوبه‌دو جدا هستند. کارت ۰۱ فقط `lib/**` و `app/api/**` را **می‌خواند**. `i18n/messages/{fa,en}.json` را `credit-module-toggle` کارت ۰۱ هم می‌نویسد ⇒ کارت ۰۱ این بسته بعد از سبز شدن آن کارت.

## ۴. سؤال‌های باز (⚠️ پیش‌فرض مدیر — در گزارش ثبت شده)
- ابطال با ویرایش صریح، حتی با مقدار یکسان (§۱.۲).
- احراز زحل برای خرید مستقل از `identity_mode_share_purchase` (§۱.۴).
- ادمین هم از همین دروازه رد می‌شود؛ خرید به‌جای عضو وجود ندارد (`purchase/route.ts:49-58` فقط رکورد خود کاربر را می‌خواند).
