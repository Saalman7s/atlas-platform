'use strict';

const path = require('node:path');
const { spawn } = require('node:child_process');
const { readJobState } = require('./session-state');

// --- computeAnswerKeys -------------------------------------------------------

/**
 * SMO-M29 (6A). Pure, side-effect-free: turns the panel's answer selection
 * into the exact key-token sequence `lib/attach_answer.py` sends into the
 * pty, per the card's own spike findings:
 *
 *   - `cancel: true` always wins and returns `['esc']` alone, regardless of
 *     `questions`/`answers` — "لغو: Esc", no exceptions.
 *   - A single, non-multiSelect question has NO tab bar: `Enter` submits it
 *     immediately, so the sequence is `down`×index then `enter`. (Index 0
 *     is therefore just `['enter']`.)
 *   - Two or more questions, OR any multiSelect question (even alone), DO
 *     have a tab bar — one tab per question plus a trailing Submit tab:
 *       - multiSelect question: the cursor starts at option 0 and never
 *         resets between toggles within the SAME question. For each
 *         selected index, ascending, move down from wherever the cursor
 *         last stopped, then `enter` to toggle that option's checkbox.
 *       - single-select question inside a tab bar: `down`×index, `enter` —
 *         this selects but does NOT auto-advance the tab; `tab` is still
 *         required afterward.
 *       - after every question but the last: emit `tab` to move to the
 *         next question's own tab.
 *       - after the LAST question: emit `tab` (now lands on Submit) then
 *         `enter` to press it.
 *
 * Verified against the card's own measured example — multiSelect question
 * (3 options, select indices 0 and 2) followed by a single-select question
 * (index 0), which the card recorded as exactly:
 * `enter,down,down,enter,tab,enter,tab,enter`. This function reproduces
 * that sequence for that input (see `__checks__/answer-keys.check.js`).
 *
 * @param {{cancel: true} | {questions: {multiSelect: boolean}[], answers: number[][]}} input
 * @returns {string[]} tokens from the set `lib/attach_answer.py`'s `SEQ` understands
 *   (down, up, left, right, enter, tab, space, esc, ctrlz).
 */
function computeAnswerKeys(input) {
  if (input && input.cancel === true) {
    return ['esc'];
  }

  const { questions, answers } = input || {};
  if (!Array.isArray(questions) || questions.length === 0) {
    throw new Error('computeAnswerKeys: questions must be a non-empty array');
  }
  if (!Array.isArray(answers) || answers.length !== questions.length) {
    throw new Error('computeAnswerKeys: answers must be an array with one entry per question');
  }

  const hasTabBar = questions.length > 1 || questions.some((q) => q.multiSelect === true);

  if (!hasTabBar) {
    const indices = answers[0];
    if (!Array.isArray(indices) || indices.length !== 1 || !Number.isInteger(indices[0]) || indices[0] < 0) {
      throw new Error('computeAnswerKeys: a single non-multiSelect question needs exactly one non-negative answer index');
    }
    const index = indices[0];
    return [...Array(index).fill('down'), 'enter'];
  }

  const keys = [];
  questions.forEach((q, qi) => {
    const raw = answers[qi];
    if (!Array.isArray(raw) || raw.length === 0 || !raw.every((n) => Number.isInteger(n) && n >= 0)) {
      throw new Error(`computeAnswerKeys: question ${qi} needs at least one non-negative answer index`);
    }
    const indices = [...raw].sort((a, b) => a - b);

    if (q.multiSelect) {
      let pos = 0;
      for (const idx of indices) {
        for (let i = pos; i < idx; i++) keys.push('down');
        keys.push('enter');
        pos = idx;
      }
    } else {
      if (indices.length !== 1) {
        throw new Error(`computeAnswerKeys: question ${qi} is not multiSelect but got ${indices.length} answers`);
      }
      const idx = indices[0];
      for (let i = 0; i < idx; i++) keys.push('down');
      keys.push('enter');
    }

    if (qi < questions.length - 1) keys.push('tab');
  });
  keys.push('tab', 'enter');
  return keys;
}

