/**
 * Keyboard action decision for the Composer textarea.
 * Pure — no side effects, testable without DOM.
 *
 * Card SMO-M31/12
 */

export type ComposerKeyAction = 'send' | 'none'

/**
 * Decide what the composer should do when a key is pressed in the textarea.
 *
 * Rules (in priority order):
 * 1. Non-Enter key → 'none' (browser handles it).
 * 2. Enter during IME composition → 'none' (never interrupt the input method).
 * 3. Enter on a touch device → 'none' (soft-keyboard Enter = line break;
 *    send is button-only on mobile so there is no keyboard shortcut).
 * 4. Ctrl+Enter or Meta/Cmd+Enter on desktop → 'send'.
 * 5. Plain Enter on desktop → 'none' (insert a newline;
 *    send is via Ctrl+Enter or the send button, not bare Enter).
 */
export function composerKeyAction(
  key: string,
  opts: {
    ctrl: boolean
    meta: boolean
    isComposing: boolean
    isTouchDevice: boolean
  },
): ComposerKeyAction {
  if (key !== 'Enter') return 'none'
  if (opts.isComposing) return 'none'
  if (opts.isTouchDevice) return 'none'
  if (opts.ctrl || opts.meta) return 'send'
  return 'none'
}
