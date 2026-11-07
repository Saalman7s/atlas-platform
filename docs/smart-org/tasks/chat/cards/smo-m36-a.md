## Card SMO-M36/A — چت: مقایسه با Metronic 9.5.0 و کپی قالب AI Chat (رشته، حباب، سرصفحه)
agent: impl-metronic (Opus) · اول در worktree `git merge main` و `git merge-base --is-ancestor 7f6853b6 HEAD`.
اول بخوان: `docs/core/AGENT_TEMPLATE.md` (همه‌ی حساسیت‌ها) و `vendor/metronic/VENDOR_NOTES.md`.

مرجع: `vendor/metronic/metronic-tailwind-react-concepts/app/ai/{chat/page.tsx,layout.tsx,components/chat-messages.tsx,components/chat-message.tsx}` و `components/layouts/ai/`.
مالک: `apps/smart-org/app/dashboard/chat/components/{message-thread,message-bubble,session-chat,workspace-shell,chat-workspace}.tsx` و فایل‌های خالص کنارشان؛ `components/ui/*` ی smart-org فقط اگر قطعه‌ای که AI Chat لازم دارد نیست یا از 9.5.0 عقب است.
**بیرون از این کارت:** `composer.tsx` و layout کلی/هدر/سایدبار/فونت (کار بعدی «Layout 4» است، به همین دستیار می‌رسد) و `side-panel/**`.

۱. **مقایسه:** قطعه‌های `components/ui` که چت smart-org استفاده می‌کند را با همتای 9.5.0 بسنج؛ فرق‌ها را در گزارش نهایی یک خطی بگو (عقب‌ماندگی واقعی ⇒ هم‌سطح کن، drift ی عمدی ⇒ نگه دار و نام ببر).
۲. **کپی قالب:** ساختار و توکن‌های رشته‌ی پیام، حباب کاربر/دستیار، آواتار، نوار کنش زیر حباب، زمان، و سرصفحه‌ی گفتگو را از AI Chat بیاور — وفادار، نه «الهام‌گرفته». هر کلاس جهت‌دار LTR را منطقی کن (`ms/me/ps/pe/start/end`)؛ صفحه RTL است.
۳. 🔴 **هیچ رفتار موجود نریزد:** پیام در صف و تیک‌ها، خط وضعیت فارسی ابزار/thinking، کارت‌های سیستمی (`collapsible-system-card`)، کاشی فایل، تاریخچه‌ی قدیمی و اسکرول، markdown، جهت متن (`text-dir`)، کارت پرسش، کارت تسک. داده‌ی mock ی Metronic را نیاور؛ جایی که داده‌ی واقعی نداریم (مثلاً انتخاب مدل) نیاور یا TODO.

test: فقط tsc ی smart-org بی خطای تازه (خطاهای قدیمی `markdown.tsx` و `@atlas/sms` مجاز). check ننویس، `__checks__`/eslint/مرورگر/dev نزن — سعید روی 3019 می‌سنجد.
commit: `feat(chat): Metronic 9.5.0 AI Chat thread, bubbles and header (SMO-M36/A)`
