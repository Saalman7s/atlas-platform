"""lib/attach_answer.py — SMO-M29 (6A).

Sends a key sequence into a running `claude attach <short>` session via a
pty, so a blocked `AskUserQuestion` can be answered from the panel.

Ported from the spike's own proof script
(`/home/saeed/.claude-zeynali/jobs/b4b5e501/tmp/askq/attach_answer.py`),
which measured that `claude attach` inside a pty is the ONLY way found that
actually answers the prompt — `SendMessage` does not reach it at all.
Generalised here to take the `claude` binary, the station's own
`CLAUDE_CONFIG_DIR`, and the key sequence as arguments instead of hardcoding
one station/account, since `lib/answer.js` (this script's only caller) spawns
it once per station per request. `TERM`, `CLAUDE_CONFIG_DIR`, and the pty's
50x180 `TIOCSWINSZ` sizing are all forced explicitly rather than inherited —
the spike measured that the attach TUI needs a real pty size to render its
tab bar/options correctly.

Usage:
    python3 attach_answer.py <short> <claudeBin> <claudeConfigDir> <keysCsv> [wait1Seconds]

<keysCsv> is a comma-separated list of named keys: down, up, left, right,
enter, tab, space, esc, ctrlz. A token of the form `file:<path>` (SMO-M31/10b)
means: read that file's UTF-8 text (written by `lib/answer.js`'s
`runAttachAnswer` via `writeSecretTempFile` — the actual "دیگر" free text
never crosses into THIS script's own argv/ps line) and type it into the
CLI's "Type something." inline editor. Any other unrecognised token is sent
as a literal string (escape hatch; `lib/answer.js`'s `computeAnswerKeys`
never emits one today).

Free-text delivery — MEASURED on live disposable sessions, SMO-M31/10d
(station `zeynali`, haiku, `--permission-mode bypassPermissions`, short ids
`c298d675` and `870a3e9a`). Confirmed in both sessions' own transcript
`tool_result` for the resolved `AskUserQuestion`: the exact Persian text
typed into "Type something." (`"رنگ فیروزه‌ای روشن"` for a plain
single-select question, and `"اعلان, گزینه‌ی دلخواه من"` — a REAL option
plus free text — for a `multiSelect` question) came back byte-identical,
and the target session's own next turn echoed it back verbatim. The
working assumption below held exactly as written — no correction needed
to the mechanism itself:

  - The "Type something." field IS a single-line inline editor (confirmed
    by the CLI's own `ctrl+g to edit in Vim` hint shown only on that
    field), not the compose box's bracketed-paste input — flattening
    embedded newlines to a single space before typing is correct and
    untested edge cases did not come up.
  - The flattened text written in ONE `os.write` call registers correctly
    and immediately — no char-by-char fallback exists in this file and
    none was needed; the previous paragraph's mention of one is stale and
    is removed here.

One sequencing fact this measurement surfaced, which belongs to the
CALLER (`lib/answer.js`'s `computeAnswerKeys`), not to this script: in a
`multiSelect` tab-bar question, the just-typed "Type something." entry is
only registered as checked by the very NEXT key being `tab` (what
`computeAnswerKeys` already sends) — a stray `enter` sent between typing
and that `tab` (e.g. from a caller mis-detecting the question as
non-multiSelect and so submitting too early) leaves the field visibly
filled but unconfirmed, and the question stays open. `computeAnswerKeys`
itself was not the thing that mis-detected multiSelect in the one run
where this happened (session `870a3e9a`'s second question); the
`multiSelect` boolean it was given was simply wrong. Measured same run:
`server.js`'s `handleAnswer` and `GET .../question`'s own
`findPendingAskUserQuestion` (`lib/transcript.js`) read a brand-new
`AskUserQuestion`'s `multiSelect`/`header` straight from the transcript
JSONL, but that tool_use line is not necessarily flushed to the
transcript file yet at the moment the question is already blocking in
`state.json` — observed stuck at the SAME line count for over 20s while
the question sat open, live and interactive, in `claude attach`. Both
callers already handle a failed lookup by falling back rather than
guessing wrong on purpose (`GET` reports `multiSelect: null`; `POST`
defaults to `false`) — but `false` is an unsafe default specifically for
`multiSelect`, since it picks the NO-tab-bar key sequence for a question
that actually has one. Out of this script's and `lib/answer.js`'s own
paths to fix (`lib/transcript.js` / `server.js`'s `handleAnswer`); see the
card's own report.

Prints the captured, ANSI-stripped terminal output (last 2500 chars) to
stdout for the caller's diagnostics, and exits 0 on a normal run. A
non-zero exit means the pty/exec itself failed — it does NOT mean the
answer was accepted; `lib/answer.js` proves that separately by polling
`state.json` for the `block` key to disappear, per the card's own "شاهد، نه
ادعا" rule used everywhere else in this service.

Killing the attach client here with SIGTERM/SIGKILL does not kill the
underlying session — measured in the spike, and relied on here: this
script always detaches after sending its keys, whether or not the question
was actually answered.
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
    "down": "\x1b[B",
    "up": "\x1b[A",
    "right": "\x1b[C",
    "left": "\x1b[D",
    "enter": "\r",
    "tab": "\t",
    "space": " ",
    "esc": "\x1b",
    "ctrlz": "\x1a",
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


def main():
    if len(sys.argv) < 5:
        print(
            "usage: attach_answer.py <short> <claudeBin> <claudeConfigDir> <keysCsv> [wait1Seconds]",
            file=sys.stderr,
        )
        sys.exit(2)

    short = sys.argv[1]
    claude_bin = sys.argv[2]
    claude_config_dir = sys.argv[3]
    keys_csv = sys.argv[4]
    wait1 = float(sys.argv[5]) if len(sys.argv) > 5 else 6.0

    pid, fd = pty.fork()
    if pid == 0:
        os.environ["TERM"] = "xterm-256color"
        os.environ["CLAUDE_CONFIG_DIR"] = claude_config_dir
        os.execv(claude_bin, [claude_bin, "attach", short])

    fcntl.ioctl(fd, termios.TIOCSWINSZ, struct.pack("HHHH", 50, 180, 0, 0))
    buf = []

    drain(fd, buf, wait1)
    for token in keys_csv.split(","):
        token = token.strip()
        if not token:
            continue
        if token.startswith("file:"):
            file_path = token[len("file:"):]
            with open(file_path, "r", encoding="utf-8") as f:
                text = f.read()
            # Single-line "Type something." editor — see module docstring.
            text = text.replace("\r\n", " ").replace("\r", " ").replace("\n", " ")
            os.write(fd, text.encode("utf-8"))
            time.sleep(0.6)
            continue
        s = SEQ.get(token, token)
        os.write(fd, s.encode())
        time.sleep(0.6)
    drain(fd, buf, 5)

    try:
        os.kill(pid, signal.SIGTERM)
    except ProcessLookupError:
        pass
    time.sleep(0.5)
    try:
        os.kill(pid, signal.SIGKILL)
    except ProcessLookupError:
        pass

    txt = b"".join(buf).decode("utf8", "replace")
    txt = re.sub(r"\x1b\[[0-9;]*[A-Za-z]|\x1b[()][B0]|\x1b[78]", "", txt)
    txt = re.sub(r"[─-╿▀-▟]+", "", txt)
    txt = re.sub(r"\n{2,}", "\n", txt)
    print(txt[-2500:])


if __name__ == "__main__":
    main()
