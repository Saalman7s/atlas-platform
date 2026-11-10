// lib/meetings/prompts/meeting.ts — `MeetingKind.MEETING`, §۲.۳'s "جلسه"
// column isn't in that table (it only lists the two class modes) — this is
// §۲'s own base row: سؤال پیشنهادی عمومی برای پیش‌بردن جلسه + نکته‌ی
// جاافتاده نسبت به دستور جلسه. No `terms` — that's class-only.
import { composeLiveAssistPrompt, type LiveAssistPromptInput } from './shared'

const INSTRUCTION = `تو دستیار یک جلسه‌ی کاری هستی. با توجه به متن زنده‌ی زیر:
۱) سؤال‌هایی پیشنهاد بده که دبیر یا حاضران می‌توانند همین حالا بپرسند تا جلسه جلو برود یا ابهامی رفع شود.
۲) نکته‌هایی بده که نسبت به دستور جلسه جاافتاده یا هنوز مطرح نشده است (اگر دستور جلسه داده نشده، نکته‌ی مهمی که در گفتگو برجسته شده).
۳) خلاصه‌ی جاری جلسه را به‌روز کن.`

export function buildMeetingPrompt(input: LiveAssistPromptInput): string {
  return composeLiveAssistPrompt(INSTRUCTION, input)
}
