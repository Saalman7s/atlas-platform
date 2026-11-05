/**
 * SMO-M33/8 — Pure helpers for the AskUserQuestion card.
 *
 * These are extracted from `components/session-chat.tsx` so they can be
 * tested in `__checks__/question-card.check.ts` without a React harness.
 *
 * None of them have side-effects; each is a plain function over plain data.
 */

/**
 * Resolve whether a question should be rendered as multi-select (checkboxes)
 * or single-select (radio).
 *
 * SMO-M33/8 item 1: `null` means the upstream has not yet read the terminal
 * screen to determine the question's shape — render as RADIO (safe default
 * that never silently turns a single-select into multi). Only `true` renders
 * checkboxes; `false` and `null` both render radio.
 *
 * Prior code: `q.multiSelect !== false` made null → multi, the wrong default.
 */
export function resolveIsMulti(multiSelect: boolean | null | undefined): boolean {
  return multiSelect === true
}

/**
 * Whether the question's shape is still unknown (the terminal hasn't been
 * read yet). Used to decide whether to show `questionCardShapeUnknownNote`.
 */
export function isShapeUnknown(multiSelect: boolean | null | undefined): boolean {
  return multiSelect === null || multiSelect === undefined
}

/**
 * Parse the `error` field from a 409 response body.
 *
 * SMO-M33/8 item 2: before this card every 409 collapsed to a bare
 * `{ questionChanged: true }` with no code, so the panel, audit log, and
 * the Persian message all lost which of the three upstream reasons fired.
 *
 * Returns the body's own `error` string when it is a non-empty string, or
 * `'question_changed'` as a safe fallback when the body is absent/malformed.
 * The result is never a user-facing string — it goes to `questionAnswerErrorFor`
 * in `strings.ts`, which maps it to Persian.
 */
export function parse409ErrorCode(body: unknown): string {
  if (
    body !== null &&
    typeof body === 'object' &&
    'error' in body &&
    typeof (body as Record<string, unknown>).error === 'string' &&
    (body as Record<string, unknown>).error !== ''
  ) {
    return (body as Record<string, unknown>).error as string
  }
  return 'question_changed'
}

/**
 * Returns `true` when the new snapshot is identical to the old one, meaning
 * the underlying question text and options have not changed and any
 * selections the user made are still valid.
 *
 * SMO-M33/8 item 3: on a 409 `question_shape_unknown` or `answer_in_progress`
 * the question itself did NOT change — only the shape is unresolved or a
 * concurrent answer is in-flight. Resetting the user's selections in that
 * case discards valid input. Keep them when the snapshot is the same.
 */
export function snapshotUnchanged(oldSnapshot: string, newSnapshot: string): boolean {
  return oldSnapshot === newSnapshot
}
