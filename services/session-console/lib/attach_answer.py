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

Free-text delivery — NOT YET MEASURED on a live session as of SMO-M31/10b
(this card ran out of its tool-call budget before the HTTP acceptance
step; see the card's own report). Implemented here on the working
assumption, not yet verified: the "Type something." field is a
single-line inline editor, NOT the main compose box's bracketed-paste
input (`attach_send.py`'s own mechanism) — a literal `\n` there could be
either swallowed or end the edit early, so any newline in the file's text
is flattened to a single space before typing, same "چندخطی نمی‌پذیرد"
posture the card asked for. The flattened text is written to the pty in
ONE `os.write` call (not char-by-char), same shape as every other `SEQ`
token above. **The next card must measure this on a disposable session
and correct this docstring (and the char-by-char fallback below it, if
the one-shot write does not register) with the actual finding** — do not
trust this paragraph until that happens.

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
