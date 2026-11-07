'use strict';

const path = require('node:path');
const crypto = require('node:crypto');
const { spawn } = require('node:child_process');
const { readJobState } = require('./session-state');
const { writeSecretTempFile, removeTempFile } = require('./tempfile');

// --- hashQuestionBlock --------------------------------------------------------

/**
 * SMO-M33/3. The ONE hash function every snapshot check in this service now
 * uses: `GET /question` and both checks inside `handleAnswer` (server.js),
 * plus `submitAnswerWithRetry`'s own re-check below. Before this card each
 * call site ran `crypto.createHash('sha256').update(JSON.stringify(block))`
 * straight on the RAW `block` read from `state.json`. SMO-M33/2 (`0a36f0f6`)
 * already suspected pure key-order drift on re-serialization; this card
 * asked for the real shape of `block` so the hash can be scoped to what
 * actually identifies a question, not to however the external daemon
 * happens to lay the object out.
 *
 * Real shape, measured live (not guessed): `state.json`'s own
 * `block.questions[i]` is `{question, options}` — ONLY. No `header`, no
 * `multiSelect`, no selection/tab/cursor state, no timestamp. Confirmed by
 * reading a live `block` directly, 70+ seconds into an open multiSelect
 * question with the CLI's own TUI rendering checkboxes on screen (station
 * zeynali, session `1cd43c85`, SMO-M31/10e's own measurement — see the
 * comment above `resolveQuestionShapes` below). In that same window the
 * transcript JSONL had gained ZERO lines — proof `block` is not a live
 * mirror of transcript state and is not being rewritten from keystrokes
 * either; nothing in the three cards that have now read `state.json` live
 * (10e, 10f, this one) has ever seen a field on `block` besides `questions`,
 * `question`, and `options`.
 *
 * `header`/`multiSelect` are never on `block` at all — they live ONLY in
 * the transcript's own `AskUserQuestion` tool_use `input`
 * (`findPendingAskUserQuestion`'s `pending` in transcript.js), confirmed
 * against the installed `claude` CLI binary's own embedded tool-schema
 * strings for `AskUserQuestion` (`question`, `header`, `options[].label`,
 * `options[].description`, `multiSelect` — read via `strings
 * /opt/claude/current/claude`, a static read of the binary, no live run).
 *
 * This hash deliberately does NOT fold `pending`'s `header`/`multiSelect`
 * in, even though the card asked for a projection that includes them:
 * `pending` comes from a SEPARATE, independently-lagging scan of the
 * transcript file — the exact race `resolveQuestionShapes` exists to
 * survive, where a question can sit open with `pending` still `null` well
 * after it started blocking. Between the panel's GET (pending unresolved,
 * `header`/`multiSelect` both `null`) and the user's POST seconds or
 * minutes later (pending now resolved, both now real values), that
 * resolution can flip while the SAME question is still open underneath it.
 * Folding it into THIS hash would reintroduce exactly the false "سوال عوض
 * شده" 409 this card exists to kill — just triggered by transcript lag
 * instead of key order. `block` itself carries no such lag (it is the live
 * source `handleAnswer` already trusts for "is a question even open" via
 * `block.questions.length`), so the hash stays scoped to what `block`
 * itself carries: `question` text and each option's `label`/`description`,
 * nothing else — built into a FRESH object here, never `JSON.stringify`ing
 * the caller's own object, so the daemon's own field order can never move
 * the hash either. `header`/`multiSelect` still reach the panel (GET
 * response, item 2 of this card) — just never through this hash.
 *
 * Returns `null` when `block` is not a valid block shape at all (caller
 * already treats that as "no question pending").
 */
function hashQuestionBlock(block) {
  if (!block || !Array.isArray(block.questions)) return null;
  const projected = block.questions.map((q) => ({
    question: q && typeof q.question === 'string' ? q.question : null,
    options: Array.isArray(q && q.options)
      ? q.options.map((o) => ({
          label: o && typeof o.label === 'string' ? o.label : null,
          description: o && typeof o.description === 'string' ? o.description : null,
        }))
      : [],
  }));
  return crypto.createHash('sha256').update(JSON.stringify(projected)).digest('hex');
}

// --- computeAnswerKeys -------------------------------------------------------

