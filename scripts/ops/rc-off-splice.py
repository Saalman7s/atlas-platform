#!/usr/bin/env python3
"""rc-off-splice.py — SMO-M30/4.

Strips `--remote-control` / `--remote-control-session-name-prefix` tokens out
of `jobs/<id>/state.json`'s `respawnFlags`, in the same three shapes
`services/session-console/lib/strip-rc.js` already handles for the wake path
(embedded-value, bare flag, and two-token-with-separate-value) — ported here
because this script runs from a shell script, not from session-console's own
Node process.

Only called by `rc-off.sh`, and only right after it has confirmed (via
`bridgeSessionId` going to `null`) that Remote Control is actually
disconnected on a session that was just proven idle — never on a session that
could still be mid-turn. Writes back only `state["respawnFlags"]`; every other
key is round-tripped unchanged (this is an operational runtime file owned by
the CLI/daemon, not a tracked data file whose byte-for-byte diff matters, but
there is still no reason to touch more than the one field).

Usage: rc-off-splice.py <path-to-state.json>
Exits 0 (no-op, prints so) when there was nothing to strip — safe to call on
any state.json, not just ones that actually had `--remote-control`.
"""
import json
import sys


def strip_remote_control(flags):
    if not isinstance(flags, list):
        return []
    out = []
    i = 0
    while i < len(flags):
        el = flags[i]
        if not isinstance(el, str):
            out.append(el)
            i += 1
            continue
        if el.startswith("--remote-control=") or el.startswith(
            "--remote-control-session-name-prefix="
        ):
            i += 1
            continue
        if el in ("--remote-control", "--remote-control-session-name-prefix"):
            nxt = flags[i + 1] if i + 1 < len(flags) else None
            if isinstance(nxt, str) and not nxt.startswith("-"):
                i += 1
            i += 1
            continue
        out.append(el)
        i += 1
    return out


def main():
    if len(sys.argv) != 2:
        print("usage: rc-off-splice.py <path-to-state.json>", file=sys.stderr)
        sys.exit(2)

    path = sys.argv[1]
    with open(path, "r", encoding="utf-8") as f:
        state = json.load(f)

    before = state.get("respawnFlags")
    after = strip_remote_control(before)

    if after == before:
        print(f"{path}: respawnFlags already clean, nothing to strip")
        return

    state["respawnFlags"] = after
    with open(path, "w", encoding="utf-8") as f:
        json.dump(state, f, indent=2, ensure_ascii=False)
        f.write("\n")
    print(f"{path}: stripped --remote-control from respawnFlags ({before} -> {after})")


if __name__ == "__main__":
    main()
