#!/usr/bin/env python3
"""Stub for the real `worker/live_worker.py`, used only by
__checks__/live.check.js via `TRANSCRIBER_LIVE_WORKER_PATH` — never
imports faster-whisper, numpy, or the real transcribe.py, and never loads
a model (card's own "fake live worker (no model)" requirement). Mirrors
exactly the JSON-lines protocol the real worker documents in its own
docstring, so server.js is exercised through the identical wire format;
only the "do real transcription" step is replaced with a deterministic,
instant fake result.

Behaviour knobs, all via env (set by the check script per case):
  FAKE_LIVE_FATAL          — if set, emit {"type":"fatal", message} and
                              exit(1) immediately instead of ever loading
                              or emitting "ready" (model-load-failure case).
  FAKE_LIVE_READY_DELAY_S  — sleep this many seconds before emitting
                              "ready" (startup-timeout case).
  FAKE_LIVE_CHUNK_DELAY_S  — sleep this many seconds before answering each
                              NEW (non-cached) chunk (chunk-timeout case).

Chunk handling: caches by `seq` for idempotent duplicates (same as the
real worker's `self._cache`), and marks `gap=True` whenever `seq` is
greater than the next expected seq (same `_expected_seq` idea) — enough to
exercise ordered chunks, duplicate seq, and gap in server.js without any
numpy/audio decoding at all. The response `text` embeds `seq` so the check
script can assert chunks came back in the right order and with the right
content.
"""
import argparse
import json
import os
import sys
import time


def _emit(obj):
    sys.stdout.write(json.dumps(obj, ensure_ascii=False) + "\n")
    sys.stdout.flush()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--tool-dir", required=True)
    ap.add_argument("--model", required=True)
    ap.add_argument("--threads", type=int, default=4)
    ap.add_argument("--chunk-ms", type=float, default=10000.0)
    args = ap.parse_args()

    if os.environ.get("FAKE_LIVE_FATAL"):
        _emit({"type": "fatal", "message": os.environ["FAKE_LIVE_FATAL"]})
        sys.exit(1)

    delay = float(os.environ.get("FAKE_LIVE_READY_DELAY_S", "0"))
    if delay:
        time.sleep(delay)

    _emit({"type": "ready", "model": args.model, "device": "cpu", "computeType": "int8-fake"})

    expected_seq = 0
    cache = {}
    chunk_delay = float(os.environ.get("FAKE_LIVE_CHUNK_DELAY_S", "0"))

    for line in sys.stdin:
        line = line.strip()
        if not line:
            continue
        try:
            msg = json.loads(line)
        except json.JSONDecodeError as err:
            _emit({"type": "error", "message": f"bad json line: {err}"})
            continue

        if msg.get("type") == "close":
            break
        if msg.get("type") != "chunk":
            _emit({"type": "error", "message": f"unknown message type {msg.get('type')!r}"})
            continue

        seq = msg.get("seq")
        if seq in cache:
            _emit(cache[seq])
            continue

        gap = seq > expected_seq
        if seq >= expected_seq:
            expected_seq = seq + 1

        if chunk_delay:
            time.sleep(chunk_delay)

        response = {
            "type": "result",
            "seq": seq,
            "segments": [
                {"startMs": seq * int(args.chunk_ms), "endMs": seq * int(args.chunk_ms) + 1000, "text": f"seq-{seq}"}
            ],
            "processingMs": 1,
            "gap": gap,
        }
        cache[seq] = response
        _emit(response)

    sys.exit(0)


if __name__ == "__main__":
    main()