/**
 * SMO-M29 (6A) · SMO-M31/10 (free-text "دیگر" option) · SMO-M33/9+10
 * (multi-question key sequence rewrite).
 *
 * Pure, side-effect-free: turns the panel's answer selection into the exact
 * key-token sequence `lib/attach_answer.py` sends into the pty.
 *
 *   - `cancel: true` always wins and returns `['esc']` alone, regardless of
 *     `questions`/`answers` — "لغو: Esc", no exceptions.
 *   - A single, non-multiSelect question has NO tab bar: `Enter` submits it
 *     immediately, so the sequence is `down`×index then `enter`. (Index 0
 *     is therefore just `['enter']`.) Unchanged by SMO-M33/10 — this path
 *     was never part of the bug it fixes (no tab bar exists to overshoot),
 *     and SMO-M33/9's live measurements never touched it.
 *   - Two or more questions, OR any multiSelect question (even alone), DO
 *     have a tab bar. SMO-M33/9 measured live (CLI TUI, see card) and
 *     SMO-M33/10 measured five more disposable `claude --bg` sessions of
 *     its own (plain multiSelect alone; multiSelect+freetext alone;
 *     multiSelect+freetext followed by single-select; single-select then
 *     multiSelect; two plain single-selects) to pin down every case below:
 *
 *       - Enter on a single-select option SELECTS it and AUTO-ADVANCES the
 *         tab bar to the next tab — never needs (and must never get) an
 *         extra `tab` afterward. SMO-M33/9/10's own finding: the previous
 *         version of this function pushed a `tab` after every question
 *         unconditionally, which — for a single-select question — lands
 *         one key too far once that `tab`'s own auto-advance has already
 *         moved on; on the LAST question this overshoot doesn't move to a
 *         next tab, it moves the cursor on the "Review your answers"
 *         screen from "1. Submit answers" onto "2. Cancel", so the
 *         trailing `enter` the old code always sent next pressed CANCEL —
 *         this was the exact cause of a live "rejected" answer.
 *       - Enter on a multiSelect option only TOGGLES its checkbox — it
 *         never advances the tab bar. An explicit `tab` is required
 *         afterward, and ONLY after a multiSelect question (a single-select
 *         question must never get one, per the point above). The cursor
 *         starts at option 0 and never resets between toggles within the
 *         SAME question: for each selected index, ascending, move down
 *         from wherever the cursor last stopped, then `enter` to toggle.
 *       - Free text ("Type something." — the CLI appends it at index =
 *         optionCount, right after the last named option) in a
 *         SINGLE-SELECT question: move to that row (`down`×optionCount
 *         from the question's own top — `tab` resets the cursor there),
 *         type the text, `tab` (commits the text into the row; the cursor
 *         stays on the SAME tab — confirmed live, unlike a plain
 *         single-select pick, this is NOT yet a tab-bar advance), then
 *         `enter` (SELECTS the now-filled row, auto-advancing exactly like
 *         any other single-select pick, per the point above).
 *       - Free text in a MULTI-SELECT question — SMO-M33/10's own live
 *         measurement, previously undocumented: move to the row from
 *         wherever the cursor stopped after any checkbox toggles, type the
 *         text, `tab` (commits/checks the row — same as attach_answer.py's
 *         own docstring already documented), then an EXTRA `enter` that
 *         plain (non-freetext) multiSelect never needs. Without it, the
 *         row sits visibly checked but the tab bar does not actually
 *         advance — confirmed stuck on the SAME tab, live, both when the
 *         multiSelect+freetext question was alone and when another
 *         question followed it. Plain multiSelect's own `tab` alone
 *         already advances (no extra `enter`) — same session, same run,
 *         directly contrasted.
 *       - After the LAST question's own key(s) above, the CLI shows a
 *         "Review your answers" screen with the cursor already on
 *         "1. Submit answers" — confirmed for N≥2 (any mix) and for N=1
 *         WITH free text; a single-select auto-advance lands on it
 *         directly (no separate "Submit" bar item in between), while a
 *         plain multiSelect's own `tab` also lands straight on it (no
 *         freetext ⇒ no extra `enter` needed to get there either). ONE
 *         `enter` here always submits — never a `tab` first (that is
 *         exactly the overshoot bug above), never a second `tab`+`enter`
 *         pair. The ONLY measured case that skips this screen entirely is
 *         N=1, no free text, where the question's own key(s) already fully
 *         submit (e.g. a lone plain multiSelect's `tab,enter`) — pushing
 *         yet another `enter` there would be a stray keystroke into
 *         whatever comes next (the chat composer). This function still
 *         pushes the trailing `enter` unconditionally in THAT case too,
 *         because it is the SAME key that already finishes a lone plain
 *         multiSelect's own `tab` (measured: `tab,enter` — not `tab`
 *         alone) — there is exactly one tab-bar shape, not two.
 *
 * "دیگر" / free-text option (SMO-M31/10) — measured on live sessions
 * (see HANDOFF for the exact session IDs):
 *
 *   The CLI appends a "Type something." option at index = optionCount (after
 *   all the named options). When the cursor lands on it, typing characters
 *   DIRECTLY (no Enter first) fills an inline editor.
 *
 *   `'__ft:N__'` markers are NOT sent verbatim — `runAttachAnswer` writes the
 *   actual text to a 0600 temp file and passes its path to `attach_answer.py`,
 *   which reads it and types character-by-character (handles multi-byte UTF-8
 *   and Persian text correctly).
 *
 * Verified against the card's own measured example (SMO-M33/10) —
 * `[single, multi, single+freetext, multi... no, single]`, answers
 * `[1],[0,2],[],[1]`, free text on Q3 — produces exactly:
 * `down,enter,enter,down,down,enter,tab,down,down,down,__ft:2__,tab,enter,
 * down,enter,enter` (see `__checks__/answer-keys.check.js`).
 *
 * @param {{cancel: true} | {
 *   questions: {multiSelect: boolean, optionCount?: number}[],
 *   answers: number[][],
 *   freeTexts?: (string|null|undefined)[]
 * }} input
 * @returns {string[]} tokens — either named keys from `attach_answer.py`'s
 *   `SEQ` dict, or `'__ft:N__'` free-text markers (resolved by runAttachAnswer).
 */
