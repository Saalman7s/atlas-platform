## Card SMO-M35/I — چت: «کارت سیستمی جمع‌شونده»ی عمومی + هفت رویداد تازه با توکن‌های AI Chat ی Metronic 9.5.0
agent: impl-metronic · اول در worktree `git merge main` بزن و `git merge-base --is-ancestor b62d269d HEAD` را بسنج.
وابستگی: **بعد از ادغام H** (شکل رویداد) **و J** (سیم و state ی `transcriptEvents` و تایپ `ConsoleTranscriptEvent`). با قرارداد زیر می‌توانی موازی با J شروع کنی، ولی ترتیب ادغام روی `session-chat.tsx`: **J ⇒ I ⇒ K**.
مالک: `apps/smart-org/app/dashboard/chat/system-event.ts` (تازه، خالص)، `apps/smart-org/app/dashboard/chat/components/collapsible-system-card.tsx` (تازه)، `apps/smart-org/app/dashboard/chat/components/system-event-card.tsx` (تازه)، `apps/smart-org/app/dashboard/chat/strings.ts`، `apps/smart-org/app/dashboard/chat/components/system-tag-card.tsx` (**فقط** حذف `CollapsibleCard` ی داخلی و import از فایل تازه)، و **در `session-chat.tsx` فقط:** افزودن یک عضو به union ی `MergedItem` (خط ۲۶۰–۲۶۶)، تزریق رویدادها در `mergedItems` (خط ۳۸۳–۴۴۱)، و یک شاخه‌ی رندر `item.kind === 'event'` **قبل از** شاخه‌ی `item.kind === 'transcript'` (خط ۱۲۰۳). به effect های transcript (۶۳۱–۷۵۰)، حباب‌های `sent`، بلوک Status indicator و `FileAttachments` دست نزن.

ردیف‌های ۲، ۳، ۷، ۸، ۹، ۱۰، ۲۰، ۲۱ ی `FILTERS-SMO-M34.md` — سمت نمایش.

قرارداد سیم (کارت H در سرویس، کارت J در `lib/console/types.ts` ی تایپ و state): `ConsoleTranscriptEvent = {kind, at, uuid, title, body?, meta?}` با
`kind: 'hook_warning' | 'qa' | 'message_out' | 'agent_spawned' | 'slash_command' | 'away_summary' | 'compact_summary' | 'interrupted'`. `title`/`body` خام‌اند (ممکن است انگلیسی باشند) و برچسب فارسی کار **این** کارت است. مرتب‌سازی با `at` در همان `result.sort` ی موجود.

۱. 🔴 **یک کامپوننت، نه هفت.** `components/system-tag-card.tsx` خط ۷۰ همین حالا یک `CollapsibleCard` ی داخلی و **export نشده** دارد (`{icon, summary, badge, children, variant: 'default'|'error'|'warning'}`) که چهار کارت سیستمی امروز (task-notification، cross-session-message، system-reminder، دستور) از آن می‌سازند. آن را **بی تغییر رفتار** به `components/collapsible-system-card.tsx` منتقل و export کن، `system-tag-card.tsx` از همان import کند (نسخه‌ی دوم نساز — تصمیم سعید: «یک کامپوننت عمومی بهتر از هفت کامپوننت جداست»)، و هفت رویداد تازه هم از همان بسازند. `variant` ی `'warning'` از قبل هست ⇒ هشدار هوک زرد می‌شود بی کلاس تازه.
۲. **`system-event.ts` (خالص، بی JSX، بی React):** `presentEvent(ev)` ⇒ `{icon, variant, summary, badge?, collapsed}` — تنها جای نگاشت `kind` به ظاهر:
   - `hook_warning` ⇒ `variant:'warning'`, آیکون `information-3`, summary «هشدار سیستم» (+ سرخط `title` اگر فارسی است).
   - `qa` ⇒ آیکون `questionnaire-tablet`, summary «پرسش و پاسخ» + `badge` = تعداد سؤال.
   - `message_out` ⇒ آیکون `send`, summary «پیام به {title}» (نام مقصد به ~۴۰ نویسه بریده، کامل در `title` ی HTML).
   - `agent_spawned` ⇒ آیکون `technology-4`, summary «دستیار ساخته شد: {title}», `badge` = `meta.subagent_type` با `dir="ltr"`.
   - `slash_command` ⇒ آیکون `code`, summary «دستور {title}», `dir="ltr"` روی نام دستور.
   - `away_summary` ⇒ آیکون `notification-status`, summary «خلاصه‌ی وقتی نبودید».
   - `compact_summary` ⇒ آیکون `arrows-circle`, summary «خلاصه‌ی فشرده‌سازی گفتگو».
   - `interrupted` ⇒ `collapsed:'line'` (کارت نیست — خط کوچک وسط‌چین، بند ۴).
   متن‌های فارسی در `chat/strings.ts` (این فایل مال توست).
