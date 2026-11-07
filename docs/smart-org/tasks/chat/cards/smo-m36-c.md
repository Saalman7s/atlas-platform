## Card SMO-M36/C — پنل: عدد context هر سشن در نوار کناری
agent: impl-feature · روی main کار کن (worktree نه)؛ اول `git merge-base --is-ancestor 344a68be HEAD`. فقط `git add <مسیر>` ی فایل‌های خودت.

خواست سعید (HANDOFF بند ۶): context ی سشن در نوار کناری دیده شود (عدد توکن، مثل `tokens` ی ردیف کنسول).
داده: کنسول امروز `tokens` را از `jobs/<id>/state.json` در ردیف هر سشن می‌دهد (`services/session-console/lib/sessions.js:42`، تایپ `apps/smart-org/lib/console/types.ts:39` که `unknown` است).
۱. **معنای عدد را بسنج:** آیا `state.tokens` اندازه‌ی context ی فعلی است (با یک سشن زنده‌ی `~/.claude-zeynali/jobs/*/state.json` و usage ی آخرین turn ی assistant در transcript همان سشن مقایسه کن: `input_tokens + cache_read_input_tokens + cache_creation_input_tokens`)؟ اگر هست، همان. اگر نیست، در سرویس کنسول از transcript (آخرین usage ی assistant ی غیر sidechain) حساب کن و با نام `contextTokens` در ردیف و در پاسخ `/transcript` بده — ارزان (فقط دنباله‌ی فایل)، بی خواندن کل فایل.
۲. تایپ را در `lib/console/types.ts` دقیق کن (`number | undefined`).
۳. **نمایش:** در ردیف هر سشن در فهرست «مدیرهای هوشمند» ی سایدبار Layout 4 (`apps/smart-org/components/layouts/**`) و در کارت بالای side-panel ی چت (`app/dashboard/chat/components/side-panel/**`): عدد فشرده‌ی فارسی (مثل «۱۵۲k») با tooltip ی عدد کامل و «از ۱M»؛ رنگ هشدار از ۱۵۰k (`text-warning`) و ۲۰۰k (`text-destructive`) — همان آستانه‌های هوک. توکن‌های Metronic موجود، بی کلاس تازه؛ RTL منطقی. نبودِ عدد ⇒ هیچ چیز (نه «۰»).
۴. اگر `services/session-console` عوض شد، `node --check` روی فایل‌های تغییرکرده.

test: tsc ی smart-org بی خطای تازه (+ `node --check`). check ننویس، `__checks__`/eslint/مرورگر نزن.
commit: `feat(smart-org): session context size in sidebar and chat side panel (SMO-M36/C)`
