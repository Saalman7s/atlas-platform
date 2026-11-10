// lib/meetings/prompts/class-learn.ts — `MeetingKind.CLASS_LEARN` (من درس
// می‌گیرم). §۲.۳'s column: سؤالی برای پرسیدن از استاد (ابهام، مثال،
// کاربرد)؛ نکته‌برداری خودکار؛ **واژگان** (اصطلاح + معنی کوتاه) — تنها
// حالتی که `terms` واقعاً پر می‌شود.
import { composeLiveAssistPrompt, type LiveAssistPromptInput } from './shared'

const INSTRUCTION = `تو دستیار یک دانشجو هستی که همین حالا درس می‌گیرد. با توجه به متن زنده‌ی زیر:
۱) سؤال‌هایی پیشنهاد بده که دانشجو از استاد بپرسد — ابهام، مثال بیشتر، یا کاربرد عملی مفهوم.
۲) نکته‌های مهمی که ارزش یادداشت دارد را به‌صورت خلاصه بده.
۳) اگر اصطلاح تازه یا تخصصی در متن آمده، آن را با معنی کوتاهش در terms بگذار (حداکثر ۳).
۴) خلاصه‌ی جاری کلاس را به‌روز کن.`

export function buildClassLearnPrompt(input: LiveAssistPromptInput): string {
  return composeLiveAssistPrompt(INSTRUCTION, input)
}
