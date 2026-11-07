'use strict';

const { readJobState } = require('./session-state');
const { tailMessages } = require('./transcript');
const { runAttachAnswer } = require('./answer');
const config = require('../config');

/** Exact wording Claude Code's own CLI writes as the `type: "user"` turn
 * text right after a successful interrupt — confirmed by reading a real
 * transcript line (`…kalapix…zen-yonath-3157b2/0d344d1b-….jsonl:149`),
 * not assumed. Exported so a unit check can assert against the same
 * constant this module compares against. */
const INTERRUPT_TURN_TEXT = '[Request interrupted by user]';

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * SMO-M35/A. Sends `esc` into the target's own `claude attach` pty via
 * `lib/answer.js`'s `runAttachAnswer` — the SAME mechanism `/answer`
 * already uses to type into a blocked `AskUserQuestion` — to interrupt the
 * CURRENT turn without stopping the session. `keys: ['esc']` resolves to
 * `lib/attach_answer.py`'s own `SEQ.esc === '\x1b'` (confirmed by reading
 * that file's `SEQ` dict, per the card's own instruction — not assumed).
 *
 * 🔴 UNVERIFIED, flagged rather than guessed: whether one `esc` keypress
 * is actually enough to interrupt a running turn (vs. needing two, or some
 * other CLI-version-specific behaviour) is the card's own open question —
 * its suggested measurement is a live disposable session, the same pattern
 * `lib/attach_answer.py`'s own SMO-M31/10d header used. This worker could
 * not run that measurement: the worker contract's no-live-flow rule
 * (impl-worker-contract §6.1, EXC-M3 1405-08-05) forbids attaching to or
 * driving a real session from an implementation worker, and this card's
 * own acceptance-test line says the same ("مرورگر/dev نزن — سنجش را سعید
 * خودش روی nightly انجام می‌دهد"). `keys: ['esc']` (single) is implemented
 * as the card's stated default; if Saeed's own nightly run on 3019 finds a
 * single `esc` insufficient, `keys: ['esc', 'esc']` is the one line to
 * change here.
 *
 * Evidence, not a bare "clean pty exit" claim (`/answer`'s own "شاهد، نه
 * ادعا" rule): after a successful attach, polls up to
 * `config.interruptPollTimeoutMs` for either (a) `state.json`'s own
 * `state` leaving `'working'`, or (b) a fresh `type: "user"` turn in the
 * transcript reading exactly `INTERRUPT_TURN_TEXT` — confirmed real CLI
 * wording, read from a real transcript line, not guessed.
 *
 * Resolves (never throws) `{ ok, evidence }`, `evidence` one of
 * `'state_left_working' | 'interrupt_turn' | 'no_evidence'`; on an attach
 * failure, `{ ok: false, evidence: 'no_evidence', error }`.
 */
async function interruptSession({ claudeBin, stationDir, short }) {
  const attach = await runAttachAnswer({
    claudeBin,
    stationDir,
    short,
    keys: ['esc'],
    freeTexts: [],
    timeoutMs: config.answerSubprocessTimeoutMs,
  });

  if (!attach.ok) {
    return { ok: false, evidence: 'no_evidence', error: attach.error };
  }

  const deadline = Date.now() + config.interruptPollTimeoutMs;
  while (Date.now() < deadline) {
    await sleep(config.interruptPollIntervalMs);

    let state = null;
    try {
      state = readJobState(stationDir, short);
    } catch {
      // transient read error — keep polling, the deadline is the real backstop
    }

    if (state && state.state !== 'working') {
      return { ok: true, evidence: 'state_left_working' };
    }

    if (state && state.linkScanPath) {
      try {
        const recent = await tailMessages(state.linkScanPath, 6);
        if (recent.some((m) => m.type === 'user' && m.text === INTERRUPT_TURN_TEXT)) {
          return { ok: true, evidence: 'interrupt_turn' };
        }
      } catch {
        // transcript unreadable this tick — keep polling, try again next tick
      }
    }
  }

  return { ok: false, evidence: 'no_evidence' };
}

module.exports = { interruptSession, INTERRUPT_TURN_TEXT };
