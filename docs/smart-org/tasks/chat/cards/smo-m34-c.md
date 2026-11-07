## Card SMO-M34/C — تیک وضعیت پیام (یک تیک = ارسال شد، دو تیک = مدیر دریافت کرد)
agent: impl-feature · مالک: جریان ارسال در `apps/smart-org/app/dashboard/chat/components/session-chat.tsx` (`doSend` و state ی پیام‌های ارسالی، ~۷۴۰–۹۰۰ و رندر حباب کاربر)، `components/message-bubble.tsx`، `chat/strings.ts` (فقط افزودن). به کارت پرسش، بنر، composer و `renderAsUser` دست نزن (کارت‌های موازی A و B).

پیش‌زمینه: session-console در ارسال `decideDeliveryOutcome` (`services/session-console/lib/messenger.js` ~۱۶۹) ⇒ `{delivered, evidence: 'message_matched'|'state_working'|'no_evidence_within_timeout', queued}`. اول ببین این پاسخ تا کلاینت (route ی smart-org ⇒ `session-chat.tsx`) می‌رسد یا نه.

رفتار:
- پیام در حال ارسال: ساعت/spinner کوچک.
- HTTP موفق (پذیرفته شد): **یک تیک** (`ki-check` یا آیکون موجود Metronic/KeenIcon).
- `evidence === 'message_matched'` یا وقتی پیام در transcript به‌صورت turn ی user دیده شد: **دو تیک** (رنگ primary).
- `state_working` به‌تنهایی دو تیک نیست (سعید: شاهد = message_matched) — یک تیک بماند تا turn در transcript دیده شود.
- `no_evidence_within_timeout` + `queued`: یک تیک + tooltip «در صف»؛ بی queued: نشان خطای کوچک + tooltip.
- turn های user ی قدیمی transcript (بعد از رفرش): دو تیک.
اگر route ی smart-org پاسخ delivery را دور می‌ریزد، اضافه کردنش به route داخل مالکیت توست (فقط passthrough).

test: tsc بی خطای تازه، eslint ی فایل‌های لمس‌شده صفر؛ منطق تبدیل outcome ⇒ وضعیت تیک را تابع خالص کن و `chat/__checks__/delivery-tick.check.ts` بنویس. مرورگر/dev نزن.
commit: `feat(chat): message delivery ticks (SMO-M34/C)`
