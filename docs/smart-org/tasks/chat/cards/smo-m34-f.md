## Card SMO-M34/F — تکرار پیام مدیر در چت (timeline ی چسبیده + تکه‌های transcript) + وصل کردن timeout ی D
agent: impl-feature · پایه: **main ی محلی** (`f52bc9cf` یا تازه‌تر)؛ اول `git merge main` و `git merge-base --is-ancestor f52bc9cf HEAD`.
مالک: `apps/smart-org/app/dashboard/chat/working-status.ts` و check آن، منطق ادغام/پوشش در `components/session-chat.tsx`، و `services/session-console/server.js` (فقط ~۱۷۳۰).

**۱. باگ سنجیده (مدیر، سشن `efa0e03d`):** transcript هر بلوک متن assistant را **جدا** دارد (`~/.claude-zeynali/projects/-home-saeed-projects-atlas-platform/efa0e03d-2396-4bc8-a929-7e52a9fb62e8.jsonl`). خط timeline ی پایان نوبت (`~/.claude-zeynali/jobs/efa0e03d/timeline.jsonl`، فیلد `text`) **همه‌ی بلوک‌های آن نوبت را با `\n\n` چسبیده** دارد. نمونه: خط 04:33:06 = «سه کارت برگشت…\n\nworktree ها از…\n\nNow the B and C diffs.\n\nکارت D نوشته شد…» = چهار ردیف transcript. `isCoveredBySseLines` (33/12) فقط متن برابر، متن trim‌شده و `at` ی یکسان را تکراری می‌داند ⇒ هر چهار تکه **و** حباب بلند timeline دیده می‌شوند.
رفع: تکه‌ی assistant ی transcript که متنش (trim‌شده) **یک پاراگراف‌دسته‌ی پیوسته** از متن یک خط timeline است (همان خط یا بازه‌ی زمانی همان نوبت: `at` ی تکه ≤ `at` ی خط timeline و بعد از خط timeline ی قبلی) پوشیده حساب شود. یک نمایش بماند: خط timeline (تایپ‌شونده). خود تابع، رفتار خوب امروز را نگه دارد. check: عین چهار تکه‌ی بالا + متن خط ⇒ هر چهار پوشیده؛ پیامی که در timeline نیست (SendUserFile، پاسخ پس از رفرش بی timeline) ⇒ نپوشیده.
اگر بعد از رفرش timeline خالی است و فقط transcript هست، تکه‌ها باید بمانند (حذف نشوند).

**۲.** `server.js` ~۱۷۳۰: `submitTimeoutMs: config.answerSubprocessTimeoutMsFor(block.questions.length)` ⇒ `computeAnswerSubmitTimeoutMs({ questionCount, freeTexts }, config)` از `lib/answer.js` (کار ناتمام D). check ی answer-timeout سبز.

test: check های `chat/__checks__/working-filter.check.ts` (یا همان که `isCoveredBySseLines` را می‌سنجد) و `services/session-console/__checks__/answer-*.check.js` سبز؛ tsc ی smart-org بی خطای تازه جز ۳۴ خطای قدیمی `markdown.tsx`؛ eslint ی لمس‌شده صفر. مرورگر/dev نزن.
commit: `fix(chat): treat transcript chunks joined in a timeline line as covered; wire length-scaled answer timeout (SMO-M34/F)`
