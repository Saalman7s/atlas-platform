## Card SMO-M36/B — پنل: Metronic Layout 4 (هدر، سایدبار، فونت) + composer تک‌ردیفه
agent: impl-metronic (Opus) · اول در worktree `git merge main` و `git merge-base --is-ancestor 9e70c2cd HEAD`.
اول بخوان: `docs/core/AGENT_TEMPLATE.md` (همه‌ی حساسیت‌ها، به‌ویژه فونت و اندازه‌ها) و `vendor/metronic/VENDOR_NOTES.md`.

تصمیم سعید ۰۸/۱۷: composer تک‌ردیفه و layout کلی **یک کار** است. هدف: بیشترین ارتفاع برای محتوا (به‌ویژه چت).
مرجع: Layout 4 = demo4. 🔴 demo4 ی TS/Next ی `vendor/metronic/metronic-tailwind-react-demos/app/components/layouts/demo4` از **9.3.4** است؛ نسخه‌ی 9.5.0: `~/vendor-drops/metronic-9.5.0/pkgs/metronic-tailwind-react-demos/metronic-tailwind-react-demos/typescript/vite/src/layouts/demo4` (فرق‌ها را بسنج و 9.5.0 را مبنا بگیر؛ import های vite/react-router را به Next برگردان). HTML مرجع: `.../metronic-tailwind-html-demos/dist/html/demo4`.
مالک: `apps/smart-org/components/layout/{dashboard-layout.tsx,header/**,sidebar/**,footer/**}`، `apps/smart-org/app/dashboard/layout.tsx`، فونت/استایل سراسری smart-org (`app/layout.tsx`، `globals.css` یا معادل)، `app/dashboard/chat/components/{composer.tsx,composer-key.ts,workspace-shell.tsx,chat-workspace.tsx,chat-toolbar.tsx}`.

۱. **Layout 4:** ساختار و توکن‌های هدر، سایدبار (ستون آیکن + پنل منو، که «ستون آیکن به سبک ClickUp» ی فعلی از همین demo4 آمده و باید با آن یکی شود) و فوتر را وفادار بیاور. همه‌ی منوها، مجوزها (`console-access-context`)، breadcrumb/عنوان چت (`chat-title-context`)، منوی کاربر («مدیریت دستگاه‌ها»)، لوگو با `<img>` ساده (نه `next/image`) و «به‌زودی»‌ها بمانند. کلاس‌های جهت‌دار LTR ⇒ منطقی (RTL).
۲. **فونت:** طبق `AGENT_TEMPLATE.md` (سعید گفته فونت فعلی کوچک و خلاف آن است).
۳. **نام سشن دوبار نیاید:** امروز نام سشن هم در breadcrumb هدر است و هم در `chat-toolbar.tsx` (کارت A) ⇒ یکی کن. اگر جا هست، نوار اقدام‌های سشن (`session-actions.tsx`) را داخل همان نوار ببر (این فایل هم مال توست) تا یک ردیف ارتفاع آزاد شود.
۴. **composer تک‌ردیفه:** از `chat-starter-input.tsx` ی AI Chat (`vendor/metronic/metronic-tailwind-react-concepts/app/ai/components/`): یک ردیف که با متن بلند رشد می‌کند (سقف ارتفاع + اسکرول). 🔴 رفتارها نریزند: کلید ارسال (`composer-key.ts`)، پیوست فایل، ورودی صوتی (`voice-input.tsx`)، صبر/فوری و پیام در صف، `/interrupt`، جهت متن.
۵. موبایل: سایدبار drawer، هدر فشرده، بی اسکرول افقی.

test: فقط tsc ی smart-org بی خطای تازه. check ننویس، `__checks__`/eslint/مرورگر/dev نزن — سعید روی 3019 می‌سنجد.
commit: `feat(smart-org): Metronic Layout 4 shell, template font and single-row composer (SMO-M36/B)`
