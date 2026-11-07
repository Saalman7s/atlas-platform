## Card SMO-M35/F — نوار کناری: کارت «دستیارها» (فهرست subagent ها)
agent: impl-feature · اول در worktree `git merge main` بزن و `git merge-base --is-ancestor <MAIN_HEAD> HEAD` را بسنج.
وابستگی: **بعد از ادغام E** (endpoint) **و D** (سربرگ/عرض نوار کناری). اگر E هنوز ادغام نشده، شروع نکن.
مالک: `apps/smart-org/lib/console/types.ts` (فقط افزودن `ConsoleSessionSubagent`)، `apps/smart-org/lib/console/client.ts` (فقط افزودن `getSubagents`)، `apps/smart-org/app/api/console/sessions/[station]/[short]/subagents/route.ts` (تازه)، `apps/smart-org/lib/console/use-console-subagents.ts` (تازه)، `apps/smart-org/app/dashboard/chat/components/side-panel/subagent-list-card.tsx` (تازه)، `…/side-panel/strings.ts`، `…/side-panel/index.tsx` (فقط جاگذاری کارت تازه بین «تسک‌ها» و «تغییرات»).

۱. **route:** کپی خط‌به‌خط از `apps/smart-org/app/api/console/sessions/[station]/[short]/tasks/route.ts` (فایل موجود — همان gate، همان `assertInstanceInScope`/`defaultInstanceKey`، همان `isValidStation`/`isValidShortId`، همان audit با verb ی تازه `SUBAGENTS_GET`، همان ۵۰۲ روی `ConsoleUpstreamError`). خروجی `{subagents}`.
۲. **`getSubagents(instance, station, short)`** در `client.ts` دقیقاً به شکل `getTasks` ی همان فایل.
۳. **`use-console-subagents.ts`:** کپی از `apps/smart-org/lib/console/use-console-tasks.ts` — همان `POLL_MS = 4000`، همان `lastJsonRef` برای نزدن setState ی بی‌دلیل، همان رفتار `active=false` (یک‌بار خواندن برای سشن `done`/`stopped`).
۴. **`subagent-list-card.tsx`:** الگوی `components/task-list-card.tsx`. هر ردیف: نقطه/badge ی وضعیت (`running` ⇒ در حال کار، `completed` ⇒ تمام، `failed` ⇒ ناموفق — از `@atlas/ui`'s `Badge` با `appearance="light" size="sm"`)، عنوان دستیار (`title`)، و زیرش `type` (مثلاً `impl-feature`) با `dir="ltr"` و فونت mono ی کوچک. 🔴 **کوتاه نشوند** — `break-words whitespace-normal`، چند خط مجاز (خواسته‌ی سعید؛ همان قاعده‌ی تسک‌ها در کارت D). `agentId` روی صفحه نیاید (شناسه‌ی داخلی است) — فقط در `title` ی HTML اگر لازم شد.
۵. حالت‌های خالی/درحال‌بار/خطا مثل `TaskListCard`: متن فارسی کوچک، بی placeholder ی ساختگی.
۶. **سربرگ کارت** با همان الگوی کارت D: `<CardHeader><CardTitle>دستیارها</CardTitle><CardToolbar><Badge>{تعداد در حال کار}</Badge></CardToolbar></CardHeader>` (`CardToolbar` از `@atlas/ui` می‌آید — `packages/core/ui/index.ts:13` ی `export *`).
۷. منطق خالص (شمردن در حال کار، نگاشت وضعیت ⇒ برچسب فارسی و variant ی badge) را در یک تابع export شده و خالص بگذار، بیرون از JSX — قالب AI Chat ی Metronic 9.5.0 بعد از این موج کپی می‌شود و باید فقط markup عوض شود.

test: tsc ی smart-org هیچ خطای تازه‌ای نداشته باشد (۳۴ خطای قدیمی `markdown.tsx` مجاز است) — اگر build بشکند deploy هم می‌شکند. ‏check تازه **ننویس**، `__checks__` و eslint را **اجرا نکن**، مرورگر/dev نزن — سنجش را سعید خودش روی nightly (3019) انجام می‌دهد.
commit: `feat(chat): assistants (subagents) card in the session side panel (SMO-M35/F)`
