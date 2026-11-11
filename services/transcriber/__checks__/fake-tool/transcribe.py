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
  .wN     -> card 6's own addition (jobs.check.js): a part with a
             DELIBERATELY DIFFERENT, self-consistent duration per index N
             (`دقیقه = 3*(N+1)s`, one segment fully inside it) — proves
             `jobs.js` offsets by each part's REAL decoded duration, not a
             nominal 60s-per-part constant (which would pass even if the
             offset math were simply wrong, since .wN's durations are
             never 60s).
  (else)  -> success after a short delay: writes a fixed .srt + .md
"""
import os
import re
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

    w_match = re.fullmatch(r"w(\d+)", ext)
    if w_match:
        time.sleep(0.1)
        n = int(w_match.group(1))
        dur_s = 3 * (n + 1)

        def clock(t):
            t = int(t)
            h, m, s = t // 3600, t % 3600 // 60, t % 60
            return f"{h}:{m:02d}:{s:02d}" if h else f"{m:02d}:{s:02d}"

        out_dir.mkdir(parents=True, exist_ok=True)
        seg_start_ms = 500
        seg_end_ms = dur_s * 1000 - 500
        base.with_suffix(".srt").write_text(
            f"1\n00:00:{seg_start_ms // 1000:02d},{seg_start_ms % 1000:03d} --> "
            f"00:00:{seg_end_ms // 1000:02d},{seg_end_ms % 1000:03d}\nقطعهٔ شمارهٔ {n}\n\n",
            encoding="utf-8",
        )
        base.with_suffix(".md").write_text(
            "---\n"
            f"مدل: {model}\n"
            "زبان: fa\n"
            f"مدت: {clock(dur_s)}\n"
            "زمان-پردازش-ثانیه: 0\n"
            "---\n\n"
            "# fake\n",
            encoding="utf-8",
        )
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
