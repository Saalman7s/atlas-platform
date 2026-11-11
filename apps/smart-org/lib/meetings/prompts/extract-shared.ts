// lib/meetings/prompts/extract-shared.ts — card 7's common framing for the
// three post-meeting extraction prompts, same split as the existing live-
// assist prompts (`shared.ts` + one file per mode): only the per-mode
// INSTRUCTION and JSON contract text differ, everything else is here.
//
// Deliberately NOT built on `./shared.ts`'s `composeLiveAssistPrompt` —
// that helper unconditionally appends live-assist's own small JSON
// contract (`questions/notes/terms/summary`, §2's "سؤال پیشنهادی زنده"
// shape), which is the wrong output shape for extraction's richer
// per-mode schemas (decisions/tasks/openQuestions, …). Reusing it here
// would mean silently asking the model to answer in the WRONG JSON shape.
// This file mirrors `shared.ts`'s DESIGN instead — one composer, the
// per-mode file supplies its own instruction + JSON contract text.
export interface ExtractPromptInput {
  /** `[mm:ss] متن` lines for ONE ~۲۰-minute window of the full transcript
   * — never the whole meeting at once (card's own "long transcripts: chunk
   * by ~20 min" rule). `extract.ts` does the chunking; this file only
   * renders whatever chunk it is given. */
  transcriptChunk: string
  /** The running summary carried in from every PREVIOUS chunk's own
   * `summary` answer — empty string for the first (or only) chunk. */
  previousSummary: string
  /** دستور جلسه / سرفصل — omitted entirely when not set, same convention
   * as `./shared.ts`'s `LiveAssistPromptInput.agenda`. */
  agenda: string | null
  chunkIndex: number
  totalChunks: number
}

const QUOTE_RULE = `برای هر مصوبه/تسک/پرسش/واژه، نقل‌قول دقیق (کلمه‌به‌کلمه، عیناً از همین متن) و زمان آن (ثانیه از ابتدای جلسه، عدد صحیح) را بده. اگر نقل‌قول دقیق در متن پیدا نشود آن ردیف بعداً حذف می‌شود — پس هرگز چیزی را که عیناً در متن نیست ننویس و نقل‌قول را خلاصه یا بازنویسی نکن.`

export function composeExtractPrompt(instruction: string, jsonContract: string, input: ExtractPromptInput): string {
  const parts = [instruction, QUOTE_RULE]
  if (input.agenda) {
    parts.push(`دستور/سرفصل:\n${input.agenda}`)
  }
  if (input.previousSummary) {
    parts.push(`خلاصه‌ی بخش‌های قبلی (تا پیش از این تکه):\n${input.previousSummary}`)
  }
  if (input.totalChunks > 1) {
    parts.push(
      `این بخش ${input.chunkIndex + 1} از ${input.totalChunks} بخش این جلسه است — خلاصه‌ی خروجی باید کل جلسه را تا این لحظه دربر بگیرد، نه فقط این بخش.`,
    )
  }
  parts.push(`متن این بخش (با برچسب زمانی [mm:ss]):\n${input.transcriptChunk}`)
  parts.push(jsonContract)
  return parts.join('\n\n')
}
