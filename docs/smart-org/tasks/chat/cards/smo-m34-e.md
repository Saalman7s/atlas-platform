## Card SMO-M34/E — پیام چسبانده‌ی کاربر سمت کاربر (رفع واقعی بند ۱)
agent: impl-feature · پایه: **main ی محلی** (`7e615dd3` یا تازه‌تر)؛ اول در worktree `git merge main` بزن و `git merge-base --is-ancestor 7e615dd3 HEAD` را بسنج.
مالک: `services/session-console/lib/transcript.js` و check هایش، نوع `ConsoleTranscriptMessage` (`apps/smart-org/app/dashboard/console/types.ts` و/یا `lib/console/types.ts`)، `containsSystemTags` در `chat/system-tags.ts` و check آن، و در `session-chat.tsx` **فقط** خط تعریف `renderAsUser`. (کارت D هم‌زمان خط‌های دیگر session-chat.tsx را عوض می‌کند، از جمله `DeliveryTick`.)

**باگ سنجیده (مدیر):** `transcript.js:82` (`stripPastedContent`) پوسته‌ی `<pasted_content id="…">…</pasted_content id="…">` را **در سرور** برمی‌دارد. به کلاینت فقط متن داخلی می‌رسد، که در پیام سعید (transcript ی `ed8b85a2`، خط ۱۰۸۵ ی jsonl) یک `<task-notification>` خام دارد. `containsSystemTags` ی A دنبال `<pasted_content` می‌گردد که هرگز به کلاینت نمی‌رسد، و regex بسته‌شدنش هم (`</pasted_content>`) با شکل واقعی (`</pasted_content id="…">`) جور نیست.

رفع: سرور تصمیم را بگیرد، **پیش از** strip. فیلد تازه‌ی `systemInjected: boolean` روی پیام transcript بیفزا: برای turn ی `user` وقتی تگ سیستمی شناخته‌شده **بیرون** از ناحیه‌های paste هست (همان فهرست تگ‌های `system-tags.ts`: task-notification، cross-session-message، system-reminder، command-*، local-command-*). کلاینت: `renderAsUser = isUserTurn && (msg.systemInjected !== undefined ? !msg.systemInjected : !containsSystemTags(msg.text))`. regex ی `containsSystemTags` را هم با شکل واقعی تگ بسته‌شدن درست کن.
check ها: transcript.js با عین شکل خط ۱۰۸۵ ⇒ `systemInjected: false`. task-notification ی واقعی (turn ی user با تگ در ریشه) ⇒ true. مورد ترکیبی (paste + تگ بیرون از آن) ⇒ true.

test: check های `services/session-console/__checks__/` (transcript*) و `chat/__checks__/system-tags.check.ts` سبز. tsc ی smart-org خطای تازه‌ای جز ۳۴ خطای قدیمی `markdown.tsx` نداشته باشد. eslint ی فایل‌های لمس‌شده صفر باشد. مرورگر/dev نزن.
commit: `fix(console): server-side systemInjected flag so pasted text stays a user bubble (SMO-M34/E)`
