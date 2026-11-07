#!/usr/bin/env python3
"""PreToolUse hook — block general-purpose subagents and enforce opus for legal doc-writer.

Acts only on tool_name "Agent" or "Task".

Rules
-----
a) subagent_type empty, missing, "general-purpose", or "claude", AND the prompt
   does not contain the escape token ``ALLOW_GENERAL_PURPOSE`` ⇒ deny with a
   Persian note listing the correct specialist to use instead.

b) subagent_type == "doc-writer", model param is not "opus", and the prompt
   contains a legal marker (قرارداد|حقوقی|LGL|الحاقیه|اظهارنامه|دادخواست),
   AND the prompt does not contain ``ALLOW_SONNET_LEGAL`` ⇒ deny: use opus.

c) isolation == "worktree" ⇒ deny (Saeed 1405/08/17, EXC-M7: one shared checkout per user,
   worktrees are over-engineering; commit on main with explicit `git add <path>`).

Allow ⇒ exit 0 with no output.
Any error ⇒ exit 0 silently (never block by crash).

Install (user level):
  ~/.claude/settings.json → hooks.PreToolUse → matcher "Agent|Task" → command:
  python3 /home/saeed/projects/atlas-platform/scripts/ops/agent-guard.py
"""

import json
import re
import sys

GENERAL_PURPOSE_TYPES = {"", "general-purpose", "claude"}

LEGAL_RE = re.compile(
    r"قرارداد|حقوقی|LGL|الحاقیه|اظهارنامه|دادخواست",
    re.UNICODE,
)

DENY_GP = (
    "subagent عمومی (general-purpose) مجاز نیست. "
    "نوع مناسب را انتخاب کن:\n"
    "  • سنجش/جست‌وجوی مخزن ⇒ impl-scout\n"
    "  • پیش‌نویس سند/پژوهش فارسی ⇒ doc-writer\n"
    "  • ویرایش کد ⇒ impl-chore / impl-feature / impl-build\n"
    "  • موج ≥۲ ⇒ wave-runner\n"
    "  برای استثنا: عبارت «ALLOW_GENERAL_PURPOSE: <دلیل>» را در پرامپت بگذار."
)

DENY_LEGAL_SONNET = (
    "سند حقوقی ⇒ model: \"opus\". "
    "پرامپت حاوی نشانه‌ی حقوقی است و doc-writer بدون opus اجرا نمی‌شود. "
    "برای استثنا «ALLOW_SONNET_LEGAL» را در پرامپت بگذار."
)


DENY_WORKTREE = (
    "isolation: \"worktree\" مجاز نیست (سعید ۱۴۰۵/۰۸/۱۷، EXC-M7). "
    "هر کاربر یک checkout و یک dev دارد؛ دستیار روی همان main کار کند و فقط `git add <مسیر>` بزند. "
    "پارامتر isolation را حذف کن."
)


def deny(reason: str) -> None:
    print(json.dumps(
        {
            "hookSpecificOutput": {
                "hookEventName": "PreToolUse",
                "permissionDecision": "deny",
                "permissionDecisionReason": reason,
            }
        },
        ensure_ascii=False,
    ))


def main() -> None:
    try:
        data = json.load(sys.stdin)
    except Exception:
        sys.exit(0)

    try:
        tool_name = data.get("tool_name", "")
        if tool_name not in ("Agent", "Task"):
            sys.exit(0)

        tool_input = data.get("tool_input") or {}
        subagent_type = (tool_input.get("subagent_type") or "").strip().lower()
        prompt = tool_input.get("prompt") or ""
        model = (tool_input.get("model") or "").strip().lower()

        # Rule c: no worktree isolation
        if (tool_input.get("isolation") or "").strip().lower() == "worktree":
            deny(DENY_WORKTREE)
            sys.exit(0)

        # Rule a: block general-purpose
        if subagent_type in GENERAL_PURPOSE_TYPES:
            if "ALLOW_GENERAL_PURPOSE" not in prompt:
                deny(DENY_GP)
                sys.exit(0)

        # Rule b: doc-writer + legal + non-opus
        if subagent_type == "doc-writer":
            if model != "opus" and LEGAL_RE.search(prompt):
                if "ALLOW_SONNET_LEGAL" not in prompt:
                    deny(DENY_LEGAL_SONNET)
                    sys.exit(0)

    except Exception:
        sys.exit(0)


if __name__ == "__main__":
    main()
