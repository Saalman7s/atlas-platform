#!/usr/bin/env bash
# rc-off.sh — turn off Remote Control on a LIVE manager session, in place —
# never stop/resume/respawn it.
#
# SMO-M30/4 (Saeed ۱۴۰۵/۰۸/۱۳): Remote Control is being removed from the smart
# org entirely, and the sessions that are live RIGHT NOW must drop it immediately.
# `claude --bg --resume` on the same account starts an empty copy of a running
# session instead of continuing it, and `claude respawn` replays state.json's
# `respawnFlags` VERBATIM — including `--remote-control` — so neither stop+resume
# nor respawn can be the mechanism; both either fork the session or bring RC
# straight back.
#
# Method (researched on a throwaway `--bg` session, not a real manager — see the
# card's own instruction): attach to the session in a pty and type the CLI's own
# in-session slash command, `/remote-control`, then confirm "Disconnect this
# session" in the menu it opens. No other mechanism was found — `claude --help`,
# `claude attach --help`, `claude agents --help`, and the managed-settings
# `disableRemoteControl` key (an org-policy switch, not a per-session action; see
# its own description string in the CLI binary) none offer a live, per-session
# disconnect. `/remote-control` while RC is active is the CLI's documented way to
# toggle it (its autocomplete entry literally reads "Disconnect Remote Control").
#
# Verified against jobs/<id>/state.json, before/after, on two disposable sessions:
#   - `bridgeSessionId` / `bridgeOwnerAccountUuid` go from set to null (RC bridge
#     actually dropped — not just a UI label).
#   - `pid` is UNCHANGED (same process; nothing was restarted).
#   - `state` is unchanged (`done` on one test session, `blocked` on the other —
#     see SAFE_STATES note below); the session answered a follow-up prompt
#     normally right after disconnecting.
#
# Limitation, confirmed (not guessed): the CLI does NOT rewrite `respawnFlags`
# when RC is disconnected this way — `--remote-control` stays in state.json, so a
# LATER `claude respawn <id>` would bring RC straight back. This script closes
# that gap itself, immediately after a confirmed disconnect, while the session is
# still idle: it splices `--remote-control` / `--remote-control-session-name-prefix`
# tokens out of state.json's `respawnFlags` (same three token shapes
# `services/session-console/lib/strip-rc.js` already handles for the wake path),
# using a raw array splice — never a JSON parse+mutate+stringify of the whole
# file, so nothing else in state.json can be reformatted or dropped by accident.
#
# SAFE_STATES: only a session whose CURRENT `claude agents --json --all` row has
# a live `pid` AND `state == done` is touched by default — never `working` (this
# machine's own rule: a working session is never disturbed), and NOT `blocked`
# either, even though one of the two test sessions above sat in `blocked` while
# genuinely idle with no open prompt: `blocked` is the SAME state
# `services/session-console/lib/attach_answer.py` was built to answer a pending
# `AskUserQuestion` dialog through, and state.json alone cannot tell "idle,
# nothing pending" apart from "waiting on a question right now" — typing
# `/remote-control` into an open question's answer box would corrupt it instead
# of opening the RC menu. Pass --include-blocked only after confirming by hand
# (e.g. `claude attach <id>` for a quick look, or the panel) that the session has
# no open prompt.
#
# Usage:
#   scripts/ops/rc-off.sh <station-config-dir> <id>... [--dry-run] [--include-blocked]
#
#   scripts/ops/rc-off.sh /home/saeed/.claude-zeynali a1b2c3d4 --dry-run
#   scripts/ops/rc-off.sh /home/saeed/.claude-zeynali a1b2c3d4 e5f6a7b8
#
# Never run against a real session without --dry-run first. The manager reviews
# the dry-run output, then runs it for real.
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
ATTACH_HELPER="$REPO_ROOT/services/session-console/lib/attach_answer.py"
SPLICE_HELPER="$SCRIPT_DIR/rc-off-splice.py"
CLAUDE_BIN="${CLAUDE_BIN:-$(command -v claude)}"

usage() { sed -n '2,54p' "$0" | sed 's/^# \{0,1\}//'; exit "${1:-0}"; }