function computeAnswerKeys(input) {
  if (input && input.cancel === true) {
    return ['esc'];
  }

  const { questions, answers, freeTexts } = input || {};
  if (!Array.isArray(questions) || questions.length === 0) {
    throw new Error('computeAnswerKeys: questions must be a non-empty array');
  }
  if (!Array.isArray(answers) || answers.length !== questions.length) {
    throw new Error('computeAnswerKeys: answers must be an array with one entry per question');
  }

  // ft[qi] = non-null, non-undefined string ⇒ "دیگر" was selected for question qi.
  const ft = Array.isArray(freeTexts) && freeTexts.length === questions.length ? freeTexts : null;

  const hasTabBar = questions.length > 1 || questions.some((q) => q.multiSelect === true);

  if (!hasTabBar) {
    // Single single-select question (no tab bar).
    const freeText = ft?.[0];
    if (freeText !== null && freeText !== undefined) {
      // "دیگر" selected: navigate to "Type something." at index = optionCount,
      // insert the free-text marker, then Enter to submit.
      const N = questions[0].optionCount;
      if (typeof N !== 'number' || N < 0) {
        throw new Error('computeAnswerKeys: optionCount is required on questions when freeTexts is used');
      }
      return [...Array(N).fill('down'), '__ft:0__', 'enter'];
    }
    // Regular option selected.
    const indices = answers[0];
    if (!Array.isArray(indices) || indices.length !== 1 || !Number.isInteger(indices[0]) || indices[0] < 0) {
      throw new Error('computeAnswerKeys: a single non-multiSelect question needs exactly one non-negative answer index');
    }
    const index = indices[0];
    return [...Array(index).fill('down'), 'enter'];
  }

  // Tab bar case.
  const keys = [];
  questions.forEach((q, qi) => {
    const freeText = ft?.[qi];
    const hasFreeText = freeText !== null && freeText !== undefined;
    const raw = answers[qi];

    // Validation: for a question without free text, at least one answer
    // index is required.  With free text, the indices array may be empty
    // (only "دیگر" selected, no checkboxes ticked).
    if (!Array.isArray(raw)) {
      throw new Error(`computeAnswerKeys: question ${qi} answers must be an array`);
    }
    if (!hasFreeText && raw.length === 0) {
      throw new Error(`computeAnswerKeys: question ${qi} needs at least one non-negative answer index`);
    }
    if (raw.length > 0 && !raw.every((n) => Number.isInteger(n) && n >= 0)) {
      throw new Error(`computeAnswerKeys: question ${qi} answer indices must be non-negative integers`);
    }

    const indices = [...raw].sort((a, b) => a - b);

    if (q.multiSelect) {
      let pos = 0;
      for (const idx of indices) {
        for (let i = pos; i < idx; i++) keys.push('down');
        keys.push('enter');
        pos = idx;
      }
      if (hasFreeText) {
        // Navigate from cursor position to "Type something." at index = optionCount.
        const N = q.optionCount;
        if (typeof N !== 'number' || N < 0) {
          throw new Error('computeAnswerKeys: optionCount is required on questions when freeTexts is used');
        }
        for (let i = pos; i < N; i++) keys.push('down');
        keys.push(`__ft:${qi}__`);
        keys.push('tab');
        // SMO-M33/10 (measured live, three disposable sessions, including
        // this exact question both alone and followed by another one): a
        // multiSelect question's own "Type something." row only actually
        // advances the tab bar on the key AFTER `tab` being another
        // `enter` — without it the row sits visibly checked but the
        // cursor stays stuck on the SAME tab. Plain (non-freetext)
        // multiSelect below needs no such extra key; its own `tab` alone
        // already advances (directly contrasted, same measurement run).
        keys.push('enter');
      } else {
        // SMO-M33/9/10: explicit `tab` always required after a multiSelect
        // question — Enter here only ever toggles a checkbox, it never
        // auto-advances the tab bar the way a single-select pick does.
        keys.push('tab');
      }
    } else {
      // single-select — SMO-M33/9/10: Enter here always SELECTS and
      // AUTO-ADVANCES the tab bar; never followed by an extra `tab`
      // (overshoot bug this card fixes — see this function's own
      // docstring).
      if (hasFreeText) {
        // Navigate to "Type something." at index = optionCount from pos 0.
        // (Tab resets the cursor to the top of each question in the tab bar.)
        const N = q.optionCount;
        if (typeof N !== 'number' || N < 0) {
          throw new Error('computeAnswerKeys: optionCount is required on questions when freeTexts is used');
        }
        for (let i = 0; i < N; i++) keys.push('down');
        keys.push(`__ft:${qi}__`);
        keys.push('tab'); // commits the text into the row; cursor stays on the SAME tab.
        keys.push('enter'); // selects the now-filled row — auto-advances, same as any single-select pick.
      } else {
        if (indices.length !== 1) {
          throw new Error(`computeAnswerKeys: question ${qi} is not multiSelect but got ${indices.length} answers`);
        }
        const idx = indices[0];
        for (let i = 0; i < idx; i++) keys.push('down');
        keys.push('enter');
      }
    }
  });

  // SMO-M33/9/10 (measured live, five disposable sessions covering every
  // shape: N=1 plain multiSelect, N=1 multiSelect+freetext, N=2 ending in
  // single-select, N=2 ending in multiSelect, N=2 multiSelect+freetext
  // then single-select): exactly ONE Enter here, unconditionally — never a
  // `tab` first (that is the overshoot bug: it lands on "2. Cancel" on the
  // "Review your answers" screen instead of "1. Submit answers"), never a
  // second `tab`+`enter` pair (the old `anyFreeText` logic assumed two).
  // This is the SAME key whether it submits the "Review" screen that
  // appears for every N≥2 flow or any N=1 flow that used free text, or
  // whether — the one case with no Review screen at all, N=1 with no free
  // text — it is simply the second half of a lone plain multiSelect's own
  // measured `tab,enter` (not `tab` alone). There is one tab-bar shape
  // here, not a special case per N.
  keys.push('enter');
  return keys;
}

