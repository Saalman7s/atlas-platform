# آرشیو دفترچهٔ تست مرورگری — ETB-M28 (SMS)

بخش‌های قدیمی که از `BROWSER_NOTEBOOK.md` برای نگه‌داشتن آن زیر ۸KB به اینجا منتقل شده‌اند؛ عیناً، بدون خلاصه‌سازی.

## نتیجهٔ ران ۱۴۰۵/۰۹/۰۵ (سوم) — کامل اجرا شد، ۹/۱۱ چک (شامل ۰-پیش‌شرط‌ها) سبز

build/`next start` روی ۴۱۲۰ این بار بدون مشکل بالا آمدند (symlink رفع‌شده در `542e5bf1`
تأیید شد). `check.mjs` کامل اجرا شد؛ نتیجهٔ هر ۸ ردیف کارت:

| # | نتیجه | شاهد |
|---|---|---|
| ۱ | PASS | `sms-settings-form` بعد از کلیک تب `settings-tab-sms` ظاهر شد |
| ۲ | PASS | `type=password value.len=0`، بدون `encv1:` در HTML |
| ۳ | PASS | `lineNumber round-trip=true` + بج «کلید ثبت شده است» بدون مقدار کلید |
| ۴ | **FAIL واقعی** | `GET /dashboard/sms` با کوکی PERSONNEL → `200` + بدنهٔ واقعی صفحهٔ کمپین‌ها (نه ۳۰۲/۴۰۳) |
| ۵ | **FAIL واقعی** | `sms-recipient-count` قبل/بعد از آنتیک کردن یک ردیف: `۶ نفر` / `۶ نفر` (بدون تغییر) |
| ۶ | PASS | `status=DONE sent=5 dryRunRows=5` |
| ۷ | PASS | جدول گیرنده + موبایل ماسک‌شده در DOM اولیه |
| ۸ | PASS | `{"success":true,...}` + لاگ سرور `[sms][dev] OTP for 09153124175: 545394` |

**ردیف ۴ — گپ امنیتی واقعی.** `app/dashboard/sms/page.tsx`, `sms/new/page.tsx`,
`sms/[id]/page.tsx` هیچ‌کدام چک نقش ندارند (برخلاف `dashboard/users/page.tsx` که
`role!=='SUPER_ADMIN'` را ریدایرکت می‌کند و `settings/page.tsx` که `allowedRoles` دارد).
PERSONNEL صفحهٔ کمپین‌ها را کامل می‌بیند. مال کارت ۰۹ نیست — ادیت نشد، فقط گزارش.
(نکته: این نتیجه بعداً در ران چهارم اصلاح شد — چک با status خام کاذب بود، رمز PERSONNEL
غلط بود؛ با رمز درست و خوانش بدنهٔ NEXT_REDIRECT معلوم شد گارد واقعاً کار می‌کند.)

**ردیف ۵ — رفتار واقعی UI، نه باگ تست.** `sms-recipient-count` همیشه تعداد «گیرندگانِ
منطبق با فیلتر» است، نه تعداد «تیک‌خورده» — تیک/آنتیک چک‌باکس روی عدد اثر ندارد. طبق کارت
۰۹ («browser-only — selection is client state») این دقیقاً همان رفتاری است که باید فرق کند؛
فرق نمی‌کند ⇒ FAIL واقعی، مال کارت ۰۹ نیست.

**پیش‌شرط جانبی برای ردیف ۴:** کاربرهای PERSONNEL سیدشده (`personnel-*@placeholder.etebar`)
رمز `123456` ندارند (از `register/route.ts` با رمز دلخواه کاربر ساخته می‌شوند، نه از
`seed.ts`). رمز یکی موقتاً با هش bcrypt تازه برای تست عوض و در پایان به هش اصلی
(`$2b$12$mZrKfPTyro1wrDg8J0fbB.NBjOf3Ulz9y5DwpfJHKSvH3oUlfV3Ai`) برگردانده شد.

**پاکسازی پایان ران:** `SmsSetting` (که برای تست ردیف ۳ ساخته شده بود) کامل حذف شد
(`delete from "SmsSetting"`) تا به حالت اصلی «بدون ردیف» برگردد؛ `NEXTAUTH_URL` در
`.env.local` به `4100` برگشت؛ pid سرور own (`next-server`, نه فرزند `next start` خودش) با
`kill` بسته شد، پورت ۴۱۲۰ آزاد تأیید شد؛ هیچ کمپین `ETB-M28 test%` باقی نماند.
