'use strict';

const path = require('node:path');

/**
 * Tunable constants that are NOT env vars — same split as
 * services/claude-runner/config.js: values that are policy, not per-machine
 * facts, live here so server.js stays about wiring, not magic numbers.
 *
 * Card 27 (docs/smart-org/tasks/chat/cards/27.md) fixes every one of these;
 * none is an open question the way claude-runner's cwd/permissionMode were.
 */
module.exports = {
  // 🔴 Card's hard limit: this service binds loopback ONLY. The default is
  // the one safe value; SESSION_CONSOLE_HOST may only override it to another
  // loopback spelling. Anything else (0.0.0.0, 172.17.0.1 — the runner's own
  // bridge address, explicitly called out in the card as forbidden here —
  // or any LAN/WG address) is refused at startup, not bound and hoped about.
  defaultHost: '127.0.0.1',
  allowedHosts: new Set(['127.0.0.1', 'localhost', '::1']),

  // Measured free (card 27's `must:`); 4030-4032 are claude-runner's stations.
  defaultPort: 4033,

  // Card's kill switch. Absence of the file = console on.
  defaultStateFile: '/etc/atlas/session-console.state',

  // `station` is a KEY into the server-side SESSION_CONSOLE_STATIONS list,
  // never a filesystem path from HTTP — this regex is what makes that true.
  stationKeyPattern: /^[a-z][a-z0-9_-]{0,31}$/,

  // `claude agents --json --all`'s own short id format.
  shortIdPattern: /^[0-9a-f]{8}$/,

  // Chain name pattern, ported from aatilis_ops/tools/claude-sessions/
  // role_addr.py's `r"\(" + re.escape(role) + r"-M(\d+)\)\s*$"`, generalised
  // here to extract the code instead of matching one known role.
  chainNamePattern: /\(([A-Za-z][A-Za-z0-9]*)-M(\d+)\)\s*$/,

  // role_addr.py's DEAD set — a chain's "live self" excludes these.
  deadStates: new Set(['stopped', 'failed']),

  // Card: "transcript: ... حداکثر N=50". SMO-M35/H raised it to 200 — the
  // `events` field added alongside `messages` is independently capped at
  // 60 (`lib/transcript.js`'s `SYSTEM_EVENTS_HARD_CAP`), so a larger
  // `messages` tail does not blow up the response on its own.
  maxTranscriptTail: 200,
  defaultTranscriptTail: 20,

  // Card: "سطل توکن: ۶۰ خواندن/دقیقه به‌ازای توکن".
  // CORE-M59 (۱۴۰۵/۰۸/۱۴): prod (3029) و dev (3019) یک توکن را شریک‌اند ⇒ ۶۰ کم بود (429 ⇒ «کنسول در دسترس نیست»)
  // SMO-M31: پیش‌فرض هم ۲۴۰ شد تا کنسول‌های sec01 و tech01 (که env ی READ_LIMIT ندارند) همان سقف را بگیرند؛ 429 ی آن‌ها خطای QUESTION_GET/TRANSCRIPT_TAIL ی منشی در prod بود.
  rateLimitPerMinute: Number(process.env.SESSION_CONSOLE_READ_LIMIT_PER_MIN) || 240,
  rateLimitWindowMs: 60_000,

  // `claude agents --json --all` / `claude --version` must not hang the
  // whole request if the binary or station is somehow stuck. Not asked for
  // by the card explicitly, but the same "refuse to hang" spirit as the
  // runner's refusal to guess a binary path — a read endpoint that can block
  // forever on one bad station is worse than one that times out and reports
  // `{station, error}` for it.
  cliTimeoutMs: 10_000,

  // Cap on a job's state.json — these files are small (a few KB observed on
  // this machine); this is a sanity ceiling against a corrupt/huge file, not
  // a real-world limit.
  maxStateFileBytes: 2_000_000,

  // Cap on how much of timeline.jsonl a single request may return, so an
  // `offset=0` on a very old job can't return many-MB in one response. The
  // client just calls again with the returned next-offset for the rest —
  // same "tail is cheap" shape the design doc asks for, just chunked.
  maxTimelineChunkBytes: 1_000_000,

  // --- Card 54 (`GET /roles`) --------------------------------------------

  // Contract: `docs/smart-org/tasks/chat/EXC-ROLES-BRIEF.md`. EXC owns and
  // commits this file; this service only ever reads it. Absolute via
  // `path.resolve` from this file's own directory (services/session-console
  // -> services -> repo root), same posture as `defaultStateFile` being a
  // fixed absolute path rather than something built from `process.cwd()`.
  defaultRolesFile: path.resolve(__dirname, '..', '..', 'docs/core/ops/ledger/roles.json'),

  // Same sanity-ceiling spirit as `maxStateFileBytes` — the real file
  // measured ~8KB (18 roles); this guards against a corrupt/huge file, not
  // a real-world limit.
  maxRolesFileBytes: 2_000_000,

  // `model` validation for a roles.json row (card's PMO-M26 addendum): a
  // short alias the CLI accepts directly, or a full `claude-*` model id.
  // A row with neither is dropped and counted in `skipped`.
  roleModelPattern: /^(?:opus|sonnet|haiku|claude-[a-z0-9][a-z0-9._-]*)$/i,

  // --- Card 30 (write verbs) -------------------------------------------

  // `station`/`short` validate `message`/`stop`; `code` validates
  // `/chains/:code/successor` — same shape as `chainNamePattern`'s own
  // capture group, kept separate so a change to one can't silently affect
  // the other.
  chainCodePattern: /^[A-Za-z][A-Za-z0-9]*$/,

  // Card's "سطل توکن": 6 writes/minute, 20 messages/day, 3 successors/day,
  // PER USER (keyed by the unlock token's own `userId` — this service has
  // no session of its own, so the token's userId is the only trustworthy
  // key, per `lib/unlock-token.js`'s own comment).
  // SMO-M32 (۱۴۰۵/۰۸/۱۴، سعید): سقف ۶/دقیقه و ۲۰/روز منشی را قطع می‌کرد و لازم نیست ⇒
  // پیش‌فرض‌ها بالا رفت و از env قابل تنظیم است (سطل همچنان جلوی حلقه‌ی خراب را می‌گیرد).
  writeLimitPerMinute: Number(process.env.SESSION_CONSOLE_WRITE_LIMIT_PER_MIN) || 120,
  writeLimitWindowMs: 60_000,
  messageLimitPerDay: Number(process.env.SESSION_CONSOLE_MESSAGE_LIMIT_PER_DAY) || 5000,
  successorLimitPerDay: 3,
  dayWindowMs: 24 * 60 * 60 * 1000,

  // Cap on a write verb's JSON body — a message's text, or a successor's
  // first-turn prompt. Generous for a human typing in a panel, nowhere
  // near enough to be a resource-exhaustion vector.
  maxWriteBodyBytes: 20_000,

  // SMO-M34/D: raised from 500 → 4000. 500 was our own conservative
  // placeholder, not an external constraint (Claude's own TUI has no
  // visible ceiling at 500). 4000 matches a generous paragraph limit while
  // still being well under `maxWriteBodyBytes`.
  maxFreeTextChars: 4000,

  // SMO-M34/D: extra pty-drain budget per kilobyte of free text typed.
  // `attach_answer.py` writes the full text in a single `os.write` (not
  // char-by-char), so there is no per-character sleep — but the terminal
  // may need extra time to process and scroll a large paste. Measured
  // conservatively: 2 s / KB gives 8 s extra for a 4000-char (≈4 KB)
  // text, keeping total timeout well within the 60-s HTTP window even
  // for N=4 questions + a long free-text answer.
  answerFreeTextTimeoutPerKbMs: 2_000,

  // Messenger (`POST .../message`): the ONE fixed prompt template passed
  // as `claude -p`'s positional argv. `%FILE%` is substituted with the
  // temp file's path (see `lib/tempfile.js`) — never with the message
  // text itself, which is this card's whole point (`pass:` grep check).
  // `Read` is added to the card's literal `--tools ListAgents,SendMessage`
  // example — measured (`claude --help`): `--tools` is an EXACT allow-list
  // ("Specify the list of available tools from the built-in set"), not an
  // addition to a default set, so without `Read` the messenger has no way
  // to open the temp file at all and bullet 11 ("قاصد آن را از همان فایل
  // می‌خواند") would be unsatisfiable. Documented as a deviation in the
  // card's report, not a silent change.
  messengerTools: 'ListAgents,SendMessage,Read',
  messengerPermissionModeDefault: 'default',
  messengerMaxBudgetUsd: '0.10',
  messengerTimeoutMs: 30_000,
  // SMO-M30/9 bullet 2: the messenger is now the FALLBACK path only
  // (`SESSION_CONSOLE_MESSAGE_MODE=messenger`) — `attach` is the default.
  // A one-shot `claude -p` call per message is no longer the common case,
  // but when it IS used it should be the cheapest model available, not
  // the target's own default (often `opus`/`sonnet`) — card's own words,
  // "at least cheap".
  messengerModel: 'haiku',
  messengerPromptTemplate(filePath, targetName) {
    return (
      `Read the file at the exact path ${filePath} (do not alter, summarize, ` +
      `or comment on its contents) and use the SendMessage tool to send its ` +
      `exact raw contents, unchanged, as the message text to the session ` +
      `named exactly: ${targetName}. Do not add any of your own text to the ` +
      `message. After sending, reply with exactly one line: either ` +
      `"SENT" followed by the msg_id, or "FAILED" followed by the reason.`
    );
  },

  // Message delivery evidence (card bullet 12): poll window and interval.
  deliveryPollTimeoutMs: 15_000,
  deliveryPollIntervalMs: 1_000,

  // SMO-M31/9b: measured bug — a message that arrives while the target is
  // ALREADY `working` gets typed into its queue (`inFlight.queued: 1` in
  // the job's own state.json) but is only actually submitted once the
  // CURRENT turn finishes, which can take far longer than
  // `deliveryPollTimeoutMs`. A disposable test session (haiku, ~60s
  // simulated turn) confirmed the queued message DOES eventually land as
  // a real user turn with no extra action needed — `claude attach`'s own
  // detach does not drop it — but confirming that takes longer than the
  // normal 15s window. An HTTP request cannot honestly block for
  // "however long the current turn takes" (unbounded), so this is a
  // deliberately generous-but-bounded cap, used ONLY when the target was
  // already working at send time; a turn still running past it gets the
  // honest `{delivered: false, queued: true}` answer (see
  // `lib/messenger.js`'s `decideDeliveryOutcome`), never a guess.
  deliveryPollQueuedTimeoutMs: 30_000,

  // SMO-M35/A: `lib/interrupt.js`'s `interruptSession` poll window after
  // sending `esc` — same cadence as the delivery poll above (1s ticks),
  // bounded separately because the two mechanisms watch for different
  // evidence (`state !== 'working'` or an `[Request interrupted by user]`
  // turn, not a matching message).
  interruptPollTimeoutMs: 15_000,
  interruptPollIntervalMs: 1_000,

  // Successor (`POST /chains/:code/successor`): the fixed preamble DESIGN.md
  // §۴-۱ step ۵ requires, ported from AGENT_ORG §۴-۴'s own wording ("گزارش
  // تحویل سلف را اول و کامل بخوان"). The user's own first-turn text is
  // appended to this SAME temp file by the caller — never into argv.
  successorPreamble:
    'گزارش تحویل سلف را اول و کامل بخوان (AGENT_ORG §۴-۴)، سپس به متن زیر عمل کن:\n\n',
  // Fixed argv prompt for the newly `--bg`-spawned successor — references
  // the temp file path only, same anti-argv shape as the messenger's own
  // template above (`pass:`'s grep check covers this path too).
  successorPromptTemplate(filePath) {
    return `قبل از هر کاری، محتوای فایل ${filePath} را کامل بخوان و دقیقاً طبق آن عمل کن.`;
  },
  successorSpawnTimeoutMs: 15_000,

  // 🔴 Measured bug, fixed before this card shipped: `claude --bg` returns
  // as soon as the NEW detached session is registered and its id is
  // printed — well before that session's own first turn actually runs and
  // opens the temp file. Deleting the file in the request's own `finally`
  // (correct for the synchronous messenger's `-p`, wrong here) raced the
  // successor's own Read and lost: a real `TST-M2` test run hit a
  // permission prompt asking to approve a `Read` of a file that `server.js`
  // had already unlinked, and sat `blocked` forever on a prompt nobody
  // could ever satisfy. This is how long the file is left on disk instead —
  // generous for a `bypassPermissions` chain (every real respawnFlags
  // sample measured on this machine uses it; the read is near-instant,
  // no human prompt involved) — before a `setTimeout` cleans it up.
  successorTempFileLingerMs: 120_000,

  // --- Card 55 (closed-chain successor + ledger-claimed code) -----------

  // `apps.tsv`: col1 = slug (what `ledger.sh claim --app` takes), col2 =
  // the uppercase code also used as a chain's `-M<n>` prefix (card 55
  // bullet 11's reverse lookup: code -> slug). Same absolute-path posture
  // as `defaultRolesFile` above — resolved from this file's own
  // directory, never `process.cwd()`.
  defaultAppsFile: path.resolve(__dirname, '..', '..', 'docs/core/ops/ledger/apps.tsv'),

  // `scripts/ops/ledger.sh` itself — `lib/ledger-claim.js`'s only child
  // process. Absolute, same reasoning as the two paths above: this
  // service's cwd is not a contract.
  ledgerScriptPath: path.resolve(__dirname, '..', '..', 'scripts/ops/ledger.sh'),
  ledgerClaimTimeoutMs: 10_000,

  // --- Card 47 (wake verb) -----------------------------------------------

  // Card bullet 6: "state باید در {stopped, done, blocked, failed} باشد" —
  // a session that is already `working` or already carries a numeric `pid`
  // is caught by the EARLIER `session_running` check (rule 5), never
  // reaches this set at all.
  wakeableStates: new Set(['stopped', 'done', 'blocked', 'failed']),

  // 🔴 Card's own instruction: measure, don't guess. Measured 1405/08/04 on
  // this dev LXC (20GB, no swap): woke a real throwaway session
  // (`TSTW-M1`, short id `45c440a2`, station `zeynali`) via the real
  // `respawn` path and sampled `/proc/<pid>/status`'s `VmHWM` every 2s for
  // the first 60s. Peak RSS observed: **251MB** — under the 1024MB
  // suggested starting point, so the suggested value stands (not raised to
  // "peak + 256MB", which would have UNDERSHOT 1024 and weakened the
  // gate). Kept at 1024 deliberately generous versus the measured 251MB
  // peak: a single `next dev` on this same LXC (AGENTS.md's own number) is
  // 0.5-3.5GB, and the gate's job is to protect THOSE processes from a
  // wake, not just to cover the wake's own footprint.
  wakeMinAvailableMb: 1024,

  wakeLimitPerMinute: 2,
  wakeLimitPerDay: 5,

  // Card: "مهلت: wakeSpawnTimeoutMs: 20_000؛ عبور ⇒ child.kill() و 502." —
  // applies independently to EACH of the two spawn attempts (mode 1
  // `respawn`, mode 2 `--bg --resume` fallback), never their sum.
  wakeSpawnTimeoutMs: 20_000,

  // Card: "بعد از اجرا تا ۲۰ ثانیه jobs/<short>/state.json و یک
  // listAllSessions ی تازه poll شود." — separate from `wakeSpawnTimeoutMs`
  // above: this is evidence-gathering AFTER a spawn already exited 0, not
  // the spawn call itself timing out. Interval matches the messenger's own
  // `deliveryPollIntervalMs` — same polling cadence, different evidence.
  wakeEvidencePollTimeoutMs: 20_000,
  wakeEvidencePollIntervalMs: 1_000,

  // --- Card SMO-M29/6A (question/answer verbs) ---------------------------

  // Card: "قفل per-short ... و timeout ی ۲۰ ثانیه" — bound on
  // `lib/attach_answer.py`'s own run (a stuck pty must not hold the
  // per-short lock forever), independent of the poll window below.
  //
  // SMO-M33/10: a flat 20s was sized for N=1-2. `computeAnswerKeys`'s own
  // rewrite for N>1 (and any multiSelect/free-text question) sends far
  // more keys — `attach_answer.py` sleeps 0.6s after EVERY key, plus its
  // own ~6s initial drain and ~5.5s final drain/kill. Measured against the
  // card's own 4-question worked example (16 keys total): 16×0.6s + 6s +
  // 5.5s ≈ 22.1s — already over this flat budget on its own. `server.js`
  // calls `answerSubprocessTimeoutMsFor(questionCount)` below instead of
  // reading this field directly for `/answer`; `answerSubprocessTimeoutMs`
  // itself stays as the N=1 base (and the one other place that still means
  // flat 20s: `answerPeekTimeoutMs`/`messageAttachTimeoutMs`'s own
  // comments reference it as a sibling value, not a call site).
  answerSubprocessTimeoutMs: 20_000,

  // SMO-M33/10: extra budget per question beyond the first — sized at
  // roughly double a single question's own worst-case key count (toggle +
  // free-text navigation + tab + enter, ~6 keys × 0.6s ≈ 3.6s) for margin
  // on a loaded machine, not the bare minimum.
  answerSubprocessTimeoutPerQuestionMs: 4_000,

  // Card: "بعد از ارسال تا ۸ ثانیه poll کن تا block حذف شود" — same
  // polling cadence as the wake verb's own evidence poll above.
  answerPollTimeoutMs: 8_000,
  answerPollIntervalMs: 500,

  // SMO-M31/10f: bound on the READ-ONLY "peek" attach `handleAnswer` makes
  // when `resolveQuestionShapes` cannot resolve `multiSelect` from the
  // transcript (10e's own measured race) — attaches, drains, sends NO
  // keys, detaches; `lib/answer.js`'s `parseQuestionShapeFromScreen` reads
  // the drained screen afterward. Shorter than `answerSubprocessTimeoutMs`
  // on purpose: no keys are typed, so there is nothing to wait out beyond
  // the drain itself.
  answerPeekTimeoutMs: 12_000,
  answerPeekWait1Seconds: 4,

  // SMO-M33/7: same role as the two above, for `lib/attach_peek_tabs.py`'s
  // per-tab walk when N>=2 questions are open (the single-screen peek above
  // only ever covers one question — a tab bar only renders its own ACTIVE
  // tab's options). `tabPeekWait1Seconds`/`tabPeekPerTabWaitSeconds` are the
  // script's own argv defaults (kept here, not hardcoded in `lib/answer.js`,
  // so a station needing a slower terminal can override without a code
  // change); `lib/answer.js`'s `computeTabPeekTimeoutMs` scales the actual
  // spawn timeout with the question count instead of using a single fixed
  // bound — see that function's own docstring for the measured step count.
  tabPeekWait1Seconds: 4,
  tabPeekPerTabWaitSeconds: 2.5,
  tabPeekTimeoutBufferMs: 8_000,

  // --- Card SMO-M30 (remote-control policy) --------------------------------

  // 'off' (default) — sessions spawned by this service (successor and
  // wake-mode-2) start WITHOUT any `--remote-control` flag and are
  // therefore invisible in claude.ai/code's Remote Control pane — the
  // behaviour Saeed asked for (1405/08/13): managers launched from the
  // smart-org panel should not appear in Remote Control.
  //
  // 'on' — passes `--remote-control` through (the original behaviour;
  // set `SESSION_CONSOLE_REMOTE_CONTROL=on` in the service's env to
  // restore it).
  //
  // Any value other than the literal string 'on' is treated as 'off'.
  remoteControlMode:
    (process.env.SESSION_CONSOLE_REMOTE_CONTROL || '').trim().toLowerCase() === 'on' ? 'on' : 'off',

  // --- Card SMO-M30/9 (deliver messages via attach, not the messenger) ----

  // `attach` (default) — `POST .../message` types the text straight into
  // the target's own `claude attach` pty (`lib/attach-send.js`), the same
  // mechanism `lib/answer.js` already uses to answer a question — one
  // plain user turn, no extra model call, no wrapper. `messenger` — the
  // ORIGINAL one-shot `claude -p` + SendMessage path (`lib/messenger.js`),
  // kept as an explicit fallback behind this switch rather than deleted,
  // in case `attach` ever regresses on a station this card's own test
  // session didn't cover. Any value other than the literal string
  // `messenger` is treated as `attach`.
  messageMode: (process.env.SESSION_CONSOLE_MESSAGE_MODE || '').trim().toLowerCase() === 'messenger'
    ? 'messenger'
    : 'attach',

  // Bound on `lib/attach_send.py`'s own run — same role as
  // `answerSubprocessTimeoutMs` above (a stuck pty must not hold the
  // per-short lock, shared with `/answer`, forever). Delivery evidence
  // after a clean exit reuses `lib/messenger.js`'s own
  // `pollForDeliveryEvidence` (and its existing `deliveryPollTimeoutMs`/
  // `deliveryPollIntervalMs` above) unchanged — same cadence for both
  // modes, so client-visible timing doesn't shift with the mode switch.
  messageAttachTimeoutMs: 20_000,

  // SMO-M33/10: `server.js`'s `handleAnswer` calls this instead of reading
  // `answerSubprocessTimeoutMs` directly, so the pty's own timeout grows
  // with the number of questions `computeAnswerKeys` actually has to type
  // through. `questionCount` not a positive integer (a caller bug, never
  // untrusted input — `handleAnswer` always passes `block.questions.length`,
  // already validated non-empty) falls back to the flat base rather than
  // producing `NaN`/a negative timeout.
  answerSubprocessTimeoutMsFor(questionCount) {
    const n = Number.isInteger(questionCount) && questionCount > 0 ? questionCount : 1;
    return this.answerSubprocessTimeoutMs + this.answerSubprocessTimeoutPerQuestionMs * (n - 1);
  },

  // --- SMO-M37/m3 (`POST .../move`, `GET /moves`) -------------------------

  // `wait:true` on `POST .../move` keeps polling `movability` (3
  // consecutive movable reads, `lib/move.js`'s own cadence) until this
  // deadline. Saeed (STATION_MOVE_PACK.md Decision 7/`must:`): a question
  // may stay open for hours, so the default has to outlast a human, not
  // just a CI run — 6h, overridable per-deployment via
  // `SESSION_CONSOLE_MOVE_WAIT_MS`.
  moveWaitTimeoutMs: Number(process.env.SESSION_CONSOLE_MOVE_WAIT_MS) || 6 * 60 * 60 * 1000,

  // Poll cadence for that same wait — slower than `lib/move.js`'s own
  // 3s `waitUntilMovable` default (ported from the shell script's bare
  // `state !== working` check): at a 6h ceiling, 3s ticks would be 7200
  // reads of `claude agents --json --all` per queued move for no benefit
  // over a much cheaper 15s.
  moveWaitIntervalMs: 15_000,

  // Continue prompt (Decision 6, UPDATED per SMO-M37's own O1/O2 probe):
  // fixed Persian text, NEVER user input (`from`/`to` are closed-
  // vocabulary station keys validated by `config.stationKeyPattern` +
  // `STATIONS.has()` before this is ever called, same posture as every
  // other fixed-template call site in this file). Measured, not guessed:
  // `claude stop` kills an in-flight subagent's process, but `claude --bg
  // --resume` on the OTHER station restarts it from its own saved
  // transcript and it carries on with its NEXT step — only the single
  // tool call that was cut mid-flight is actually lost, not the whole
  // subagent. The resumed manager must check real evidence (`git log`,
  // result files) for exactly what that one cut call left unfinished
  // before re-dispatching ANYTHING, and must never launch a duplicate
  // subagent for work a restarted one may already be continuing.
  moveContinuePromptTemplate(from, to) {
    return (
      `این سشن همین الان از ایستگاه «${from}» به ایستگاه «${to}» منتقل شد. ساب‌ایجنت‌های ` +
      `پس‌زمینه‌ی این سشن در لحظه‌ی stop قطع شدند، اما Claude Code خودش آن‌ها را از transcript ` +
      `ذخیره‌شده‌شان دوباره راه انداخته و از قدم بعدی ادامه داده‌اند — فقط همان یک فراخوانی ابزار ` +
      `که وسط کارش قطع شد از دست رفته، نه کل کار ساب‌ایجنت. وقتی اعلان بازگشت هر ساب‌ایجنت رسید، ` +
      `اول با git log و فایل‌های نتیجه بسنج دقیقاً همان یک قدم چه بود و آیا واقعاً ناتمام مانده، ` +
      `و فقط همان را دوباره بفرست. هرگز یک ساب‌ایجنت تازه برای کاری موازی نساز که ممکن است همان ` +
      `ساب‌ایجنتِ ری‌استارت‌شده همین الان دارد ادامه‌اش را می‌گیرد.`
    );
  },
};
