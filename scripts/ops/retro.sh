#!/usr/bin/env bash
# retro.sh — measure a finished session against the protocol, so the lessons come from
# numbers rather than from whoever happens to remember.
#
#   ./scripts/ops/retro.sh --self
#   ./scripts/ops/retro.sh --session 5184316e
#   ./scripts/ops/retro.sh --manager --since 7      # every manager session this week
#
# It reports what a retro needs and cannot easily be recalled: how many rounds of
# questions were asked and whether any topic was asked twice, how much of the work was
# delegated rather than done in the expensive session, whether the handoff rule was
# honoured, and which cards turned into commits.
#
# Token numbers come from token-report.sh --json — there is one transcript token
# scanner in this repo, not several. Feed the output to /impl-retro, which turns the
# findings into edits in the doc that owns each kind of lesson.
set -uo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

SEL=(); SINCE=7
while [ $# -gt 0 ]; do
  case "$1" in
    --self)    SEL+=(--self); shift ;;
    --session) SEL+=(--session "$2"); shift 2 ;;
    --manager) SEL+=(--manager); shift ;;
    --since)   SINCE="$2"; shift 2 ;;
    --projects) SEL+=(--projects); shift ;;
    -h|--help) sed -n '2,16p' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
    *) echo "unknown argument: $1" >&2; exit 1 ;;
  esac
done
[ ${#SEL[@]} -gt 0 ] || SEL=(--manager)

# which transcripts, and their token figures, from the existing scanner
ROWS=$("$HERE/session-report.sh" "${SEL[@]}" --since "$SINCE" --json 2>/dev/null || echo '[]')
TOK=$("$HERE/token-report.sh" --projects --since "$SINCE" --json 2>/dev/null || echo '[]')

ROWS="$ROWS" TOK="$TOK" python3 <<'PY'
import json, os, re, sys, collections, difflib

rows = json.loads(os.environ["ROWS"] or "[]")
tok  = {r["session"]: r for r in json.loads(os.environ["TOK"] or "[]")}
if not rows:
    sys.exit("no matching sessions")

def norm(q):
    q = re.sub(r"[\s‌]+", " ", q or "").strip()
    q = re.sub(r"[—–\-—:،,.()«»\"']", "", q)
    return q.lower()

def scan(path):
    asks, agents, tools = [], collections.Counter(), collections.Counter()
    handoff = False; cards = []
    with open(path, errors="ignore") as fh:
        for line in fh:
            try: o = json.loads(line)
            except Exception: continue
            m = o.get("message") or {}
            if o.get("type") == "user" and not o.get("isSidechain"):
                c = m.get("content")
                txt = c if isinstance(c, str) else ""
                if isinstance(c, list) and c and isinstance(c[0], dict) and c[0].get("type") == "text":
                    txt = c[0].get("text") or ""
                # only a typed command counts — the chip prompt itself mentions
                # "/impl-handoff" in prose, which matched and reported a false yes
                if txt.strip().startswith("/impl-handoff"): handoff = True
            if o.get("type") != "assistant": continue
            for b in (m.get("content") or []):
                if not isinstance(b, dict) or b.get("type") != "tool_use": continue
                nm = b.get("name") or "?"
                if not o.get("isSidechain"): tools[nm] += 1
                inp = b.get("input") or {}
                if nm == "AskUserQuestion" and not o.get("isSidechain"):
                    asks.append([q.get("question", "") for q in (inp.get("questions") or [])])
                elif nm == "Agent":
                    agents[inp.get("subagent_type") or "claude"] += 1
                elif nm == "Bash":
                    cmd = inp.get("command") or ""
                    for h in re.findall(r"git commit[^\n]*", cmd): cards.append(h[:60])
                if nm == "SlashCommand" and "impl-handoff" in json.dumps(inp): handoff = True
    return asks, agents, tools, handoff, cards

print("=" * 78)
for r in rows:
    t = tok.get(r["session"], {})
    asks, agents, tools, handoff, _ = scan(r["path"])
    rounds = len(asks)
    qs = [q for rnd in asks for q in rnd]

    # a topic asked in more than one round — the signal that a question was not settled
    repeats = []
    for i, a in enumerate(qs):
        for b in qs[i + 1:]:
            if a is b: continue
            if difflib.SequenceMatcher(None, norm(a)[:60], norm(b)[:60]).ratio() > 0.62:
                repeats.append((a[:70], b[:70]))
    seen = set(); repeats = [x for x in repeats if not (x[0] in seen or seen.add(x[0]))]

    # In this harness a spawned agent's turns are NOT written into the parent
    # transcript (verified: 0 sidechain records for a session that spawned four
    # agents) — they live in their own files. So the share of output produced inside
    # subagents is not measurable from here, and claiming 0% was simply wrong.
    # Count the delegations instead, and only report a share when one is recorded.
    out_main = sum(c.get("out", 0) for c in (t.get("per_model") or {}).values())
    side = t.get("sidechain_out") or 0
    deleg = 100.0 * side / (side + out_main) if side else None
    n_agents = sum(agents.values())

    print(f"session  {r['session'][:8]}  {r.get('title') or ''}")
    print(f"  model {','.join(r.get('models') or ['-'])}  effort {r.get('effort') or '-'}"
          f"   turns {r.get('user',0)} human / {t.get('requests', r.get('asst',0))} requests"
          f"   context {r.get('pct',0):.0f}%")
    print(f"  questions       {rounds} round(s), {len(qs)} question(s)")
    share = f", {deleg:.0f}% of recorded output" if deleg is not None else ""
    print(f"  delegated       {n_agents} agent call(s){share}"
          f"   {', '.join(f'{k}×{v}' for k, v in agents.most_common()) or '— none'}")
    print(f"  handoff run     {'yes' if handoff else 'not in this transcript'}")
    print(f"  top tools       {', '.join(f'{k}×{v}' for k, v in tools.most_common(5))}")

    findings = []
    if repeats:
        findings.append(("REPEATED QUESTION",
            f"{len(repeats)} topic(s) asked in more than one round — the first answer did not "
            f"settle it, or it was not a decision worth a round. First: «{repeats[0][0]}»"))
    if r.get("pct", 0) >= 50 and not handoff:
        findings.append(("HANDOFF SKIPPED",
            f"ended at {r['pct']:.0f}% context with no /impl-handoff — the rule in "
            f"IMPLEMENTATION_MANAGEMENT §5 was not followed"))
    if r.get("compacts"):
        findings.append(("AUTO-COMPACTED",
            f"compacted {r['compacts']}× — context was dropped and nobody knows what"))
    if n_agents == 0 and t.get("requests", 0) > 150:
        findings.append(("NO DELEGATION",
            f"{t['requests']} requests and not one Agent call — expensive reading happened "
            f"in this session's own context, which it then carries to the end"))
    if rounds and len(qs) / rounds > 4.2:
        findings.append(("OVERSIZED ROUNDS",
            f"{len(qs)/rounds:.1f} questions per round — rounds above ~4 are hard to answer well"))
    if t.get("requests", 0) > 500 and n_agents < 3:
        findings.append(("LONG WITH LITTLE DELEGATION",
            f"{t['requests']} requests but only {n_agents} agent call(s) — a session this long "
            f"almost always had reading in it that belonged in a subagent"))

    if findings:
        print("  findings:")
        for tag, msg in findings:
            print(f"    ⚠ {tag} — {msg}")
    else:
        print("  findings:      none — this session followed the protocol")
    print("=" * 78)

print("""
Next: run /impl-retro to turn these into edits in the doc that owns each lesson.
A finding is only worth writing down if it would change what the next session does.
""")
PY
