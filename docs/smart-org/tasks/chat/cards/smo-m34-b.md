## Card SMO-M34/B — کادر «دیگر» ی کارت پرسش + بنر وضعیت ⇒ placeholder ی composer
agent: impl-feature · مالک: `apps/smart-org/app/dashboard/chat/components/session-chat.tsx` (کارت پرسش ~۱۳۰۰–۱۴۵۰، بنر ~۹۸۰–۹۹۵، رندر composer)، `components/composer.tsx`، `chat/strings.ts`، `console/strings.ts` (فقط افزودن). به منطق `renderAsUser` (~۱۰۸۶) و جریان ارسال پیام/تیک دست نزن (کارت‌های موازی A و C).

**بند ۳ — کادر «دیگر»** (الان `<Input dir="auto" maxLength={500}>` ~خط ۱۳۹۲):
1. textarea با auto-grow مثل composer (همان الگوی `composer.tsx` ~۶۱–۱۱۰، با سقف ارتفاع).
2. bug ی bidi: وقتی متن با انگلیسی تمام می‌شود ته متن دیده نمی‌شود تا حرف فارسی بیاید. علت را پیدا کن (dir="auto" روی input یک‌خطی + scroll/align)؛ textarea با `dir="auto"` و `text-start`/`unicode-bidi: plaintext` احتمالاً حلش می‌کند — بسنج با منطق، و اگر `text-dir.ts` موجود کمک می‌کند استفاده کن.
3. سقف کاراکتر: ۵۰۰ ⇒ ۴۰۰۰ (یا بی‌سقف اگر جایی پایین‌دست محدودیت ندارد — بسنج answer route/`attach_peek`/session-console چه سقفی دارند و کمترین را بگذار).
4. وقتی کارت پرسش باز است، **composer پایین رندر نشود** و کارت جای آن (پایین گفتگو) را بگیرد تا ارتفاع کمتری بخورد. بعد از پاسخ/بسته‌شدن، composer برگردد.

**بند ۵ — بنر بالای گفتگو** (~۹۸۹: «منتظر پیام شما — detail»): بنر حذف و همین متن **placeholder ی composer** شود (prop تازه). فارسی: اگر `row.detail` انگلیسی است، به فارسی نگاشت کن (مقادیر واقعی detail را از session-console پیدا کن: `grep -n detail services/session-console/lib/*.js server.js`)؛ برای مقدار ناشناخته‌ی انگلیسی، فقط بخش فارسی را نشان بده. حالت‌های دیگر بنر (اگر جز «منتظر پیام» چیزی هست، مثل working/blocked) را ببین: اگر فقط وضعیت‌اند ⇒ placeholder؛ اگر خطا/اقدام‌اند ⇒ دست نزن و در گزارش بگو.

test: tsc بی خطای تازه، eslint ی فایل‌های لمس‌شده صفر، check های `chat/__checks__` سبز (اگر تابع خالص تازه داری — مثل نگاشت detail — check بنویس). مرورگر/dev نزن.
commit: `feat(chat): question free-text textarea, composer replaced by question card, status as placeholder (SMO-M34/B)`