// --- runAttachAnswer ---------------------------------------------------------

/**
 * Spawns `lib/attach_answer.py`, which attaches to the session's pty,
 * sends `keys`, and detaches — see that file's own docstring for why a
 * python pty client is the only mechanism the spike found that works
 * (`SendMessage` does not reach an `AskUserQuestion` prompt at all).
 *
 * `claudeBin`/`stationDir` are passed straight to the script's argv; never
 * inherited from this process's own environment — this service serves
 * three stations, and the script must attach using the SAME account the
 * target session itself is running under.
 *
 * Resolves (never rejects) `{ ok: true, stdout }` or `{ ok: false, error }` —
 * same "resolve, never throw" shape as `lib/wake.js`'s spawn helpers, so one
 * bad attach can't take the request down with an unhandled rejection.
 * `timeoutMs` guards against a stuck pty (e.g. a hung `claude attach`)
 * holding the per-short lock forever.
 */
function runAttachAnswer({ claudeBin, stationDir, short, keys, timeoutMs }) {
  return new Promise((resolve) => {
    const scriptPath = path.join(__dirname, 'attach_answer.py');
    const keysCsv = keys.join(',');

    let child;
    try {
      child = spawn('python3', [scriptPath, short, claudeBin, stationDir, keysCsv], {
        stdio: ['ignore', 'pipe', 'pipe'],
      });
    } catch (err) {
      resolve({ ok: false, error: `spawn failed: ${err.message}` });
      return;
    }

    let stdout = '';
    let stderr = '';
    let settled = false;

    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      child.kill('SIGKILL');
      resolve({ ok: false, error: `attach_answer.py timed out after ${timeoutMs}ms` });
    }, timeoutMs);

    child.stdout.on('data', (chunk) => {
      stdout += chunk;
    });
    child.stderr.on('data', (chunk) => {
      stderr += chunk;
    });
    child.on('error', (err) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve({ ok: false, error: `child process error: ${err.message}` });
    });
    child.on('close', (code) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (code !== 0) {
        resolve({ ok: false, error: `attach_answer.py exited with code ${code}: ${stderr.trim().slice(0, 500)}` });
        return;
      }
      resolve({ ok: true, stdout });
    });
  });
}

// --- pollUntilBlockCleared ----------------------------------------------------

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Card's own "شاهد، نه ادعا" rule, same as `lib/wake.js`'s evidence poll:
 * a clean `attach_answer.py` exit is not proof the question was actually
 * answered (the attach could have raced the prompt, or the keys could have
 * landed on the wrong tab). Polls `state.json` directly — the single
 * source of truth the GET endpoint itself reads — until `block` is gone, up
 * to `timeoutMs`. Returns `true`/`false`; never throws (a transient read
 * error just keeps polling until the deadline, same as `pollForWakeEvidence`).
 */
async function pollUntilBlockCleared({ stationDir, short, timeoutMs, intervalMs }) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    await sleep(intervalMs);
    try {
      const state = readJobState(stationDir, short);
      if (!state || !state.block) return true;
    } catch {
      // transient — keep polling, the deadline is the real backstop
    }
  }
  try {
    const state = readJobState(stationDir, short);
    if (!state || !state.block) return true;
  } catch {
    // fall through to false
  }
  return false;
}

// --- per-short lock ------------------------------------------------------

/**
 * Card: "قفل per-short (بی attach ی هم‌زمان روی یک سشن)". A second
 * `claude attach` on the same session while one is already mid-flight would
 * race the first for the pty's input — reject it outright rather than queue
 * it, same posture as claude-runner's own single in-memory `busy` boolean.
 * Keyed by `${station}/${short}` by the caller.
 */
const answerLocks = new Set();

function tryAcquireAnswerLock(key) {
  if (answerLocks.has(key)) return false;
  answerLocks.add(key);
  return true;
}

function releaseAnswerLock(key) {
  answerLocks.delete(key);
}

module.exports = {
  computeAnswerKeys,
  runAttachAnswer,
  pollUntilBlockCleared,
  tryAcquireAnswerLock,
  releaseAnswerLock,
};
