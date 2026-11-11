// lib/meetings/prompts/extract-class-teach.ts — `MeetingKind.CLASS_TEACH`
// (من درس می‌دهم) post-class extraction (card 7, PLAN.md §۲.۳ row "پس از
// کلاس"): lesson summary, student questions, next-session suggestions.
// `extract.ts` maps `studentQuestions` ⇒ `MeetingItemKind.QUESTION` and
// `nextSessionSuggestions` ⇒ `MeetingItemKind.DECISION` — the card's own
// explicit mapping, documented again at the call site.
import { composeExtractPrompt, type ExtractPromptInput } from './extract-shared'

const INSTRUCTION = `تو دستیار استخراج خلاصه‌ی کلاس هستی (حالت «من درس می‌دهم»). از متن یک کلاس زیر، فقط آنچه واقعاً گفته شده را استخراج کن.`

const JSON_CONTRACT = `فقط یک شیء JSON معتبر برگردان، بدون متن اضافه، بدون Markdown fence، دقیقاً به این شکل:
{
  "summary": "خلاصه‌ی درس تا این لحظه، حداکثر ۱۰ سطر",
  "studentQuestions": [{"text": "پرسشی که دانشجو مطرح کرد", "quote": "نقل‌قول دقیق", "quoteTsSec": 0}],
  "nextSessionSuggestions": [{"text": "پیشنهاد برای جلسه‌ی بعد (مثلاً مفهومی که باید دوباره توضیح داده شود)", "quote": "نقل‌قول دقیق", "quoteTsSec": 0}]
}
اگر در این بخش پرسش یا پیشنهاد تازه‌ای نبود، همان آرایه را خالی برگردان.`

export function buildClassTeachExtractPrompt(input: ExtractPromptInput): string {
  return composeExtractPrompt(INSTRUCTION, JSON_CONTRACT, input)
}
