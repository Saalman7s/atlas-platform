#!/usr/bin/env python3
"""__checks__/attach-send.check.py — SMO-M30/9.

Proves `lib/attach_send.py`'s two pure helpers behave as measured on the
disposable test session (station `redman`, short `97a91fb2`/`61c46c8e`):

  1. `guard_leading_slash` — a message whose very first character is `/`
     gets exactly one leading space, so the CLI's own input box cannot
     parse it as a slash command (reproduced live: a bare
     `/not-a-real-command ...` message was swallowed as
     "Unknown command: ..." instead of delivered; one leading space fixed
     it, and the space survived verbatim into the transcript). Text NOT
     starting with `/` is untouched.
  2. `normalize_newlines` — `\\r\\n` and bare `\\r` both become `\\n`, so a
     Windows-style paste can't smuggle a raw `\\r` byte into the
     bracketed-paste block (this terminal's own Enter sequence).

    python3 services/session-console/__checks__/attach-send.check.py
"""
import importlib.util
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
MODULE_PATH = os.path.join(HERE, "..", "lib", "attach_send.py")

spec = importlib.util.spec_from_file_location("attach_send", MODULE_PATH)
attach_send = importlib.util.module_from_spec(spec)
spec.loader.exec_module(attach_send)

passed = 0
failed = 0


def check(label, actual, expected):
    global passed, failed
    if actual == expected:
        print(f"PASS — {label}")
        passed += 1
    else:
        print(f"FAIL — {label} (got {actual!r}, want {expected!r})")
        failed += 1


# --- guard_leading_slash --------------------------------------------------

check(
    "leading slash gets one leading space",
    attach_send.guard_leading_slash("/home/saeed/data/x.txt please check"),
    " /home/saeed/data/x.txt please check",
)
check(
    "a bare slash command text also gets guarded",
    attach_send.guard_leading_slash("/not-a-real-command args"),
    " /not-a-real-command args",
)
check(
    "text NOT starting with / is untouched",
    attach_send.guard_leading_slash("hello /not/at/the/start"),
    "hello /not/at/the/start",
)
check(
    "empty text is untouched (no crash on empty string)",
    attach_send.guard_leading_slash(""),
    "",
)

# --- normalize_newlines ----------------------------------------------------

check(
    "CRLF becomes LF",
    attach_send.normalize_newlines("line one\r\nline two\r\nline three"),
    "line one\nline two\nline three",
)
check(
    "bare CR becomes LF",
    attach_send.normalize_newlines("line one\rline two"),
    "line one\nline two",
)
check(
    "already-LF text is untouched",
    attach_send.normalize_newlines("line one\nline two"),
    "line one\nline two",
)

# --- combined, matching the module's own call order ------------------------

check(
    "guard runs AFTER normalize, so a CRLF leading-slash case still ends up "
    "guarded as a single logical message",
    attach_send.guard_leading_slash(attach_send.normalize_newlines("/a\r\n/b")),
    " /a\n/b",
)

print(f"\n{passed} passed, {failed} failed")
sys.exit(1 if failed else 0)
