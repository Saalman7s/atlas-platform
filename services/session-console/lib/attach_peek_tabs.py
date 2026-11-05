"""lib/attach_peek_tabs.py — SMO-M33/5 item 1.

Read-only, multi-step sibling of `attach_answer.py` (same pty-attach
mechanics, same module docstring's measured ground rules — see that file
for the full background). `attach_answer.py` sends a flat key sequence and
returns ONE final screen; this script exists because a multi-question
`AskUserQuestion` tab bar only ever renders the ACTIVE tab's own options
(SMO-M31/10f's own `parseQuestionShapeFromScreen` is explicitly scoped to
exactly one question for that reason) — resolving every question's
`multiSelect` therefore needs one capture PER TAB, in the same attach.

Measured live (this card, disposable session on station zeynali, a 4-question
mix: single/multi/single/single): `tab` moves forward exactly one tab (never
wraps past the trailing "Submit" tab — repeated `tab` there is a no-op) and
reliably re-renders ONLY the newly active tab's own question + options,
discarding the previous tab's view entirely (confirmed: tab 3's own capture
contained none of tab 2's option labels). Crucially, `Shift+Tab` (`ESC[Z`,
not in `attach_answer.py`'s own `SEQ` — that script never needed it) moves
backward through the SAME tabs symmetrically, confirmed by walking forward
N-1 tabs then back N-1 with `shifttab` and seeing the identical screen (same
question, same options) reappear at each step, ending back on tab 0 exactly
where a plain `enter`-only answer sequence (`computeAnswerKeys`) expects to
start. Neither key types a character, selects an option, submits, or
cancels — confirmed no `[ ]`/selection state or option-cursor position ever
changed across either pass on the same open question, both live sessions
this card used stayed open afterward with the exact same `block` in
`state.json`.

Second measured fact, with its own consequence: the active tab/cursor
POSITION is NOT a pty/attach-local thing — it lives in the daemon driving
the session and survives detach + a brand-new attach. A peek that stops
mid-tab-bar (e.g. crashes, or is killed, between forward and backward
passes) therefore leaves the NEXT attach — whether another peek or the
real answer-submitting one — starting from wherever this one left the
cursor, not from tab 0. This script's own `finally`-equivalent always runs
the backward pass before detaching for exactly that reason; `lib/answer.js`'s
caller must still treat an `ok: false` result (a timeout, a garbled read)
as "assume the cursor is now in an unknown tab" and never attempt a plain
`computeAnswerKeys`-built answer attach right after one without re-peeking
or at minimum re-verifying — same "never guess" posture as everywhere else
in this module.

Third measured fact — the one that shapes the capture order below: the
LAST question tab (index N-1, immediately before "Submit") never finished
rendering its own footer/option-count chrome when reached by a FORWARD
`tab` from tab N-2, even after 10+ extra idle seconds with no further
input (confirmed: the pty byte stream genuinely stops, this is not a slow
render that more waiting fixes). The exact same tab, reached by one
`Shift+Tab` BACKWARD from "Submit" instead, rendered completely every
time, footer included. Cause not pinned down (plausibly the renderer
special-cases "entering Submit" and only half-finishes repainting the tab
it came from); the workaround this script uses is simpler than chasing it:
walk forward through ALL N question tabs plus Submit WITHOUT capturing
tab N-1 on the way there, then take exactly one step backward onto tab
N-1 and capture it THEN, then continue stepping backward to tab 0. Every
other tab (0 through N-2) is captured on the forward pass, which never
showed this problem.

Usage:
    python3 attach_peek_tabs.py <short> <claudeBin> <claudeConfigDir> <questionCount> [wait1Seconds] [perTabWaitSeconds]

`questionCount` must be >= 2 (a single question has no tab bar at all unless
it is itself `multiSelect`, which `parseQuestionShapeFromScreen`'s existing
one-shot peek already covers — this script is for the tab-bar case only;
the caller decides which to use). Prints `questionCount` blocks, each:

    ===CAPTURE i===
    <ANSI-stripped screen text for tab i>

one per question in order, 0-indexed. Submit's own tab IS visited in
passing (see the capture-order note above) but never captured/printed —
nothing is ever submitted or cancelled, no `enter` is sent at any point.
Exit 0 means the pty/exec itself ran to completion; it does NOT mean every
capture is usable — `lib/answer.js`'s `parseQuestionShapesFromTabScreens`
still requires each block's own "Enter to select" footer before trusting
its `[ ]` glyph reading, same guard `parseQuestionShapeFromScreen` already
applies to a single screen.
"""
import os
import re
import select
import signal
import struct
import sys
import termios
import time
import fcntl
import pty

