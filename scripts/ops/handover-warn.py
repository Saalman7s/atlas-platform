#!/usr/bin/env python3
"""UserPromptSubmit + PostToolUse hook — «تحویل کار» warning past the context threshold.

Reads the session transcript (path from the hook's stdin JSON), takes the prompt size
of the LAST main-thread assistant turn (input + cache read + cache creation), and when
it is past the threshold tells both sides:
  - the agent, via additionalContext: start «تحویل کار» (docs/smart-org/AGENT_ORG.md §۴)
    and ask the successor gate role (§۴-۶), not the operator, whether to build the successor
  - the operator, via systemMessage: shown on screen, so a human driving over Remote
    Control sees the handover is due and can nudge the agent if it does not start.

Threshold: 200k tokens (IMPLEMENTATION_MANAGEMENT §۵), override with
HANDOVER_WARN_TOKENS. Silent (exit 0, no output) under the threshold or on any error —
a broken hook must never block a prompt.

PostToolUse mode: only fires for main-thread sessions (no agent_id/agent_type in hook
data, and transcript path does not contain /subagents/). Emits at most once per 20k-token
bucket above the threshold; state lives in ${TMPDIR:-/tmp}/handover-warn/<session_id>.

Install (user level, every session on the machine):
  ~/.claude/settings.json → hooks:
    UserPromptSubmit → command:
      python3 /home/saeed/projects/atlas-platform/scripts/ops/handover-warn.py
    PostToolUse → command:
      python3 /home/saeed/projects/atlas-platform/scripts/ops/handover-warn.py
"""
import json
import os
import re
import sys

TAIL_BYTES = 4 * 1024 * 1024  # last assistant turn is always near the end
BUCKET_SIZE = 20_000           # re-warn every 20k tokens above threshold


def last_prompt_tokens(path):
    size = os.path.getsize(path)
    with open(path, "rb") as fh:
        if size > TAIL_BYTES:
            fh.seek(size - TAIL_BYTES)
            fh.readline()  # drop the partial first line
        lines = fh.read().decode("utf-8", errors="ignore").splitlines()
    for line in reversed(lines):
        if '"usage"' not in line:
            continue
        try:
            o = json.loads(line)
        except ValueError:
            continue
        if o.get("type") != "assistant" or o.get("isSidechain"):
            continue
        u = (o.get("message") or {}).get("usage") or {}
        n = (u.get("input_tokens") or 0) + (u.get("cache_read_input_tokens") or 0) \
            + (u.get("cache_creation_input_tokens") or 0)
        if n:
            return n
    return 0


def _safe_id(raw):
    """Make session/agent id safe to use as a filename."""
    safe = re.sub(r'[^A-Za-z0-9_.\-]', '_', raw)
    return safe or "unknown"


def _current_bucket(n, limit):
    """0-based bucket: 0 = first crossing, 1 = +20k above threshold, …"""
    return (n - limit) // BUCKET_SIZE


def _read_last_bucket(state_file):
    try:
        return int(open(state_file).read().strip())
    except Exception:
        return -1


def _write_last_bucket(state_file, bucket):
    try:
        with open(state_file, "w") as f:
            f.write(str(bucket))
    except Exception:
        pass


def _warn_texts(n, limit):
    """Return (system_message, additional_context) strings."""
    k = n // 1000
    system_msg = (
        f"⚠️ کانتکس این سشن ~{k}k توکن است (سقف {limit // 1000}k). "
        f"agent خودش «تحویل کار» می‌کند: گزارش تحویل + پیام به دروازه‌ی جانشین "
        f"(AGENT_ORG §۴-۶) — لازم نیست تو جانشین را تأیید کنی."
    )
    additional_ctx = (
        f"[هشدار تحویل کار] کانتکس این سشن ~{k}k توکن است و از سقف "
        f"{limit // 1000}k گذشته. کار تازه شروع نکن. همین پیام را جواب بده، "
        "بسته‌ی کار جاری را ببند و «تحویل کار» را شروع کن: گزارش تحویل + دفتر، "
        "بعد به‌جای سؤال از اپراتور به نقش دروازه‌ی جانشین پیام بده و طبق جوابش "
        "(بساز / منتظر انسان) عمل کن — روال: atlas-platform/docs/smart-org/AGENT_ORG.md "
        "§۴-۳ و §۴-۶؛ نقش دروازه را tenant در §۹ تعیین کرده."
    )
    return system_msg, additional_ctx


def handle_post_tool_use(data):
    """PostToolUse path: main-thread only, bucket-gated."""
    # Rule 1: main thread only — subagents have their own guard
    if data.get("agent_id") or data.get("agent_type"):
        return
    transcript_path = data.get("transcript_path") or ""
    if "/subagents/" in transcript_path:
        return

    if not transcript_path or not os.path.isfile(transcript_path):
        return

    limit = int(os.environ.get("HANDOVER_WARN_TOKENS", "200000"))
    n = last_prompt_tokens(transcript_path)
    if n < limit:
        return

    bucket = _current_bucket(n, limit)

    session_id = data.get("session_id") or "unknown"
    safe = _safe_id(session_id)
    state_dir = os.path.join(os.environ.get("TMPDIR", "/tmp"), "handover-warn")
    os.makedirs(state_dir, exist_ok=True)
    state_file = os.path.join(state_dir, safe)

    last_warned = _read_last_bucket(state_file)
    if bucket <= last_warned:
        return  # already warned at this bucket

    _write_last_bucket(state_file, bucket)

    system_msg, additional_ctx = _warn_texts(n, limit)
    print(json.dumps({
        "systemMessage": system_msg,
        "hookSpecificOutput": {
            "hookEventName": "PostToolUse",
            "additionalContext": additional_ctx,
        },
    }, ensure_ascii=False))


def handle_user_prompt_submit(data):
    """UserPromptSubmit path: original behaviour, unchanged."""
    path = data.get("transcript_path")
    if not path or not os.path.isfile(path):
        return
    limit = int(os.environ.get("HANDOVER_WARN_TOKENS", "200000"))
    n = last_prompt_tokens(path)
    if n < limit:
        return
    k = n // 1000
    print(json.dumps({
        "systemMessage": f"⚠️ کانتکس این سشن ~{k}k توکن است (سقف {limit // 1000}k). "
                         f"agent خودش «تحویل کار» می‌کند: گزارش تحویل + پیام به دروازه‌ی جانشین "
                         f"(AGENT_ORG §۴-۶) — لازم نیست تو جانشین را تأیید کنی.",
        "hookSpecificOutput": {
            "hookEventName": "UserPromptSubmit",
            "additionalContext": (
                f"[هشدار تحویل کار] کانتکس این سشن ~{k}k توکن است و از سقف "
                f"{limit // 1000}k گذشته. کار تازه شروع نکن. همین پیام را جواب بده، "
                "بسته‌ی کار جاری را ببند و «تحویل کار» را شروع کن: گزارش تحویل + دفتر، "
                "بعد به‌جای سؤال از اپراتور به نقش دروازه‌ی جانشین پیام بده و طبق جوابش "
                "(بساز / منتظر انسان) عمل کن — روال: atlas-platform/docs/smart-org/AGENT_ORG.md "
                "§۴-۳ و §۴-۶؛ نقش دروازه را tenant در §۹ تعیین کرده."),
        },
    }, ensure_ascii=False))


def main():
    try:
        data = json.load(sys.stdin)
        event = data.get("hook_event_name", "")
        if event == "PostToolUse":
            handle_post_tool_use(data)
        else:
            handle_user_prompt_submit(data)
    except Exception:
        return


if __name__ == "__main__":
    main()