// --- resolveQuestionShapes ---------------------------------------------------

/**
 * SMO-M31/10e. Pure, side-effect-free: decides whether `multiSelect` is
 * KNOWN for every question in `blockQuestions` (`state.json`'s own
 * `block.questions`, each `{question, options}`) before `handleAnswer`
 * commits to a key sequence.
 *
 * Measured live for this card (station `zeynali`, haiku, session
 * `1cd43c85`): `state.json`'s `block` carries ONLY `question`/`options` —
 * confirmed by reading it directly, mid-block, 70+ seconds into an open
 * multiSelect question, with the CLI's own TUI showing checkboxes live in
 * `claude attach`. In that same window the transcript JSONL had gained
 * ZERO lines and contained no `AskUserQuestion` tool_use at all — not "a
 * 20s lag", simply not written yet. So `state.json` is not a second
 * source for `multiSelect`; it is confirmed to never carry it, and the
 * transcript (`findPendingAskUserQuestion`'s `pending` array, passed in
 * here) remains the ONLY source there is.
 *
 * Given that, the card's "لازم: دوم را حدس نزن" rule becomes: when
 * `pending` is missing a question, or that question's `multiSelect` is not
 * a real boolean, this function does not guess `false` — it reports the
 * whole answer as `unknown`, and the caller must fail the request closed
 * (never send keys built on a guess) rather than resolve some questions
 * and guess the rest.
 *
 * Returns `{ ok: true, questions: [{multiSelect, optionCount}, ...] }` when
 * every question's `multiSelect` is a real boolean, or `{ ok: false }`
 * when any single one is not — deliberately all-or-nothing, since
 * `computeAnswerKeys` builds one key sequence across all questions and a
 * wrong guess on question 2 can misfire question 1's own keys too (the
 * tab bar is shared).
 */
function resolveQuestionShapes({ blockQuestions, pending }) {
  if (!Array.isArray(blockQuestions)) return { ok: false };
  const questions = [];
  for (let i = 0; i < blockQuestions.length; i++) {
    const t = pending && pending[i];
    if (!t || typeof t.multiSelect !== 'boolean') return { ok: false };
    const q = blockQuestions[i];
    questions.push({
      multiSelect: t.multiSelect,
      optionCount: Array.isArray(q && q.options) ? q.options.length : 0,
    });
  }
  return { ok: true, questions };
}

// --- parseQuestionShapeFromScreen --------------------------------------------

