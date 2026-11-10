#!/usr/bin/env python3
"""services/transcriber/worker/live_worker.py — card 1
(docs/smart-org/tasks/meeting-assistant/PLAN.md §2, §2.1-§2.4, §4 card 1).

One resident Python child per LIVE session, spawned and owned by
`../server.js`. Imports `load_model`/`normalize_fa`/`clock` from the
UNCHANGED `transcribe.py` in TRANSCRIBER_TOOL_DIR (never modified — same
rule as the rest of this service) and loads the model exactly ONCE for the
whole session's lifetime, instead of once per 10s chunk like the clip
endpoint does (that is the entire point of a live session: a fresh spawn
per chunk would mean reloading ~1.9-3GB every ~10s, which cannot keep up).

Protocol — newline-delimited JSON ("JSON lines") over stdin/stdout, one
object per line, UTF-8, always flushed immediately on both sides. PCM is
carried as base64 inside the JSON (not length-prefixed binary framing):
base64 costs ~33% extra bytes over a ~320KB/10s chunk (~420KB) which is
negligible next to a 10s decode budget, and staying inside pure JSON-lines
means neither side needs a second parser for a binary frame header — one
`json.loads`/`json.dumps` per message, nothing else. Document this choice
here and in README.md "Live sessions" so a future reader does not have to
reverse-engineer it from the bytes.

Requests (stdin, one per line):
    {"type": "chunk", "seq": <int>, "pcm": "<base64 s16le mono 16kHz>"}
    {"type": "close"}

Responses (stdout, one per line):
    {"type": "ready", "model": "...", "device": "...", "computeType": "..."}
        — emitted exactly once, before any chunk is processed.
    {"type": "result", "seq": <int>, "segments": [{"startMs","endMs","text"}],
     "processingMs": <int>, "gap": <bool>}
        — one per "chunk" request, in the SAME ORDER requests arrived
          (the Node side relies on strict FIFO order to correlate
          request/response — it does not match on `seq`).
    {"type": "fatal", "message": "..."}
        — model failed to load; process exits 1 right after.

Windowing — reuses the ~/projects/aatilis_ops/tools/transcribe/live.py idea
(new audio + a short overlap tail, `emitted_to` dedupe, condition_on_
previous_text=False, VAD, no initial_prompt) but fixes live.py's own bug:
when live.py fell behind, it decoded `avail - start_frame` — i.e. the
WHOLE backlog since the last overlap point — in one window, so the window
kept growing the further behind it got, which made it slower still and
produced the repetition loops the architect's plan calls out. Here the
decode window is HARD-CAPPED at WINDOW_CAP_MS (12s default): once the
carried-over tail plus the new chunk exceeds the cap, the OLDEST samples
are dropped (never decoded at normal resolution) rather than growing the
window. A dropped-behind chunk is still reflected as a `gap` in the
response to the NEXT chunk whose `seq` does not immediately follow — see
`Session._handle_chunk` — so the caller (meeting assistant API, card 4)
can show the lag and knows the second pass (`fa-large`) must not skip that
span.

Absolute time bookkeeping: each `LiveWorker` tracks `buffer_end_ms`, the
absolute ms position (from session start) of the end of all REAL audio fed
in so far, updated by each chunk's own decoded duration (not a fixed
nominal length) — so it never drifts even if a real chunk is a little
shorter or longer than ~10s. A missing `seq` (gap) is still accounted for
in nominal `chunk_ms` units (we have no real duration for audio that was
never sent), and resets the carried-over overlap tail to empty, since
splicing old audio across a real silence gap would be acoustically
meaningless and could itself trigger the repetition filter.
"""
import argparse
import base64
import json
import os
import sys
import time
from pathlib import Path


def _load_transcribe_module(tool_dir: str):
    sys.path.insert(0, tool_dir)
    import transcribe as T  # noqa: N812 — matches server.js's own `T.` naming in comments
    return T


def _emit(obj):
    sys.stdout.write(json.dumps(obj, ensure_ascii=False) + "\n")
    sys.stdout.flush()


def _log(msg):
    print(f"[live_worker] {msg}", file=sys.stderr, flush=True)


# ------------------------------------------------------------- repetition filter

