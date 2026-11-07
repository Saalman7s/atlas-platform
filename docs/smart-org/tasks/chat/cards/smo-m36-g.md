## Card SMO-M36/G — انیمیشن‌ها (سعید ۰۸/۱۸)
agent: impl-metronic · روی main؛ اول `git merge-base --is-ancestor c00701ef HEAD`. فقط `git add <مسیرهای خودت>`. مالک: `apps/smart-org/app/dashboard/chat/**`، `apps/smart-org/components/layouts/sidebar/**`. test: فقط tsc. کتابخانه‌ی تازه نیاور؛ transition های Tailwind/`tw-animate-css` ی موجود (همان که Metronic دارد) و CSS. `prefers-reduced-motion` ⇒ بی انیمیشن.
۱. **باز و بسته شدن سایدبارها:** سایدبار «مدیرهای هوشمند» و نوار کناری چت (side-panel) با transition ی عرض/translate نرم (~۲۰۰ms)، بی پرش محتوا.
۲. **پیام تازه:** فقط اگر کاربر در پایین رشته بود (نزدیک ته، همان منطق اسکرول موجود): حباب تازه با انیمیشن ورود (fade + slide کوتاه) و متن پیام دستیار با افکت typing (آشکار شدن تدریجی کلمه‌به‌کلمه، سقف ~۱.۵ ثانیه برای هر پیام، markdown بعد از پایان کامل رندر شود یا تدریجی روی متن خام و بعد markdown). هم‌زمان اسکرول نرم به **ابتدای** همان پیام (نه ته آن). اگر کاربر بالاتر بود: نه انیمیشن typing، نه اسکرول (رفتار امروز: نشانگر پیام تازه اگر هست).
۳. پیام‌های تاریخچه، بارگذاری اول و بارگذاری قدیمی‌ترها هرگز انیمیشن نگیرند.
commit: `feat(chat): sidebar transitions and typing reveal for new messages at bottom (SMO-M36/G)`