/**
 * SMO-M31/10f. Pure, side-effect-free: determines `multiSelect` for a
 * SINGLE pending question straight from `claude attach`'s own rendered
 * screen, for the one case `resolveQuestionShapes` above cannot resolve —
 * the transcript hasn't caught up yet (10e's own measured race: a
 * freshly-opened question can sit live and interactive on screen for 70+
 * seconds before its `AskUserQuestion` tool_use line is even written to
 * the transcript JSONL). 10e's fix made that race fail EVERY answer with
 * `question_shape_unknown`, including single-select questions that used
 * to just work on the old, unsafe `multiSelect: false` default — a
 * regression this function exists to undo without resurrecting the guess.
 *
 * Measured live (station zeynali, haiku, `--permission-mode
 * bypassPermissions`, disposable sessions `c885ddba` [single-select, 2
 * options] and `8d8749a5` [multiSelect, 3 options], SMO-M31/10f): the TUI
 * renders a literal `[]` (optionally `[ ]`) checkbox glyph directly before
 * EVERY option — including the synthetic "Type something." entry — ONLY
 * when the question is `multiSelect`. A plain single-select question's
 * screen never contains that glyph anywhere, in either the options list or
 * its own tab-bar ("✔Submit" tab, also multiSelect-only). Both markers are
 * plain ASCII, so neither can collide with a Persian (or any other
 * language) header/option label — unlike a text-based heuristic, this one
 * does not depend on the question's own wording at all.
 *
 * Deliberately scoped to EXACTLY ONE question: `block.questions.length`
 * is already known and reliable (`state.json`, never racy), so the caller
 * only reaches for this when there is one question to read. More than one
 * question needs per-tab navigation to see each question's own options
 * (only the ACTIVE tab's options are drawn at any one time) — out of
 * scope here; those stay on the transcript-only path and fail closed
 * exactly as 10e left them, same as before this card.
 *
 * Fails closed (`{ ok: false }`) — never guesses — when `questionCount` is
 * not exactly 1, or the screen text doesn't even contain the question
 * UI's own footer ("Enter to select"), meaning the capture is empty,
 * garbled, or caught the wrong screen entirely.
 *
 * @param {string} screenText - ANSI-stripped text `runAttachAnswer` (or an
 *   equivalent `attach_answer.py` run with `keys: []`, pure peek/drain, no
 *   keys sent) returned as its own `stdout`.
 * @param {number} questionCount - `block.questions.length` from the
 *   caller's own just-re-read, snapshot-matched state.
 * @returns {{ok: true, questions: [{multiSelect: boolean}]} | {ok: false}}
 */
function parseQuestionShapeFromScreen(screenText, questionCount) {
  if (questionCount !== 1) return { ok: false };
  if (typeof screenText !== 'string' || !screenText.includes('Enter to select')) {
    return { ok: false };
  }
  const multiSelect = /\[\s?\]/.test(screenText);
  return { ok: true, questions: [{ multiSelect }] };
}

// --- parseQuestionShapesFromTabScreens ---------------------------------------

/**
 * SMO-M33/7. `parseQuestionShapeFromScreen` above is deliberately scoped to
 * ONE question — an N>1 `AskUserQuestion` tab bar only ever renders the
 * ACTIVE tab's own options, so resolving every question's `multiSelect`
 * needs one capture per tab. `lib/attach_peek_tabs.py` (SMO-M33/5 item 1)
 * is that capture: it prints exactly `n` blocks, `===CAPTURE i===` followed
 * by the ANSI-stripped screen text for question `i`, 0-indexed, already in
 * index order (see that script's own docstring for why — it captures the
 * last tab on ONE step backward from Submit rather than forward, because a
 * forward `tab` into the last question never finishes rendering its own
 * footer, but still PRINTS that capture in its natural index slot before
 * walking the rest of the way back to tab 0).
 *
 * `screens` is that script's raw `stdout`. Same fail-closed posture as
 * `parseQuestionShapeFromScreen`: a missing capture, or one whose text
 * lacks the question UI's own "Enter to select" footer (meaning the
 * capture was empty, truncated, or landed on the wrong screen), fails the
 * WHOLE result (`{ok: false}`) rather than guessing that one question —
 * `computeAnswerKeys` builds one key sequence across every question off a
 * shared tab bar, so a wrong guess on question 2 can misfire question 1's
 * keys too, same reasoning `resolveQuestionShapes`'s own docstring gives
 * for its own all-or-nothing return.
 *
 * @param {string} screens - raw stdout from `attach_peek_tabs.py`.
 * @param {number} n - `block.questions.length`; must be >= 2 (the tab-bar
 *   case — a single question has no tab bar, see `parseQuestionShapeFromScreen`).
 * @returns {{ok: true, questions: [{multiSelect: boolean}, ...]} | {ok: false}}
 */
function parseQuestionShapesFromTabScreens(screens, n) {
  if (typeof screens !== 'string' || !Number.isInteger(n) || n < 2) return { ok: false };

  const captures = new Map();
  const re = /===CAPTURE (\d+)===\n([\s\S]*?)(?=\n?===CAPTURE \d+===|$)/g;
  let m;
  while ((m = re.exec(screens)) !== null) {
    captures.set(Number(m[1]), m[2]);
  }

  const questions = [];
  for (let i = 0; i < n; i++) {
    const text = captures.get(i);
    if (typeof text !== 'string' || !text.includes('Enter to select')) return { ok: false };
    questions.push({ multiSelect: /\[\s?\]/.test(text) });
  }
  return { ok: true, questions };
}

// --- peekQuestionTabs ---------------------------------------------------------

