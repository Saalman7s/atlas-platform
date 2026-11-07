## Card SMO-M35/E — session-console: استخراج فهرست دستیارها (subagent ها) از transcript + endpoint
agent: impl-build · اول در worktree `git merge main` بزن و `git merge-base --is-ancestor <MAIN_HEAD> HEAD` را بسنج.
وابستگی: **بعد از ادغام A** (هر دو جدول `handlers` ی `server.js` را لمس می‌کنند).
مالک: `services/session-console/lib/subagents.js` (تازه)، `services/session-console/server.js` (فقط `handleSubagents` + یک ردیف در `handlers` + routing)، `services/session-console/README.md`. به `lib/tasks.js` و `lib/transcript.js` دست نزن — فقط الگویشان را بخوان.

🔴 **`claude agents --json --all` دستیارها را نمی‌دهد** (سنجیده شد: ۱۵۷ ردیف، همه `kind: "background"`، بی هیچ فیلد والد) ⇒ تنها منبع، transcript ی خود سشن است. الگوی دقیقاً درست: `lib/tasks.js` ی `extractTaskToolUses` — یک‌بار stream ی کل فایل، جفت‌کردن `tool_use` با `tool_result` ی خودش بر اساس `tool_use_id`، و یک تابع **خالص** `deriveSubagents` جدا از I/O.

شکل‌های سنجیده‌شده روی `~/.claude-zeynali/projects/-home-saeed-projects-atlas-platform/ed8b85a2-….jsonl`:
- `tool_use` ی `name: "Agent"` با `input: {description, subagent_type, prompt, isolation?, run_in_background?}`.
- خط `user` ی جفتش: `toolUseResult: {isAsync: true, status: "async_launched", agentId: "a87b7921cb1649737", description, resolvedModel, prompt}`. 🔴 `agentId` فقط در نتیجه است، نه در ورودی — مثل `TaskCreate` ی `tasks.js`. نتیجه ممکن است `toolUseResult: null` باشد (یک تکرار واقعی در همان فایل دیده شد) ⇒ آن وقت `agentId` را از متن `tool_result` با `/agentId: (\S+)/` بردار؛ هیچ‌کدام نبود ⇒ ردیف را با `id = tool_use_id` و `agentId: null` نگه دار، دور نریز.
- پایان کار: turn ی `user` با تگ `<task-notification>` که `<task-id>a87b…</task-id>`، `<tool-use-id>toolu_…</tool-use-id>`، `<status>completed</status>`، `<summary>Agent "…" finished</summary>` دارد. نگاشت با `task-id` (= همان `agentId`).
- `isSidechain: true` را رد کن (همان قاعده‌ی `tasks.js`).

۱. `extractAgentToolUses(transcriptPath)` ⇒ I/O (stream، یک پاس) و `deriveSubagents(entries, notifications)` ⇒ خالص. خروجی هر ردیف: `{id, agentId, title, type, model, status, summary, at}` با `status: 'running' | 'completed' | 'failed'`؛ پیش‌فرض `'running'`، `is_error: true` روی `tool_result` ⇒ `'failed'`. `title` از `description` (نه `prompt` — پرامپت‌ها کیلوبایتی‌اند و **هرگز** در پاسخ نیایند).
۲. `GET /sessions/:station/:short/subagents` ⇒ `{subagents: [...]}`؛ همان posture ی `handleTasks` (GET، بی nonce/unlock، همان rate-limit، همیشه ۲۰۰ با آرایه‌ی خالی وقتی چیزی نیست). مسیر transcript از `state.linkScanPath` (همان چیزی که `handleMessageViaAttach` می‌خواند).
۳. سقف: فقط ~۵۰ ردیف آخر برگردان (مثل `TRANSCRIPT_TAIL`)، و `summary` را به ~۲۰۰ نویسه ببُر.
۴. قرارداد را در `README.md` بنویس.

test: `node --check <هر فایل .js ی لمس‌شده>` (این کارت فایل .ts/.tsx ی smart-org را لمس نمی‌کند، پس tsc موضوع آن نیست). ‏check تازه **ننویس**، `__checks__` و eslint را **اجرا نکن**، مرورگر/dev نزن — سنجش را سعید خودش روی nightly (3019) انجام می‌دهد.
commit: `feat(console): derive the session's subagent list from Agent tool calls and task notifications (SMO-M35/E)`
