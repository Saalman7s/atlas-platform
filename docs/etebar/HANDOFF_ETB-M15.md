# HANDOFF — ETB-M15: deploy نهم انجام شد؛ احراز اجباری و اعضای جدید روی main، منتظر deploy دهم (۱۴۰۵/۰۸/۱۷)

> production روی `ec68ed76` (deploy نهم). main جلوتر است با ۷ کامیت etebar (پایین). push نشد.
> دسترسی: `ssh -F <cfg> tav` — cfg: `~/.claude/jobs/66438afd/tmp/ssh.cfg` (= HANDOFF_ETB-M11). الگوی deploy: همین سند + HANDOFF_ETB-M14.

## انجام شد
| کار | وضع |
|---|---|
| آروان 504/403 | **بسته** — سعید: از لپ‌تاپ خودش (وایرگارد) بود، برای بقیه سالم |
| پیامک SHARE_PAID | سعید: فعلاً لازم نیست |
| خرید AWAITING_APPROVAL | سعید: مدیر تعاونی خودش تأیید می‌کند — خارج از دامنه |
| favicon | deploy نهم (`2e53ac3a..641911f0`، از `media/app/tavonigas.png`) |
| cache فیش PAID | deploy نهم (`47e0abbd`, `6f76dd86`)؛ MinIO bucket `etebar-receipts`؛ prod: MISS 3.4s ⇒ HIT 12ms؛ هدر `X-Receipt-Cache` |
| ذخیره‌ی پرسنل (کد ملی/موبایل نرمال، سینک User.phone در PUT، P2002 ⇒ ۴۰۹ فارسی، verify با کد بی‌صفر) | deploy نهم (`ec68ed76`) |
| داده‌ی prod (تأیید سعید) | بکاپ `/opt/atlas-stack/backup/etebar-data-14050817/etebar-data-pre-etbm15-04-20261107T0937Z.dump`؛ SQL اجراشده و برگشت: `etebar-fix-14050817-executed.sql` / `etebar-rollback-14050817.sql` همان پوشه. هادی ساعی ⇒ رکورد ۱۰سهمی (عضویت ۱۷۲)؛ استکی/مکعبی lpad؛ مومنی ادغام (رکورد ۹رقمی soft-delete)؛ ۹ موبایل بی‌صفر + ۱ ارقام فارسی |
| deploy نهم | `ec68ed76`؛ بکاپ `/opt/atlas-stack/backup/etebar-deploy-14050817/etebar_db-pre-etbm15-20261107.dump`؛ rollback: `docker tag atlas/etebar:rollback-14050817 atlas/etebar:local` + `cd /opt/atlas-stack && sudo -n docker compose up -d --no-build --no-deps --force-recreate etebar`؛ دود سبز |

ریشه‌ها (سنجیده): خطای Unique `(organizationId, mobile)` = تلاش مدیر برای یکی‌کردن رکورد تکراری هادی. «در لیست نیستید» برای پرسنل دستی = کد ملی ۹رقمی ذخیره‌شده. مجید دهقان‌زاده: داده سالم، identify ⇒ exists؛ احتمالاً قفل MOBILE_MISMATCH بود — **سعید از خودش می‌پرسد؛ اگر هنوز نمی‌تواند، متن خطا را بگیر.**