/**
 * Spawns `lib/attach_peek_tabs.py` — same spawn posture as `runAttachAnswer`
 * (`python3 -I`, fixed argv, `stdio: ['ignore', 'pipe', 'pipe']`, a hard
 * `timeoutMs` kill, resolve-never-reject) but simpler: no keys, no
 * free-text temp files — this script only ever reads, never types a
 * character. `claudeBin`/`stationDir` are passed straight through for the
 * same multi-station reason `runAttachAnswer`'s own docstring gives.
 *
 * `questionCount` must be the caller's own just-verified `block.questions
 * .length` (>= 2 — the script itself refuses `< 2` with exit 2, see its
 * docstring); `wait1Seconds`/`perTabWaitSeconds` default to the script's
 * own defaults (4s / 2.5s) when omitted.
 */
function peekQuestionTabs({ claudeBin, stationDir, short, questionCount, wait1Seconds, perTabWaitSeconds, timeoutMs }) {
  return new Promise((resolve) => {
    const scriptPath = path.join(__dirname, 'attach_peek_tabs.py');
    const argv = ['-I', scriptPath, short, claudeBin, stationDir, String(questionCount)];
    if (typeof wait1Seconds === 'number' && wait1Seconds > 0) {
      argv.push(String(wait1Seconds));
      if (typeof perTabWaitSeconds === 'number' && perTabWaitSeconds > 0) argv.push(String(perTabWaitSeconds));
    }

    let child;
    try {
      child = spawn('python3', argv, { stdio: ['ignore', 'pipe', 'pipe'] });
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
      resolve({ ok: false, error: `attach_peek_tabs.py timed out after ${timeoutMs}ms` });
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
        resolve({ ok: false, error: `attach_peek_tabs.py exited with code ${code}: ${stderr.trim().slice(0, 500)}` });
        return;
      }
      resolve({ ok: true, stdout });
    });
  });
}

/**
 * Bound on `peekQuestionTabs`'s own run, scaled to `n` — the script's own
 * docstring measures roughly `2*n` per-tab waits (forward pass to n-2,
 * two more unsatisfying-captured steps onto n-1 then Submit, one
 * backward capture of n-1, then n more backward steps to tab 0) plus one
 * `wait1Seconds` up front. A fixed timeout sized for 2 questions would
 * kill a 4-question peek mid-walk, leaving the cursor in an unknown tab
 * (see that script's own docstring, "second measured fact") — scale with
 * `n` instead of guessing one constant for every question count.
 */
function computeTabPeekTimeoutMs(n, { tabPeekWait1Seconds, tabPeekPerTabWaitSeconds, tabPeekTimeoutBufferMs }) {
  const wait1 = typeof tabPeekWait1Seconds === 'number' ? tabPeekWait1Seconds : 4;
  const perTab = typeof tabPeekPerTabWaitSeconds === 'number' ? tabPeekPerTabWaitSeconds : 2.5;
  const buffer = typeof tabPeekTimeoutBufferMs === 'number' ? tabPeekTimeoutBufferMs : 8000;
  return Math.round((wait1 + 2 * n * perTab) * 1000) + buffer;
}

// --- peekQuestionShapes --------------------------------------------------------

/**
 * SMO-M33/7. The ONE read-only shape peek every caller (GET's async
 * kickoff, POST's synchronous last resort) now goes through — single-tab
 * (`parseQuestionShapeFromScreen`, card 10f) for one question, per-tab
 * (`parseQuestionShapesFromTabScreens` above, card 33/5+33/7) for N>=2.
 * Deliberately does NOT touch the per-session answer lock or the shape
 * cache — callers decide both: `handleAnswer` (server.js) already holds
 * `tryAcquireAnswerLock`'s lock for the whole POST and calls this
 * directly; `handleQuestion`'s GET kickoff acquires that SAME lock itself
 * first (so a peek can never race a real answer attach for the same pty,
 * and a lock already held by either one blocks a second peek from ever
 * starting — "never start a second peek" per the card).
 *
 * Re-verifies the snapshot RIGHT AFTER the peek, same "re-check before
 * trusting" rule `handleAnswer`'s own single-question peek already applied
 * (SMO-M31/10f/10e) — the attach took real seconds; a question that
 * changed or cleared underneath it must never be cached or answered
 * against a stale shape. Returns `{ok: false}` on any failure (peek
 * error, garbled/incomplete capture, or a snapshot mismatch after the
 * fact) — fail closed, never guess.
 *
 * @returns {Promise<{ok: true, questions: [{multiSelect, optionCount}, ...]} | {ok: false}>}
 */
