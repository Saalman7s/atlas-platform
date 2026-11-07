## Card SMO-M35/C — چت: ابزار و thinking هیچ‌وقت حباب نشوند؛ فقط یک خط وضعیت پایین چت
agent: impl-feature · اول در worktree `git merge main` بزن و `git merge-base --is-ancestor <MAIN_HEAD> HEAD` را بسنج.
وابستگی: **بعد از ادغام B** شروع کن (هر دو `session-chat.tsx` را لمس می‌کنند؛ ناحیه‌ها جدا هستند ولی ترتیب ادغام B ⇒ C ⇒ G است).
مالک: `apps/smart-org/app/dashboard/chat/activity-status.ts` (تازه)، `apps/smart-org/app/dashboard/chat/strings.ts`، `apps/smart-org/app/dashboard/chat/working-status.ts`، و **در `session-chat.tsx` فقط:** بلوک «Status indicator» (~۱۲۷۰–۱۲۹۰) و `currentStatusState`/`isCurrentlyWorking` (~۴۵۸–۴۷۵). به `doSend`، حباب‌های ارسالی، `DeliveryTick` و `FileAttachments` دست نزن.

وضع امروز (سنجیده شد — اول خودت تأیید کن):
- `tool_use`/`tool_result`/`thinking` **همین حالا** در چت نمی‌آیند: `transcript.js` ی `tailMessages` فقط `part.type === 'text'` را برمی‌دارد و `type` ی غیر user/assistant را دور می‌ریزد. پس کار این کارت «حذف» نیست؛ **جلوگیری از نشت و ساختن خط وضعیت** است.
- نشت واقعی: `detail` ی خط timeline متن انگلیسی ابزار است. نمونه‌های واقعی از `~/.claude-zeynali/jobs/*/timeline.jsonl`: `"Running sed -n 171,200p …; ech…"`، `"Running cd /home/saeed/projects/at…"`، `"Running claude agents --json --all"`، و `state=working` با `detail` خالی (۱۹۸ مورد). `detail` ی فارسی هم هست («کد SMO-M35 ثبت شد؛ معمار …») که باید دیده شود.

۱. **`activity-status.ts` — تابع خالص `activityStatus(line)`** روی آخرین خط timeline، با خروجی `{kind, label}`:
   - `state==='working'` و `detail` با `Running ` شروع می‌شود (یا دستور shell ی انگلیسی است) ⇒ `kind:'tools'`, label «در حال اجرای دستورات…». **متن `detail` ی انگلیسی را روی صفحه نیاور.**
   - `state==='working'` و `detail` خالی ⇒ `kind:'thinking'`, label «در حال بررسی…».
   - `state==='working'` و `detail` حرف فارسی دارد ⇒ `kind:'note'`, label همان `detail` (کوتاه‌شده به ~۸۰ نویسه با `…` و متن کامل در `title`).
   - `blocked`/`done` ⇒ مثل امروز `stateLabelFa`.
   الگوی تشخیص فارسی: همان `PERSIAN_RE = /[؀-ۿ]/` ی `status-placeholder.ts` (کپی کن، import نکن — آن فایل مال کارت دیگری بود و مستقل بماند).
   🔴 **فرض، و کارگر اجازه‌ی ردش را دارد:** «در حال تفکر» در timeline شاهد مستقیم ندارد (هیچ خط thinking ثبت نمی‌شود)؛ این کارت `working` + `detail` خالی را «بررسی/تفکر» می‌نامد. اگر شاهد بهتری پیدا کردی (مثلاً یک فیلد در `state.json`)، از آن استفاده کن و در گزارش بنویس. **برای این کار به `services/session-console` دست نزن** — اگر شاهد بهتر فقط با تغییر سرویس به دست می‌آید، گزارش بده و همین نگاشت را پیاده کن.
۲. بلوک Status indicator همان حباب گرد وسط‌چین بماند؛ فقط label از `activityStatus` بیاید، spinner و شمارنده‌ی زمان فقط برای `working`.
۳. `isStatusOnlyLine` را طوری نگه دار که خط‌های وضعیتی هرگز حباب نشوند (امروز درست است).
۴. متن‌های تازه را در `chat/strings.ts` بگذار (این فایل مال توست؛ B و G متن‌هایشان را جای دیگر می‌گذارند).

‏۵. 🔴 **الگوی AI Chat ی Metronic 9.5.0 را رعایت کن** (قالب بعدی چت همین است؛ بعد از این موج کپی می‌شود): `vendor/metronic/metronic-tailwind-react-concepts/app/ai/components/chat-message.tsx`. آن قالب خط وضعیت مستقل **ندارد**؛ نزدیک‌ترین چیزش `isStreaming` است با `<span className="inline-block w-2 h-4 ml-1 bg-current animate-pulse" />`. خط وضعیت را با همان توکن‌ها بساز (`text-xs text-muted-foreground`، `Badge` ی `appearance="light" size="sm"`، فاصله‌ی `gap-2.5`، `py-2`) نه با توکن تازه، و `ml-1` را `ms-1` بنویس (صفحه RTL است). ‏**کل منطق در `activity-status.ts` بماند و JSX فقط `{kind, label}` را رندر کند** — تا کپی قالب بعدی فقط markup را عوض کند.
test: tsc ی smart-org هیچ خطای تازه‌ای نداشته باشد (۳۴ خطای قدیمی `markdown.tsx` مجاز است) — اگر build بشکند deploy هم می‌شکند. ‏check تازه **ننویس**، `__checks__` و eslint را **اجرا نکن**، مرورگر/dev نزن — سنجش را سعید خودش روی nightly (3019) انجام می‌دهد.
commit: `feat(chat): Persian activity status line for tools/thinking, never raw tool detail (SMO-M35/C)`
