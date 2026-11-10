// lib/meetings/prompts/shared.ts — the one piece every mode prompt shares:
// the JSON contract the model must answer with (§۲ "سؤال پیشنهادی زنده"
// row) and the common framing (last ~3 minutes of raw live text + the
// running summary + the agenda/syllabus). Only the per-mode INSTRUCTION
// text differs — §۲.۳'s table — so each `{meeting,class-teach,class-
// learn}.ts` file is just that paragraph, imported here by
// `lib/meetings/live-assist.ts`.
export interface LiveAssistPromptInput {
  /** `[mm:ss] متن` lines, newest last — last ~۳ minutes of stored live
   * segments, raw and possibly repetitive (card ۱'s own caveat: this text
   * is "خام", never the basis for a decision). */
  transcript: string
  /** The running summary kept so far (≤ ~۱۵۰ word budget on the way in —
   * enforced by the caller, not this prompt). Empty string for the very
   * first run. */
  summary: string
  /** دستور جلسه / سرفصل — optional, omitted entirely from the prompt when
   * not set rather than printed as a literal "ندارد" line. */
  agenda: string | null
  /** `true` only for `CLASS_LEARN` — the one mode allowed to produce
   * `terms` (§۲.۳'s table; `MEETING`/`CLASS_TEACH` always get `[]`, even
   * if the model tries). Included in the prompt text itself so the model
   * is told the real shape it must answer with, not just filtered after. */
  allowTerms: boolean
}

const JSON_CONTRACT = `فقط یک شیء JSON معتبر برگردان، بدون متن اضافه، بدون Markdown fence، دقیقاً به این شکل:
{
  "questions": ["حداکثر ۳ سؤال پیشنهادی، رشته‌های فارسی کوتاه"],
  "notes": ["حداکثر ۳ نکته، رشته‌های فارسی کوتاه"],
  "terms": [{"term": "واژه", "detail": "معنی کوتاه"}],
  "summary": "خلاصه‌ی به‌روز جلسه تا این لحظه، حداکثر ۱۵۰ کلمه"
}
هر کدام از questions/notes/terms که چیز تازه‌ای نیست، آرایه‌ی خالی برگردان — هیچ‌وقت موضوع تکراری یا بی‌ربط نساز.`

export function composeLiveAssistPrompt(instruction: string, input: LiveAssistPromptInput): string {
  const parts = [instruction]
  if (input.agenda) {
    parts.push(`دستور/سرفصل:\n${input.agenda}`)
  }
  if (input.summary) {
    parts.push(`خلاصه‌ی جاری تا پیش از این بخش:\n${input.summary}`)
  }
  parts.push(`متن زنده‌ی حدود ۳ دقیقه‌ی اخیر (خام، ممکن است تکراری یا ناقص باشد):\n${input.transcript}`)
  parts.push(input.allowTerms ? JSON_CONTRACT : JSON_CONTRACT.replace('"terms": [{"term": "واژه", "detail": "معنی کوتاه"}],\n  ', '"terms": [],\n  '))
  return parts.join('\n\n')
}