async function peekQuestionShapes({ claudeBin, stationDir, short, block, snapshot, config }) {
  const n = Array.isArray(block && block.questions) ? block.questions.length : 0;
  if (n < 1) return { ok: false };

  let screenShapes;
  if (n === 1) {
    const peek = await runAttachAnswer({
      claudeBin,
      stationDir,
      short,
      keys: [],
      freeTexts: null,
      timeoutMs: config.answerPeekTimeoutMs,
      wait1Seconds: config.answerPeekWait1Seconds,
    });
    if (!peek.ok) return { ok: false };
    screenShapes = parseQuestionShapeFromScreen(peek.stdout, n);
  } else {
    const peek = await peekQuestionTabs({
      claudeBin,
      stationDir,
      short,
      questionCount: n,
      wait1Seconds: config.tabPeekWait1Seconds,
      perTabWaitSeconds: config.tabPeekPerTabWaitSeconds,
      timeoutMs: computeTabPeekTimeoutMs(n, config),
    });
    if (!peek.ok) return { ok: false };
    screenShapes = parseQuestionShapesFromTabScreens(peek.stdout, n);
  }
  if (!screenShapes.ok) return { ok: false };

  let stateAfterPeek;
  try {
    stateAfterPeek = readJobState(stationDir, short);
  } catch {
    return { ok: false };
  }
  const blockAfterPeek = stateAfterPeek && stateAfterPeek.block;
  if (hashQuestionBlock(blockAfterPeek) !== snapshot) return { ok: false };

  const questions = screenShapes.questions.map((q, i) => ({
    multiSelect: q.multiSelect,
    optionCount: Array.isArray(block.questions[i] && block.questions[i].options)
      ? block.questions[i].options.length
      : 0,
  }));
  return { ok: true, questions };
}

// --- computeAnswerSubmitTimeoutMs --------------------------------------------

/**
 * SMO-M34/D — Canonical timeout for a `submitAnswerWithRetry` / `runAttachAnswer`
 * call.  Scales with BOTH the number of questions (existing factor, via
 * `config.answerSubprocessTimeoutMsFor`) AND the total length of any free-text
 * answers (new factor — `attach_answer.py` writes the full text as a single
 * `os.write`, so there is no per-character delay, but the pty may need extra
 * drain time for large pastes).
 *
 * Lives here (answer.js) rather than in config.js because it needs to inspect
 * `freeTexts` — a runtime value, not a tuneable constant.  `config` is
 * injected so the function stays pure and testable without a real config
 * object.
 *
 * @param {{ questionCount: number, freeTexts?: (string|null|undefined)[]|null }} opts
 * @param {{ answerSubprocessTimeoutMsFor: (n: number) => number, answerFreeTextTimeoutPerKbMs: number }} config
 * @returns {number} timeout in milliseconds
 */