SEQ = {
    "tab": "\t",
    "shifttab": "\x1b[Z",
}


def drain(fd, buf, seconds):
    end = time.time() + seconds
    while time.time() < end:
        r, _, _ = select.select([fd], [], [], 0.3)
        if r:
            try:
                buf.append(os.read(fd, 65536))
            except OSError:
                break
    return buf


def clean(raw_chunks):
    txt = b"".join(raw_chunks).decode("utf8", "replace")
    txt = re.sub(r"\x1b\[[0-9;]*[A-Za-z]|\x1b[()][B0]|\x1b[78]", "", txt)
    txt = re.sub(r"[─-╿▀-▟]+", "", txt)
    txt = re.sub(r"\n{2,}", "\n", txt)
    return txt[-2500:]


def main():
    if len(sys.argv) < 5:
        print(
            "usage: attach_peek_tabs.py <short> <claudeBin> <claudeConfigDir> <questionCount> [wait1Seconds] [perTabWaitSeconds]",
            file=sys.stderr,
        )
        sys.exit(2)

    short = sys.argv[1]
    claude_bin = sys.argv[2]
    claude_config_dir = sys.argv[3]
    question_count = int(sys.argv[4])
    wait1 = float(sys.argv[5]) if len(sys.argv) > 5 else 4.0
    per_tab_wait = float(sys.argv[6]) if len(sys.argv) > 6 else 2.5

    if question_count < 2:
        print("attach_peek_tabs.py: questionCount must be >= 2", file=sys.stderr)
        sys.exit(2)

    pid, fd = pty.fork()
    if pid == 0:
        os.environ["TERM"] = "xterm-256color"
        os.environ["CLAUDE_CONFIG_DIR"] = claude_config_dir
        os.execv(claude_bin, [claude_bin, "attach", short])

    fcntl.ioctl(fd, termios.TIOCSWINSZ, struct.pack("HHHH", 50, 180, 0, 0))

    buf = []
    drain(fd, buf, wait1)
    print("===CAPTURE 0===")
    print(clean(buf))
    last_index = question_count - 1

    # Forward pass: tab 0 was already captured above (no key sent for it).
    # Walk forward through tabs 1..last_index-1, capturing each (reliable
    # on the forward path — see module docstring's "third measured fact"),
    # then ONE more tab onto last_index itself WITHOUT capturing it (the
    # forward render of the last question tab is the one that never
    # finishes), then one final tab onto Submit — never captured, never
    # acted on.
    for i in range(1, last_index):
        buf = []
        os.write(fd, SEQ["tab"].encode())
        drain(fd, buf, per_tab_wait)
        print(f"===CAPTURE {i}===")
        print(clean(buf))
    if last_index >= 1:
        os.write(fd, SEQ["tab"].encode())  # onto last_index — not captured
        drain(fd, [], per_tab_wait)
        os.write(fd, SEQ["tab"].encode())  # onto Submit — not captured
        drain(fd, [], per_tab_wait)

    # Backward pass: one Shift+Tab lands back on last_index — captured HERE
    # (reliable on the backward path), then continue stepping backward to
    # tab 0 so the cursor is restored before detaching (see module
    # docstring — position survives detach, the NEXT attach must start at
    # tab 0 same as a fresh one).
    if last_index >= 1:
        buf = []
        os.write(fd, SEQ["shifttab"].encode())
        drain(fd, buf, per_tab_wait)
        print(f"===CAPTURE {last_index}===")
        print(clean(buf))
        # `last_index` more steps walks last_index -> ... -> 0 (symmetric
        # with the `last_index + 1` forward steps already sent above, the
        # first of which this shift-tab itself paired off against Submit).
        for _i in range(last_index):
            buf = []
            os.write(fd, SEQ["shifttab"].encode())
            drain(fd, buf, per_tab_wait)

    try:
        os.kill(pid, signal.SIGTERM)
    except ProcessLookupError:
        pass
    time.sleep(0.3)
    try:
        os.kill(pid, signal.SIGKILL)
    except ProcessLookupError:
        pass


if __name__ == "__main__":
    main()
