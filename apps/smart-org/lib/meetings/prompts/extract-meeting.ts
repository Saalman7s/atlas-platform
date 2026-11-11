// lib/meetings/prompts/extract-meeting.ts — `MeetingKind.MEETING`'s
// post-meeting extraction prompt (card 7). Output: an updated running
// summary, decisions, tasks (with assignee/target/deadline/output), and
// unanswered questions — PLAN.md §۴ card ۷'s "خلاصه، مصوبه، تسک، پرسش".
import { composeExtractPrompt, type ExtractPromptInput } from './extract-shared'

const INSTRUCTION = `تو دستیار استخراج صورتجلسه هستی. از متن یک جلسه‌ی کاری زیر، فقط آنچه واقعاً گفته شده را استخراج کن — هیچ مصوبه، تسک یا پرسشی که در متن نیست نساز.`

const JSON_CONTRACT = `فقط یک شیء JSON معتبر برگردان، بدون متن اضافه، بدون Markdown fence، دقیقاً به این شکل:
{
  "summary": "خلاصه‌ی جلسه تا این لحظه، حداکثر ۱۰ سطر",
  "decisions": [{"text": "متن مصوبه", "quote": "نقل‌قول دقیق", "quoteTsSec": 0}],
  "tasks": [{"text": "متن تسک", "assigneeName": "نام مسئول یا null", "targetValue": "عدد/مقدار هدف یا null", "unit": "واحد یا null", "dueDate": "مهلت به تاریخ شمسی (مثل ۱۴۰۵/۰۹/۱۰ یا «دهم آبان») یا null", "expectedOutput": "خروجی مشخص مورد انتظار یا null", "quote": "نقل‌قول دقیق", "quoteTsSec": 0}],
  "openQuestions": [{"text": "متن پرسش بی‌پاسخ", "quote": "نقل‌قول دقیق", "quoteTsSec": 0}]
}
اگر در این بخش مصوبه/تسک/پرسش تازه‌ای مطرح نشد، همان آرایه را خالی برگردان — هیچ‌وقت چیز تکراری یا بی‌ربط نساز.`

export function buildMeetingExtractPrompt(input: ExtractPromptInput): string {
  return composeExtractPrompt(INSTRUCTION, JSON_CONTRACT, input)
}