function computeAnswerSubmitTimeoutMs({ questionCount, freeTexts }, config) {
  const base = config.answerSubprocessTimeoutMsFor(questionCount);
  const totalChars = Array.isArray(freeTexts)
    ? freeTexts.reduce((sum, t) => sum + (typeof t === 'string' ? t.length : 0), 0)
    : 0;
  const perKbMs = typeof config.answerFreeTextTimeoutPerKbMs === 'number'
    ? config.answerFreeTextTimeoutPerKbMs
    : 2_000;
  const textBudget = Math.ceil(totalChars / 1000) * perKbMs;
  return base + textBudget;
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
 *
 * SMO-M31/10b: `keys` may contain `'__ft:N__'` markers from
 * `computeAnswerKeys` — each is resolved HERE, before spawn, to a secret
 * 0600 temp file (`lib/tempfile.js`'s `writeSecretTempFile`, same contract
 * `lib/attach-send.js`'s caller already uses for message text) carrying
 * `freeTexts[N]`'s actual value. Only that file's PATH crosses into argv as
 * `file:<path>` — the Persian/free text itself never appears on this
 * process's or `attach_answer.py`'s own command line (`ps` visibility),
 * same anti-argv posture `server.js`'s own comment requires for every write
 * verb that carries Saeed's own text. Every temp file is removed in a
 * `finally`-equivalent (every settle path below), not just the happy one —
 * a leftover file under `os.tmpdir()` is itself the leak this scheme exists
 * to avoid.
 *
 * SMO-M31/10f: `keys: []` (no tokens at all) is a valid, deliberate call
 * shape — `attach_answer.py` then sends nothing and just drains, i.e. a
 * read-only "peek" at the live screen. `wait1Seconds`, passed through as
 * the script's own optional 6th argv when given, shortens that peek's
 * first drain below the script's own 6s default — there is nothing to
 * type, so nothing to wait out beyond the screen rendering once.
 */
function runAttachAnswer({ claudeBin, stationDir, short, keys, freeTexts, timeoutMs, wait1Seconds }) {
  return new Promise((resolve) => {
    const scriptPath = path.join(__dirname, 'attach_answer.py');

    const tempFiles = [];
    let resolvedKeys;
    try {
      resolvedKeys = keys.map((token) => {
        const m = /^__ft:(\d+)__$/.exec(token);
        if (!m) return token;
        const qi = Number(m[1]);
        const text = Array.isArray(freeTexts) ? freeTexts[qi] : undefined;
        if (typeof text !== 'string' || text.length === 0) {
          throw new Error(`runAttachAnswer: missing free text for question ${qi}`);
        }
        const filePath = writeSecretTempFile('session-console-answer', text);
        tempFiles.push(filePath);
        return `file:${filePath}`;
      });
    } catch (err) {
      resolve({ ok: false, error: err.message });
      return;
    }

    const keysCsv = resolvedKeys.join(',');
    const cleanupTempFiles = () => {
      for (const f of tempFiles) removeTempFile(f);
    };

    let child;
    try {
      // `-I`: same isolated-interpreter posture `lib/attach-send.js` already
      // uses for its own `attach_send.py` spawn — no PYTHONPATH/user
      // site-packages from this process's environment can shadow a stdlib
      // module the script imports.
      const argv = ['-I', scriptPath, short, claudeBin, stationDir, keysCsv];
      if (typeof wait1Seconds === 'number' && wait1Seconds > 0) argv.push(String(wait1Seconds));
      child = spawn('python3', argv, {
        stdio: ['ignore', 'pipe', 'pipe'],
      });
    } catch (err) {
      cleanupTempFiles();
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
      cleanupTempFiles();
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
      cleanupTempFiles();
      resolve({ ok: false, error: `child process error: ${err.message}` });
    });
    child.on('close', (code) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      cleanupTempFiles();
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

// --- submitAnswerWithRetry ----------------------------------------------------

/**
 * SMO-M31/10g. Wraps ONE submit-then-poll cycle (what `handleAnswer`
 * previously did inline, straight to `sendJson`) with a SINGLE bounded
 * retry for the one failure shape this card set out to reproduce: the
 * `attach_answer.py` child exits 0 (`sendResult.ok: true` — the pty attach
 * itself worked) but `pollUntilBlockCleared` times out anyway, i.e. a
 * clean exit that is NOT proof the keys actually registered (this
 * module's own "شاهد، نه ادعا" rule, taken one step further: a single
 * missed confirmation is not proof the question is unanswerable either).
 * Card's own live reproduction (12 runs, station zeynali, haiku, the
 * SMO-M31/10f screen-peek path under the exact transcript-lag race) never
 * reproduced a deterministic logic error in the key sequence itself —
 * every run cleared on the FIRST attempt. This retry exists for whatever
 * residual flake a shared, loaded machine can still produce (a slow
 * render, a missed byte), without resurrecting the "guess and hope"
 * posture the rest of this file refuses elsewhere.
 *
 * Resending the exact same `keys` into a brand-new attach is only SAFE
 * when the question is still provably the SAME one the caller computed
 * `keys` for — a fresh attach always starts its cursor at option 0 (never
 * carries over position from a previous attach), so the identical
 * sequence is correct again for the identical question, but would be
 * actively dangerous (typing/enter-ing into whatever the session moved on
 * to) if the question already changed or cleared. Before every retry this
 * re-reads `state.json` and re-hashes `block` against `snapshotExpected`
 * — if the block is gone, the first attempt actually worked (the earlier
 * poll's own window just missed it) and this reports `ok: true` without
 * sending anything again; if the block changed, this refuses with
 * `question_changed` rather than guessing.
 *
 * Not retried: a `sendResult.ok: false` (the attach/pty itself failed —
 * retrying a broken mechanism is not this function's job) short-circuits
 * immediately, same as before this card.
 */
async function submitAnswerWithRetry({
  runAttachAnswer: runAttach,
  pollUntilBlockCleared: poll,
  readJobState: readState,
  claudeBin,
  stationDir,
  short,
  keys,
  freeTexts,
  snapshotExpected,
  submitTimeoutMs,
  pollTimeoutMs,
  pollIntervalMs,
  maxAttempts = 2,
}) {
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const sendResult = await runAttach({
      claudeBin,
      stationDir,
      short,
      keys,
      freeTexts,
      timeoutMs: submitTimeoutMs,
    });
    if (!sendResult.ok) {
      return { ok: false, reason: sendResult.error };
    }

    const cleared = await poll({ stationDir, short, timeoutMs: pollTimeoutMs, intervalMs: pollIntervalMs });
    if (cleared) return { ok: true, attempts: attempt };
    if (attempt === maxAttempts) return { ok: false, reason: 'block_not_cleared' };

    let state;
    try {
      state = readState(stationDir, short);
    } catch {
      // Transient read error right at the retry decision point — fail
      // the same way the un-retried path always did, never guess.
      return { ok: false, reason: 'block_not_cleared' };
    }
    const block = state && state.block;
    if (!block) return { ok: true, attempts: attempt }; // cleared after all; the poll's own window just missed it.
    const snapshotNow = hashQuestionBlock(block);
    if (snapshotNow !== snapshotExpected) return { ok: false, reason: 'question_changed' };
    // Same question, still open — safe to resend the identical keys into a fresh attach.
  }
  return { ok: false, reason: 'block_not_cleared' };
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
  hashQuestionBlock,
  computeAnswerKeys,
  computeAnswerSubmitTimeoutMs,
  resolveQuestionShapes,
  parseQuestionShapeFromScreen,
  parseQuestionShapesFromTabScreens,
  peekQuestionTabs,
  peekQuestionShapes,
  runAttachAnswer,
  pollUntilBlockCleared,
  submitAnswerWithRetry,
  tryAcquireAnswerLock,
  releaseAnswerLock,
};
