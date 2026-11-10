// lib/meetings/prompts/class-teach.ts — `MeetingKind.CLASS_TEACH` (من درس
// می‌دهم). §۲.۳'s column: سؤالی که فهم دانشجو را می‌سنجد یا نشان می‌دهد
// مفهومی هنوز توضیح داده نشده؛ نکته‌ی جاافتاده نسبت به سرفصل. بی `terms` —
// واژگان فقط برای `CLASS_LEARN` است (جدول §۲.۳، نه خط کلی‌تر §۲).
import { composeLiveAssistPrompt, type LiveAssistPromptInput } from './shared'

const INSTRUCTION = `تو دستیار یک معلم/مدرس هستی که همین حالا درس می‌دهد. با توجه به متن زنده‌ی زیر:
۱) سؤال‌هایی پیشنهاد بده که مدرس بپرسد تا فهم دانشجوها را بسنجد، یا نشان دهد مفهومی هنوز به‌خوبی توضیح داده نشده.
۲) نکته بده اگر بخشی از سرفصل هنوز مطرح نشده یا نسبت به ترتیب سرفصل جاافتاده به نظر می‌رسد.
۳) خلاصه‌ی جاری درس را به‌روز کن.`

export function buildClassTeachPrompt(input: LiveAssistPromptInput): string {
  return composeLiveAssistPrompt(INSTRUCTION, input)
}
