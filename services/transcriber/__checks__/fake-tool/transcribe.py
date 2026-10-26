#!/usr/bin/env python3
"""Stub for TRANSCRIBER_TOOL_DIR's transcribe.py, used only by
__checks__/run.js — never touches faster-whisper, a real model, or any
real audio decoding. Mirrors exactly the two things server.js depends on:

  * the `MODELS` dict (imported at startup for the model-availability probe)
  * the CLI shape: `transcribe.py <input> -o <outdir> -m <model> --device
    cpu -f`, writing `<outdir>/<input-stem>.{srt,md}` on "success" and
    exiting 0 either way (the real tool's own "catches per-file errors and
    exits 0" behaviour — card's own must-not-trust-the-exit-code rule).

The INPUT FILE'S EXTENSION picks the simulated scenario (server.js's own
`?ext=` query param reaches this stub as the file extension it wrote the
body to) — run.js uses this to drive every case without needing a second
communication channel into the child process:

  .fail   -> decode failure: exit 0, write nothing (422/no-output case)
  .slow   -> sleep FAKE_SLOW_SECONDS (default 10s); on SIGINT, exit(130)
             immediately without writing output (timeout/abort case)
  .medium -> sleep FAKE_MEDIUM_SECONDS (default 0.6s), then succeed —
             long enough to still be "in flight" when a second request
             arrives and queues behind it, short enough to finish before
             a short test TRANSCRIBER_TIMEOUT_MS fires (the queue case)
  (else)  -> success after a short delay: writes a fixed .srt + .md
"""
import os
import signal
import sys
import time
from pathlib import Path

MODELS = {
    "fake-model": "fake/fake-model-repo",
    "not-ready-model": "fake/not-ready-model-repo",
}


def main():
    args = sys.argv[1:]
    input_path = Path(args[0])
    out_dir = Path(args[args.index("-o") + 1])
    model = args[args.index("-m") + 1]
    ext = input_path.suffix.lstrip(".")
    base = out_dir / input_path.stem

    if ext == "fail":
        # Real tool's behaviour on a per-file decode error: caught, logged
        # to stderr, exit 0, nothing written.
        print("fake decode error", file=sys.stderr)
        return 0

    if ext == "slow":
        got_sigint = {"flag": False}

        def on_sigint(_sig, _frame):
            got_sigint["flag"] = True

        signal.signal(signal.SIGINT, on_sigint)
        seconds = float(os.environ.get("FAKE_SLOW_SECONDS", "10"))
        slept = 0.0
        step = 0.1
        while slept < seconds and not got_sigint["flag"]:
            time.sleep(step)
            slept += step
        if got_sigint["flag"]:
            sys.exit(130)
        return 0

    if ext == "medium":
        time.sleep(float(os.environ.get("FAKE_MEDIUM_SECONDS", "0.6")))
    else:
        time.sleep(0.2)
    out_dir.mkdir(parents=True, exist_ok=True)
    base.with_suffix(".srt").write_text(
        "1\n00:00:00,000 --> 00:00:02,000\nسلام دنیا\n\n"
        "2\n00:00:02,000 --> 00:00:04,500\nاین یک رونویسی آزمایشی است\n\n",
        encoding="utf-8",
    )
    base.with_suffix(".md").write_text(
        "---\n"
        f"مدل: {model}\n"
        "زبان: fa\n"
        "مدت: 00:04\n"
        "زمان-پردازش-ثانیه: 0\n"
        "---\n\n"
        "# fake\n",
        encoding="utf-8",
    )
    return 0


if __name__ == "__main__":
    sys.exit(main() or 0)