def _has_repeated_ngram(words, min_repeats=3, max_n=8):
    """True if any run of 2..max_n consecutive words repeats >= min_repeats
    times anywhere in `words` — the shape faster-whisper's own hallucination
    loops take ("خیلی خیلی خیلی ممنون ممنون ممنون ..."). Cheap O(n*max_n)."""
    n_words = len(words)
    if n_words < 2 * min_repeats:
        return False
    upper = min(max_n, n_words // min_repeats)
    for n in range(2, max(upper, 2) + 1):
        counts = {}
        for i in range(n_words - n + 1):
            gram = tuple(words[i : i + n])
            c = counts.get(gram, 0) + 1
            counts[gram] = c
            if c >= min_repeats:
                return True
    return False


def is_repetitive_segment(text, compression_ratio, ratio_threshold=2.4):
    """Card's own filter: `compression_ratio > 2.4` OR an n-gram repeated
    >= 3 times. `compression_ratio` is faster-whisper's own per-segment
    gzip-ratio-of-tokens field — high values are its own documented signal
    for a hallucinated/looping segment."""
    if compression_ratio is not None and compression_ratio > ratio_threshold:
        return True
    return _has_repeated_ngram(text.split())


# ------------------------------------------------------------------- session

class LiveSession:
    """All per-session windowing state. One instance for the process's
    entire lifetime (one child == one session)."""

    def __init__(
        self,
        model,
        T,
        sample_rate,
        chunk_ms,
        overlap_ms,
        window_cap_ms,
        language,
        max_new_tokens=None,
        hallucination_silence_threshold=2.0,
        no_repeat_ngram_size=3,
        repetition_penalty=1.1,
        temperature=(0.0, 0.2),
    ):
        self.model = model
        self.T = T
        self.sample_rate = sample_rate
        self.chunk_ms = chunk_ms
        self.overlap_ms = overlap_ms
        self.window_cap_ms = window_cap_ms
        self.language = language
        # 🔴 Bug fix (measured on 103: one fa-large chunk decoded for 32.7s —
        # hallucination/long autoregressive run, see README "Live sessions"
        # measurement table). Four faster-whisper 1.2.1 knobs (verified
        # present via `inspect.signature(WhisperModel.transcribe)` against
        # the installed /opt/transcriber/site/faster_whisper, all four
        # accepted) bound worst-case decode time for one window instead of
        # only bounding it indirectly through WINDOW_CAP_MS (which bounds
        # input length, not generated-token count):
        #   - max_new_tokens: hard cap on generated tokens. Sized for the
        #     window length at ~10 tokens/s of audio (a live window is
        #     speech-dense Persian, not silence) if the caller did not pass
        #     one explicitly — ~120 tokens for the default 12s cap, matching
        #     the card's own "~100-120 tokens" estimate, but tied to
        #     `window_cap_ms` so it does not silently mismatch if that
        #     changes later.
        #   - no_repeat_ngram_size=3: stops the SAME 3-gram from being
        #     generated twice — this is the direct cause of the 32.7s run
        #     (faster-whisper's own repeated "خیلی خیلی خیلی..." loop), so
        #     this prevents the slow decode from happening at all, not just
        #     filtering its output after the fact (the existing
        #     `is_repetitive_segment` filter below still runs as a
        #     belt-and-suspenders drop for whatever gets through).
        #   - repetition_penalty=1.1: mild additional discouragement of
        #     repeated tokens, cheap and compounds with no_repeat_ngram_size.
        #   - temperature=[0.0, 0.2] (not the library default
        #     [0.0,0.2,0.4,0.6,0.8,1.0]): faster-whisper retries the WHOLE
        #     window at the next temperature whenever compression_ratio or
        #     avg_logprob fail their thresholds, so six candidate
        #     temperatures is a worst case of 6x decode time for one window;
        #     capping the fallback ladder at two keeps that worst case at 2x
        #     and anything beyond fa-large's two best temperatures was never
        #     it getting MORE right, so quality has no downside here.
        self.max_new_tokens = max_new_tokens or max(60, min(200, round(window_cap_ms / 1000.0 * 10)))
        self.hallucination_silence_threshold = hallucination_silence_threshold
        self.no_repeat_ngram_size = no_repeat_ngram_size
        self.repetition_penalty = repetition_penalty
        self.temperature = list(temperature)

        self._np = __import__("numpy")
        self._carry = self._np.zeros(0, dtype="float32")
        self._buffer_end_ms = 0.0
        self._emitted_to_ms = 0.0
        self._expected_seq = 0
        self._cache = {}  # seq -> response dict, for idempotent duplicates

    def _decode_pcm_b64(self, pcm_b64):
        raw = base64.b64decode(pcm_b64)
        samples = self._np.frombuffer(raw, dtype="<i2").astype("float32") / 32768.0
        return samples

    def handle_chunk(self, seq, pcm_b64):
        if seq in self._cache:
            return self._cache[seq]
        if seq < self._expected_seq:
            # Older than what we've already advanced past and never cached
            # (should not normally happen — a duplicate is always cached).
            # Treat as a no-op success with no new text rather than
            # corrupting the rolling buffer with out-of-order audio.
            return {"type": "result", "seq": seq, "segments": [], "processingMs": 0, "gap": False}

        t0 = time.time()
        gap = False
        if seq > self._expected_seq:
            missing = seq - self._expected_seq
            self._buffer_end_ms += missing * self.chunk_ms
            self._carry = self._np.zeros(0, dtype="float32")
            gap = True

        audio = self._decode_pcm_b64(pcm_b64)
        new_duration_ms = len(audio) / self.sample_rate * 1000.0

        carry_duration_ms = len(self._carry) / self.sample_rate * 1000.0
        window_start_ms = self._buffer_end_ms - carry_duration_ms
        window = self._np.concatenate([self._carry, audio]) if len(self._carry) else audio

        cap_samples = int(self.window_cap_ms / 1000.0 * self.sample_rate)
        if len(window) > cap_samples:
            drop = len(window) - cap_samples
            window = window[drop:]
            window_start_ms += drop / self.sample_rate * 1000.0

        segments, _info = self.model.transcribe(
            window,
            language=None if self.language == "auto" else self.language,
            beam_size=1,
            vad_filter=True,
            vad_parameters={"min_silence_duration_ms": 500},
            # Same must-not as live.py/transcribe.py: conditioning on the
            # previous window's text is what turns one hallucinated segment
            # into a repetition loop across the whole rest of a long file.
            condition_on_previous_text=False,
            initial_prompt=None,
            # Decode-time bound — see the long comment in __init__ for why
            # each of these five.
            max_new_tokens=self.max_new_tokens,
            hallucination_silence_threshold=self.hallucination_silence_threshold,
            no_repeat_ngram_size=self.no_repeat_ngram_size,
            repetition_penalty=self.repetition_penalty,
            temperature=self.temperature,
        )

        out = []
        for s in segments:
            abs_start_ms = window_start_ms + s.start * 1000.0
            abs_end_ms = window_start_ms + s.end * 1000.0
            if abs_end_ms <= self._emitted_to_ms + 50:  # live.py's own 0.05s epsilon
                continue
            if is_repetitive_segment(s.text, s.compression_ratio):
                continue
            text = self.T.normalize_fa(s.text)
            if not text:
                continue
            out.append({"startMs": round(abs_start_ms), "endMs": round(abs_end_ms), "text": text})
            self._emitted_to_ms = max(self._emitted_to_ms, abs_end_ms)

        overlap_samples = int(self.overlap_ms / 1000.0 * self.sample_rate)
        self._carry = window[-overlap_samples:] if len(window) > overlap_samples else window
        self._buffer_end_ms += new_duration_ms
        self._expected_seq = seq + 1

        response = {
            "type": "result",
            "seq": seq,
            "segments": out,
            "processingMs": round((time.time() - t0) * 1000),
            "gap": gap,
        }
        self._cache[seq] = response
        return response


def main():
    ap = argparse.ArgumentParser(description="resident live-session transcription worker")
    ap.add_argument("--tool-dir", required=True, help="aatilis_ops/tools/transcribe (unmodified transcribe.py lives here)")
    ap.add_argument("--model", required=True)
    ap.add_argument("--threads", type=int, default=4)
    ap.add_argument("--device", default="cpu")
    ap.add_argument("--compute-type", default="auto")
    ap.add_argument("--language", default="fa")
    ap.add_argument("--sample-rate", type=int, default=16000)
    ap.add_argument("--chunk-ms", type=float, default=10000.0, help="nominal chunk duration, used only to size a gap when a seq is missing")
    ap.add_argument("--overlap-ms", type=float, default=2000.0)
    ap.add_argument("--window-cap-ms", type=float, default=12000.0)
    # Decode-time bound knobs (see LiveSession.__init__'s comment) — all
    # optional, all documented in README.md "Live sessions" with their
    # defaults so a measurement re-run can override them without editing
    # this file.
    ap.add_argument("--max-new-tokens", type=int, default=None, help="default: ~10 tokens/s of --window-cap-ms, clamped to [60,200]")
    ap.add_argument("--hallucination-silence-threshold", type=float, default=2.0)
    ap.add_argument("--no-repeat-ngram-size", type=int, default=3)
    ap.add_argument("--repetition-penalty", type=float, default=1.1)
    ap.add_argument("--temperature", default="0.0,0.2", help="comma-separated fallback ladder, e.g. '0.0,0.2'")
    args = ap.parse_args()
    try:
        temperature = [float(t) for t in args.temperature.split(",") if t.strip()]
    except ValueError as err:
        _emit({"type": "fatal", "message": f"bad --temperature {args.temperature!r}: {err}"})
        sys.exit(1)
    if not temperature:
        _emit({"type": "fatal", "message": f"--temperature {args.temperature!r} produced an empty list"})
        sys.exit(1)

    try:
        T = _load_transcribe_module(args.tool_dir)
    except Exception as err:  # pragma: no cover — surfaced to the parent as a fatal line
        _emit({"type": "fatal", "message": f"import transcribe.py from {args.tool_dir} failed: {err}"})
        sys.exit(1)

    try:
        # transcribe.py's own load_model() hardcodes
        # `cpu_threads=os.cpu_count() or 4` — there is no parameter to pass
        # a different thread count, and the card forbids editing
        # transcribe.py. Monkeypatching os.cpu_count() for the duration of
        # this one call is the least invasive way to let the card's own
        # 4/6/8-thread measurement sweep drive the SAME unmodified
        # load_model() the clip endpoint uses, instead of hand-rolling a
        # second WhisperModel(...) construction path that could drift from
        # it (repo resolution, cuda fallback order, etc).
        _orig_cpu_count = os.cpu_count
        os.cpu_count = lambda: args.threads
        try:
            model, dev, ct = T.load_model(args.model, args.device, args.compute_type)
        finally:
            os.cpu_count = _orig_cpu_count
    except SystemExit as err:
        _emit({"type": "fatal", "message": f"model load failed: {err}"})
        sys.exit(1)
    except Exception as err:  # pragma: no cover
        _emit({"type": "fatal", "message": f"model load failed: {err}"})
        sys.exit(1)

    session = LiveSession(
        model=model,
        T=T,
        sample_rate=args.sample_rate,
        chunk_ms=args.chunk_ms,
        overlap_ms=args.overlap_ms,
        window_cap_ms=args.window_cap_ms,
        language=args.language,
        max_new_tokens=args.max_new_tokens,
        hallucination_silence_threshold=args.hallucination_silence_threshold,
        no_repeat_ngram_size=args.no_repeat_ngram_size,
        repetition_penalty=args.repetition_penalty,
        temperature=temperature,
    )

    _emit({"type": "ready", "model": args.model, "device": dev, "computeType": ct})
    _log(f"ready model={args.model} device={dev} compute={ct} threads={args.threads}")

    for line in sys.stdin:
        line = line.strip()
        if not line:
            continue
        try:
            msg = json.loads(line)
        except json.JSONDecodeError as err:
            _emit({"type": "error", "message": f"bad json line: {err}"})
            continue

        msg_type = msg.get("type")
        if msg_type == "close":
            break
        if msg_type != "chunk":
            _emit({"type": "error", "message": f"unknown message type {msg_type!r}"})
            continue

        seq = msg.get("seq")
        pcm_b64 = msg.get("pcm", "")
        if not isinstance(seq, int) or seq < 0:
            _emit({"type": "error", "message": f"invalid seq {seq!r}"})
            continue
        try:
            response = session.handle_chunk(seq, pcm_b64)
        except Exception as err:  # never let one bad chunk kill the whole session
            _log(f"chunk seq={seq} failed: {err}")
            _emit({"type": "error", "seq": seq, "message": str(err)})
            continue
        _emit(response)

    _log("stdin closed — exiting")


if __name__ == "__main__":
    main()