[ $# -ge 1 ] || usage 1

STATION_DIR="$1"; shift
DRY_RUN=0
INCLUDE_BLOCKED=0
IDS=()

while [ $# -gt 0 ]; do
  case "$1" in
    --dry-run)         DRY_RUN=1; shift ;;
    --include-blocked) INCLUDE_BLOCKED=1; shift ;;
    -h|--help)         usage ;;
    -*)                echo "unknown argument: $1" >&2; usage 1 ;;
    *)                 IDS+=("$1"); shift ;;
  esac
done

[ -d "$STATION_DIR" ] || { echo "error: not a directory: $STATION_DIR" >&2; exit 1; }
[ ${#IDS[@]} -gt 0 ] || { echo "error: no session id given" >&2; usage 1; }
[ -x "$CLAUDE_BIN" ] || command -v "$CLAUDE_BIN" >/dev/null 2>&1 || { echo "error: claude binary not found: $CLAUDE_BIN" >&2; exit 1; }
[ -f "$ATTACH_HELPER" ] || { echo "error: missing $ATTACH_HELPER (services/session-console/lib — not this card's path, do not recreate it)" >&2; exit 1; }
[ -f "$SPLICE_HELPER" ] || { echo "error: missing $SPLICE_HELPER" >&2; exit 1; }

AGENTS_JSON="$(CLAUDE_CONFIG_DIR="$STATION_DIR" "$CLAUDE_BIN" agents --json --all 2>/dev/null)"

# Full disconnect flow in ONE attach, verified end-to-end on two disposable
# sessions: type "/remote-control" (autocomplete narrows to the single match and
# Enter runs it), then from the menu that opens — which defaults focus to
# "Continue", the non-destructive choice — move up twice to "Disconnect this
# session" and confirm.
DISCONNECT_KEYS="/,r,e,m,o,t,e,-,c,o,n,t,r,o,l,enter,up,up,enter"

exit_code=0

for id in "${IDS[@]}"; do
  row="$(echo "$AGENTS_JSON" | jq -c --arg id "$id" '[.[] | select(.id == $id)][0]')"

  if [ "$row" = "null" ] || [ -z "$row" ]; then
    echo "SKIP $id — not found in \`claude agents --json --all\`"
    exit_code=1
    continue
  fi

  pid="$(echo "$row" | jq -r '.pid // "null"')"
  state="$(echo "$row" | jq -r '.state // "null"')"

  if [ "$pid" = "null" ]; then
    echo "SKIP $id — no live pid (not actually running)"
    continue
  fi

  if [ "$state" = "working" ]; then
    echo "SKIP $id — state=working, never touch a session mid-turn (machine rule)"
    continue
  fi

  if [ "$state" = "blocked" ] && [ "$INCLUDE_BLOCKED" != 1 ]; then
    echo "SKIP $id — state=blocked (idle OR a pending AskUserQuestion — cannot tell from state.json alone); confirm by hand and re-run with --include-blocked"
    continue
  fi

  if [ "$state" != "done" ] && [ "$state" != "blocked" ]; then
    echo "SKIP $id — state=$state, not a recognized idle state"
    continue
  fi

  if [ "$DRY_RUN" = 1 ]; then
    echo "[dry-run] would disconnect Remote Control on $id (state=$state, pid=$pid), then strip respawnFlags"
    continue
  fi

  echo "$id — disconnecting Remote Control (state=$state, pid=$pid)…"
  python3 -I "$ATTACH_HELPER" "$id" "$CLAUDE_BIN" "$STATION_DIR" "$DISCONNECT_KEYS" >/tmp/rc-off-attach-"$id".log 2>&1 || {
    echo "FAIL $id — attach_answer.py exited non-zero, see /tmp/rc-off-attach-$id.log"
    exit_code=1
    continue
  }

  state_json="$STATION_DIR/jobs/$id/state.json"
  if [ ! -f "$state_json" ]; then
    echo "FAIL $id — no $state_json to verify against"
    exit_code=1
    continue
  fi

  bridge_after="$(python3 -I -c 'import json,sys; print(json.load(open(sys.argv[1])).get("bridgeSessionId"))' "$state_json")"
  if [ "$bridge_after" != "None" ]; then
    echo "FAIL $id — bridgeSessionId still set after the attempt (RC did not disconnect); left respawnFlags untouched"
    exit_code=1
    continue
  fi

  echo "OK $id — Remote Control disconnected (bridgeSessionId cleared)"
  python3 -I "$SPLICE_HELPER" "$state_json"
done

exit "$exit_code"
