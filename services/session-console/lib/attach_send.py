"""lib/attach_send.py — SMO-M30 (9).

Delivers a panel message into a running session's own interactive input,
via `claude attach <short>` in a pty — the SAME mechanism
`lib/attach_answer.py` uses to answer an `AskUserQuestion`, generalised here
to type free text instead of a fixed key sequence.

Why this replaces `lib/messenger.js`'s one-shot `claude -p` + `SendMessage`
(card's own problem statement): that path spent a full model call per panel
message, with no `--model` (default model, full CLAUDE.md/memory/system
prompt loaded), to deliver the text wrapped in a
`<cross-session-message from="uds:..." from-name="tmp-xx">` block plus a
security note — never a plain user turn. Typing straight into the target's
own pty costs the target session nothing extra and lands as an ordinary
user message, exactly as if Saeed had typed it in the CLI himself (verified
against this session's own `projects/*/*.jsonl` transcript — the recorded
`message.content` is the raw string, no wrapper of any kind).

Multi-line text: a literal `\r` (Enter) mid-text would submit early, so the
text is sent as ONE bracketed paste (`ESC[200~ ... ESC[201~`) — the same
mechanism a real terminal uses when a human pastes multi-line text into
this CLI. Measured on a disposable test session (station `redman`, short
`97a91fb2`, SMO-M30/9): a 3-line paste landed as one `message.content` with
two real `\n` bytes in it, never three separate turns — this is the CLI's
OWN newline method for exactly this problem, not a workaround invented
here. A trailing bare `\r` (OUTSIDE the paste, after `ESC[201~`) is what
actually submits.

Leading-`/` guard (measured, not in the card's own text): if the text's
very first character is `/`, pasting it verbatim and pressing Enter makes
the CLI parse the WHOLE thing as a slash command ("Unknown command: /xxx"),
not a delivered user message — reproduced with a throwaway
`/not-a-real-command ...` message on the same test session. This matters
here specifically because an attachment's archived path
(`lib/uploads.js`'s own destination, `~/داده/پیوست‌ها/...`) is an absolute
path starting with `/`, and bullet 3 of this card requires that a message
carrying such a path "still work the same way". A single leading space
defeats the slash-command parse (verified on the same test session: the
space survived into `message.content` verbatim and the reply engaged with
the path as plain text) without changing the text's meaning — cheap
insurance for a failure mode a real human typing the same text into the
CLI would ALSO hit, just one this automated path can avoid for free.

CRLF: any `\r\n` or bare `\r` in the input is normalised to `\n` before the
paste is built — a raw `\r` byte inside the bracketed-paste block is this
terminal's own Enter sequence (see `SEQ["enter"]` in attach_answer.py) and
risks an early submit on some clients; normalising first is the standard
"what a paste buffer actually carries" behaviour and costs nothing for the
overwhelmingly-`\n`-only panel text this module expects.

Usage:
    python3 attach_send.py <short> <claudeBin> <claudeConfigDir> <textFilePath> [wait1Seconds]

Text is read from `<textFilePath>` (written by the caller via
`lib/tempfile.js`'s `writeSecretTempFile`), never taken as an argv string —
same anti-argv posture `server.js`'s own comment requires for every write
verb that carries Saeed's own text: "no argv, no flag, no shell command
here is ever built from the HTTP body" — only a FILE PATH crosses into
argv, same as the messenger's own temp-file contract.

Same account as the target, by construction, not by an extra switch: this
script's only caller (`lib/attach-send.js`, one per `session-console`
instance) already runs under the SAME Linux user as the sessions it
manages — one console instance per Linux user (`saeed`, `tech01`, ...),
each with its OWN `SESSION_CONSOLE_STATIONS` pointing only at
`CLAUDE_CONFIG_DIR`s under that same user's home (README.md's own table).
`claude attach` therefore never needs `su`/`sudo` here, exactly like
`lib/attach_answer.py` before it — `CLAUDE_CONFIG_DIR` alone selects the
right station within that one account.

Exit code 0 means the pty/exec itself ran cleanly — it does NOT mean the
message was accepted as a real turn; the caller proves delivery separately
by polling for evidence (`lib/messenger.js`'s own `pollForDeliveryEvidence`,
reused here rather than re-implemented), same "شاهد، نه ادعا" rule
`lib/answer.js`'s `pollUntilBlockCleared` already follows.

Killing the attach client here with SIGTERM/SIGKILL does not kill the
underlying session (same measured fact `attach_answer.py`'s own docstring
records) — this script always detaches after sending, whether or not the
message actually went through.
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

PASTE_START = "\x1b[200~"
PASTE_END = "\x1b[201~"


def normalize_newlines(text):
    return text.replace("\r\n", "\n").replace("\r", "\n")


def guard_leading_slash(text):
    """A bare leading `/` makes the CLI parse the whole paste as a slash
    command instead of delivering it as a user message (see module
    docstring). One leading space defeats that without changing the text's
    meaning."""
    if text.startswith("/"):
        return " " + text
    return text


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
            "usage: attach_send.py <short> <claudeBin> <claudeConfigDir> <textFilePath> [wait1Seconds]",
            file=sys.stderr,
        )
        sys.exit(2)

    short = sys.argv[1]
    claude_bin = sys.argv[2]
    claude_config_dir = sys.argv[3]
    text_file_path = sys.argv[4]
    wait1 = float(sys.argv[5]) if len(sys.argv) > 5 else 3.0

    with open(text_file_path, "r", encoding="utf-8") as f:
        text = f.read()

    text = guard_leading_slash(normalize_newlines(text))

    pid, fd = pty.fork()
    if pid == 0:
        os.environ["TERM"] = "xterm-256color"
        os.environ["CLAUDE_CONFIG_DIR"] = claude_config_dir
        os.execv(claude_bin, [claude_bin, "attach", short])

    fcntl.ioctl(fd, termios.TIOCSWINSZ, struct.pack("HHHH", 50, 180, 0, 0))
    buf = []

    drain(fd, buf, wait1)

    payload = PASTE_START + text + PASTE_END
    os.write(fd, payload.encode("utf-8"))
    time.sleep(0.6)
    os.write(fd, b"\r")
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
