'use strict';

/**
 * SMO-M30: removes every `--remote-control` and
 * `--remote-control-session-name-prefix` token from a flags array, in
 * all three forms the CLI accepts:
 *
 *   --remote-control=<value>                   (single embedded-value token)
 *   --remote-control                           (bare flag, no value — the
 *     measured real shape on this machine, wake.js line 94–96 comment)
 *   --remote-control <value>                   (two-token: flag + separate
 *     value that does NOT start with `-`)
 *
 * The two-token form is only stripped when the NEXT token is a plain value
 * (does not start with `-`). This matches the card's own measurement:
 * `['--remote-control', '--model', 'opus']` — `--model` starts with `-`,
 * so it is NOT consumed as a value; only `--remote-control` is stripped,
 * leaving `--model opus` intact.
 *
 * Returns a new array; never mutates the input. Non-array input returns [].
 */
function stripRemoteControl(flags) {
  if (!Array.isArray(flags)) return [];
  const result = [];
  for (let i = 0; i < flags.length; i++) {
    const el = flags[i];
    if (typeof el !== 'string') {
      result.push(el);
      continue;
    }

    // Single-token embedded-value forms.
    if (
      el.startsWith('--remote-control=') ||
      el.startsWith('--remote-control-session-name-prefix=')
    ) {
      continue; // drop token, no value to consume
    }

    // Bare-flag forms (with or without a separate value).
    if (el === '--remote-control' || el === '--remote-control-session-name-prefix') {
      const next = flags[i + 1];
      if (typeof next === 'string' && !next.startsWith('-')) {
        i++; // consume the separate value token too
      }
      continue; // drop the flag
    }

    result.push(el);
  }
  return result;
}

/**
 * Returns true when `flags` contains any `--remote-control` or
 * `--remote-control-session-name-prefix` token (in any form). Used by
 * `lib/wake.js` to decide whether to skip `claude respawn` (which replays
 * state.json's flags verbatim — there is no way to strip RC from that path)
 * and go straight to `claude --bg --resume` with the stripped flags.
 */
function hasRemoteControl(flags) {
  if (!Array.isArray(flags)) return false;
  return flags.some(
    (f) =>
      typeof f === 'string' &&
      (f === '--remote-control' ||
        f.startsWith('--remote-control=') ||
        f === '--remote-control-session-name-prefix' ||
        f.startsWith('--remote-control-session-name-prefix=')),
  );
}

module.exports = { stripRemoteControl, hasRemoteControl };
