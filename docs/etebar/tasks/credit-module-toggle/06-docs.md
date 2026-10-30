## کارت ۰۶ — سند «سامانه اعتبار: کلید فعال/غیرفعال»

`agent:` impl-feature · `commit:` `docs(etebar):`
`paths:`
- `docs/etebar/features/CREDIT_MODULE.md` (تازه)
- `docs/etebar/tasks/IMPLEMENTATION_MAP.md` (چند خط، زیر بخش‌های موجود)
- `docs/etebar/ROADMAP.md` (یک ردیف)

> ⛔ **پیش‌شرط:** کارت ۰۵ سبز. سندی که از رفتار سبزنشده حرف بزند، بدتر از سند نبودن است.

`copy:` شکل سند از `docs/etebar/features/SHAREHOLDER_REGISTER.md` (بخش‌های شماره‌دار، جدول
وضعیت‌ها، ارجاع به مسیر کد با شماره‌خط). ردیف‌های `IMPLEMENTATION_MAP.md` به سبک ردیف‌های
موجود همان فایل (خط ۱۰۹ نمونهٔ ردیف تنظیمات است).

`spec:` `PACK.md` §۲ (تصمیم‌ها) · §۳ (دامنه) · §۴ (ماشین حالت) · §۷ (قرارداد) · §۱۰ (سؤال‌های باز)

`must:`
- `CREDIT_MODULE.md` **کوتاه** (≤ ۱۲۰ خط) و شامل:
  ۱. کلید `creditModule.enabled` (پیش‌فرض `false`) و اینکه چرا پیش‌فرض خاموش است.
  ۲. **قاعدهٔ نقش:** غیرفعال ⇒ فقط `SUPER_ADMIN` می‌بیند و استفاده می‌کند (تصمیم سعید
     ۱۴۰۵/۰۸/۰۹) — با ارجاع به `lib/credit-module/rules.ts`.
  ۳. جدول دامنهٔ قفل: شش سگمنت + صفحه‌هایشان، و **فهرست صریح چیزهایی که قفل نمی‌شوند** و دلیلش.
  ۴. سه نقطهٔ اعمال: `layout.tsx` ی سگمنت · سایدبار (`creditModule: true` روی آیتم منو) ·
     API (`CREDIT_MODULE_DISABLED` / ۴۰۳).
  ۵. جدول ماشین حالت دکمهٔ هیرو (§۴) و اینکه هیچ عددی به کلاینت نمی‌رود.
  ۶. یک بخش «تله‌هایی که واقعاً خوردیم»: (الف) بی ترجمهٔ `atlasUi.comingSoon`، متن
     **انگلیسی** دیده می‌شود و typecheck هم نمی‌گیردش؛ (ب) این شش سگمنت هیچ گیت نقش سمت
     سرور نداشتند، پس `layout.tsx` تنها گیت صفحه‌ای‌شان است؛ (پ) گیت API باید **بالاتر** از
     گیت نقش موجود بنشیند وگرنه کد خطا هرگز دیده نمی‌شود.
  ۷. **کار بعدی:** صفحه‌های اعتبار عضومحور وجود ندارند (سؤال باز ۳) ⇒ پیش از روشن‌کردن کلید،
     یک فاز جدا لازم است.
- ارجاع به `docs/core/COMING_SOON.md` به‌عنوان مرجع سیستم «به‌زودی» — تکرار محتوای آن سند
  **ممنوع** (پیوند بده).
- `IMPLEMENTATION_MAP.md`: خط‌های تازه برای `lib/credit-module/**` و شش `layout.tsx` و تب تازهٔ
  تنظیمات، تا کسی دوباره نسازدشان. ردیف خط ۱۰۹ (گروه‌های تنظیمات) گروه تازه را هم نام ببرد.
- `ROADMAP.md`: یک ردیف «کلید سامانه اعتبار (ETB-M7)» با وضعیت انجام‌شده + یک ردیف «صفحه‌های
  اعتبار عضومحور» با وضعیت برنامه‌ریزی‌نشده و ارجاع به سؤال باز ۳.
- سؤال‌های باز `PACK.md` §۱۰ که تا آن لحظه **پاسخ نگرفته‌اند** عیناً در سند با برچسب «باز» نقل
  شوند — نه با فرض پاسخ، نه با پاسخ حدسی.
- هیچ فایل سورسی لمس نشود.

`test:` host
```bash
cd /home/tech01/projects/atlas-platform/.claude/worktrees/etb-m7
wc -l docs/etebar/features/CREDIT_MODULE.md
grep -c "creditModule.enabled" docs/etebar/features/CREDIT_MODULE.md
grep -n "CREDIT_MODULE\|credit-module" docs/etebar/tasks/IMPLEMENTATION_MAP.md docs/etebar/ROADMAP.md
grep -n "COMING_SOON" docs/etebar/features/CREDIT_MODULE.md
git status --short
```
`pass:` سند وجود دارد و ≤ ۱۲۰ خط است؛ `creditModule.enabled` حداقل یک بار و `COMING_SOON`
حداقل یک بار در آن آمده؛ هر دو فایل دیگر حداقل یک ارجاع تازه دارند؛ `git status --short` هیچ
فایلی خارج از این سه مسیر نشان نمی‌دهد.