## روی main، deploy نشده (deploy دهم — فقط با تأیید سعید)
- `a69585c5` `b947a192` `78e7740f` — ارقام لاتین در همه‌ی فرم‌ها (helper `apps/etebar/lib/input-normalizers.ts`) + preprocess سرور.
- `f82b1d8d` `75b6e116` `069d028f` — `registrationApprovalStatus=APPROVED` از گیت رُستر خرید سهام معاف (`lib/personnel/share-eligibility.ts`)؛ ساخت مدیر (POST/bulk-import) ⇒ `LISTED` + `APPROVED`. ⚠️ `as any` به‌خاطر client کهنه‌ی dev — بعد از `pnpm --filter @atlas/database db:generate:etebar` روی dev پاکش کن (کارت chore).
- `ddb2fa5b` — موبایل رُستر فقط پیش‌پر: قفل MOBILE_MISMATCH/ALREADY_REGISTERED در verify باز شد، شاهکار+ثبت احوال تصمیم می‌گیرند؛ انتقال خودکار حساب به موبایل تازه (همان User)؛ `lib/identity/mobile-conflict.ts` (موبایل تأییدنشده‌ی رکورد دیگر پاک، تأییدشده ⇒ ۴۰۹)؛ باگ حذف ارقام فارسی با `\D` اصلاح. ستون registry خام تازه لازم نشد (زحل فقط first/last/father_name می‌دهد که از قبل خام ذخیره می‌شوند) ⇒ کار «فیلدهای ثبت احوال خام» = تمام.

## باز — کار جانشین به ترتیب
1. **کارت (impl-build): گیت احراز اجباری پس از ورود** — تصمیم سعید: هر PERSONNEL بی احراز معتبر (`isMobileCurrent` + identityVerifiedAt) بعد از ورود فقط به `/dashboard/my-shares/complete-profile` و خروج دسترسی دارد؛ نقش‌های مدیریتی مستثنا؛ پرسنلی که مدیر دستی ساخته هم شامل است. طرح کارگر: هدر pathname در `apps/etebar/proxy.ts` + redirect در `app/dashboard/layout.tsx`. هم‌زمان پیام `SERVICE_UNAVAILABLE` در `lib/identity/messages.ts` = «سرویس احراز در دسترس نیست، بعداً تلاش کنید» (خطای زحل ⇒ بسته، بی دور زدن — تصمیم سعید).
2. **chore:** regenerate client dev و حذف `as any` در route های personnel.
3. **impl-tester** روی dev ی etebar: ثبت‌نام با موبایل ≠ رُستر، انتقال حساب، عضو خارج از فهرست ⇒ تأیید مدیر ⇒ خرید، گیت اجباری، ارقام فارسی در فرم‌ها.
4. **deploy دهم** با تأیید سعید (الگوی deploy نهم؛ migration ندارد مگر کارت ۱ بسازد). همراهش، با همان بکاپ:
   - SQL پرسنل دستی موجود: `UPDATE "Personnel" SET "registrationApprovalStatus"='APPROVED' WHERE "deletedAt" IS NULL AND "selfRegisteredOffRoster"=false AND "rosterImportId" IS NULL AND "registrationApprovalStatus"='NONE';` — پیش از اجرا بسنج اولین import رُستر قبل از وجود ستون `rosterImportId` نبوده (تاریخ اولین RosterImport در برابر Personnel.createdAt).
   - تنظیم `registration.allowOffRoster=true` (offRosterApproval=ADMIN بماند) — **تصمیم سعید: ثبت‌نام اعضای جدید با تأیید مدیر باز شود، فقط بعد از deploy کد**. بعد به سعید بگو اعضای جدید می‌توانند بیایند.
5. داده‌ی دستی برای سعید (در پنل): رضا جمالی کد ملی ۱۱رقمی؛ دو موبایل یک‌رقم‌کم (…3790، …6004)؛ سه نفر با تلفن ثابت به‌جای موبایل — اگر خواست نام‌ها را با SELECT درآور.

## خارج از دامنه / یادداشت
- کارگرها در این نشست چند بار به سقف نوبت خوردند (impl-feature ~۹۰–۱۰۰ ابزار)؛ کارت‌های survey+edit را بشکن یا فهرست دقیق بده.
- prod: `ETEBAR_KYC_PROVIDER=zohal`؛ IdentityCheck ی MOBILE_OWNERSHIP: ۱۳۶ MATCHED، ۱۴۶ PROVIDER_ERROR — نرخ خطای زحل بالاست؛ با گیت اجباری + «بسته در خطا» کاربران گیر می‌کنند ⇒ پیش از deploy دهم سلامت زحل را بسنج و به سعید بگو.
