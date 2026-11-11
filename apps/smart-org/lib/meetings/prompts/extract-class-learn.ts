// lib/meetings/prompts/extract-class-learn.ts — `MeetingKind.CLASS_LEARN`
// (من درس می‌گیرم) post-class extraction (card 7, PLAN.md §۲.۳ row "پس از
// کلاس"): جزوه (خلاصه + نکته‌ها + واژگان + سؤال‌های بی‌پاسخ). `extract.ts`
// folds `keyPoints` into `Meeting.summary` as a bulleted list — there is
// no dedicated row for a paraphrased study note, unlike `vocabulary`
// (⇒ `MeetingSuggestion` kind `TERM`) and `unansweredQuestions`
// (⇒ `MeetingItem` kind `QUESTION`), which the card names explicitly.
import { composeExtractPrompt, type ExtractPromptInput } from './extract-shared'

const INSTRUCTION = `تو دستیار جزوه‌برداری کلاس هستی (حالت «من درس می‌گیرم»). از متن یک کلاس زیر، فقط آنچه واقعاً گفته شده را استخراج کن.`

const JSON_CONTRACT = `فقط یک شیء JSON معتبر برگردان، بدون متن اضافه، بدون Markdown fence، دقیقاً به این شکل:
{
  "summary": "خلاصه‌ی کلی درس تا این لحظه، حداکثر ۱۰ سطر",
  "keyPoints": ["نکته‌ی مهم ۱", "نکته‌ی مهم ۲"],
  "vocabulary": [{"term": "اصطلاح", "meaning": "معنی کوتاه", "quote": "نقل‌قول دقیق", "quoteTsSec": 0}],
  "unansweredQuestions": [{"text": "سؤالی که بی‌پاسخ ماند", "quote": "نقل‌قول دقیق", "quoteTsSec": 0}]
}
اگر در این بخش نکته/واژه/پرسش بی‌پاسخ تازه‌ای نبود، همان آرایه را خالی برگردان.`

export function buildClassLearnExtractPrompt(input: ExtractPromptInput): string {
  return composeExtractPrompt(INSTRUCTION, JSON_CONTRACT, input)
}
