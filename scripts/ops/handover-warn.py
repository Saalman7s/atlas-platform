#!/usr/bin/env python3
"""UserPromptSubmit hook — «تحویل کار» warning past the context threshold.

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

Install (user level, every session on the machine):
  ~/.claude/settings.json → hooks.UserPromptSubmit → command:
  python3 /home/saeed/projects/atlas-platform/scripts/ops/handover-warn.py
"""
import json
import os
import sys

TAIL_BYTES = 4 * 1024 * 1024  # last assistant turn is always near the end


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


def main():
    try:
        data = json.load(sys.stdin)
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
    except Exception:
        return


if __name__ == "__main__":
    main()