۳. **`system-event-card.tsx`:** `presentEvent` را رندر می‌کند و بس — هیچ شرط `kind` ی تازه‌ای در JSX نباشد. بدنه: `qa` به شکل جفت‌های «سؤال / جواب شما» (جواب با `bg-muted/40` مثل خط ۱۶۹ ی `system-tag-card.tsx`)، بقیه متن `body` با `whitespace-pre-wrap break-words` و `dir={textDir(body)}`؛ `body` ی انگلیسی بلند در ظرف `max-h-60 overflow-y-auto` (همان الگوی خط ۱۷۷).
۴. **خط کوچک وسط‌چین** (ردیف ۹ و ۲۱): الگوی آماده در `session-chat.tsx` خط ۱۲۸۹–۱۲۹۳ است (`flex justify-center` + `rounded-full bg-muted/50 px-3 py-0.5 text-[0.6875rem]`). «قطع شد» همین شکل است؛ `slash_command` ی **بی `body`** هم همین (دستور بی خروجی ارزش کارت ندارد).
۵. 🔴 **دوباره‌نمایی ندهد:** کارت‌های سیستمی امروزی (`SystemTagsView`) هنوز `<command-name>`/`<local-command-stdout>` ی تزریق‌شده در turn ی user را رندر می‌کنند (SMO-M34/E). اگر همان دستور هم رویداد شد و هم کارت تگ، یکی را نشان بده: رویدادی که `uuid` یا متن `body` ی آن با یکی از پیام‌های نمایش‌داده‌شده یکی است را دور بریز (تابع خالص `dedupeEventsAgainstMessages` در `system-event.ts`).
۶. 🔴 **الگوی AI Chat ی Metronic 9.5.0** (قالب بعدی چت همین است؛ بعد از این موج کپی می‌شود — توکن تازه نساز): `vendor/metronic/metronic-tailwind-react-concepts/app/ai/components/chat-message.tsx`. توکن‌های سنجیده‌شده‌ی همان فایل: پوشش `flex items-start gap-3 py-4` (خط ۱۷۳)، حباب `rounded-2xl px-5 py-3.5 text-sm shadow-sm relative group` (۲۰۱)، نوار پایین `flex items-center gap-1 mt-3 pt-3 border-t border-border` (۲۱۶)، زمان `text-xs text-muted-foreground px-1` (۲۷۵). آن قالب **کارت سیستمی ندارد** ⇒ کارت را با همین توکن‌ها بساز (گردی `rounded-2xl`، سایه‌ی `shadow-sm`، جداکننده‌ی `border-t border-border`)، نه با توکن تازه. هر کلاس جهت‌دار ی LTR (`ml-1`, `pl-1`, `right-*`) را منطقی بنویس (`ms-1`, `ps-1`, `end-*`) — صفحه RTL است.

test: tsc ی smart-org هیچ خطای تازه‌ای نداشته باشد (خطاهای قدیمی `markdown.tsx` و `@atlas/sms` مجازند) — اگر build بشکند deploy هم می‌شکند. ‏check تازه **ننویس**، `__checks__` و eslint را **اجرا نکن**، مرورگر/dev نزن — سنجش را سعید خودش روی nightly (3019) انجام می‌دهد.
commit: `feat(chat): generic collapsible system card + seven transcript system events on Metronic AI Chat tokens (SMO-M35/I)`
