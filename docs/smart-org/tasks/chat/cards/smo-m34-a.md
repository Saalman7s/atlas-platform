## Card SMO-M34/A — پیام چسبانده‌ی کاربر سمت کاربر بماند + «کارگر» ⇒ «دستیار»
agent: impl-feature · مالک: `apps/smart-org/app/dashboard/chat/system-tags.ts`، `__checks__/system-tags.check.ts`، خط ~۱۰۸۶ ی `components/session-chat.tsx` (فقط منطق `renderAsUser`)، و هر رشته‌ی UI ی smart-org که «کارگر» دارد.

**۱. باگ سنجیده (مدیر):** transcript ی `~/.claude-zeynali/projects/-home-saeed-projects-atlas-platform/ed8b85a2-e84b-49f4-8e9c-74639d591d72.jsonl` خط ۱۰۸۵: پیام کاربر = `<pasted_content id="441f">…متن فارسی…<task-notification>…</task-notification>…</pasted_content>`. `containsSystemTags` تگ داخل paste را می‌بیند ⇒ کل پیام در حباب مدیر می‌آید. باید: هرچه داخل `<pasted_content>` است **متن کاربر** است (تگ‌های داخلش پارس نشوند). turn ی user که بیرون از paste تگ سیستمی دارد همان رفتار 33/12 (SystemTagsView). اگر turn هم متن واقعی کاربر و هم تگ سیستمی بیرون از paste دارد، حباب کاربر (آبی، راست) برای متن، و کارت سیستمی جدا — اگر ساده درمی‌آید؛ وگرنه حباب کاربر.
check: موردی با عین شکل خط ۱۰۸۵ (paste با task-notification داخلش ⇒ `containsSystemTags` false) + مورد 33/12 که هنوز true است.

**۲.** «کارگر» ⇒ «دستیار» در همه‌ی رشته‌های UI ی `apps/smart-org` (و session-console اگر متن UI فارسی می‌دهد). `grep -rn 'کارگر' apps/smart-org services/session-console` (بی node_modules). check ها را هم به‌روز کن. schema/seed ی اپ‌های دیگر دست نخورد.

test: `cd apps/smart-org && npx tsx app/dashboard/chat/__checks__/system-tags.check.ts` (یا روش اجرای همان پوشه)، `npx tsc --noEmit -p apps/smart-org` بی خطای تازه، eslint ی فایل‌های لمس‌شده صفر. مرورگر/dev نزن.
commit: `fix(chat): pasted_content stays user text; کارگر→دستیار (SMO-M34/A)`
