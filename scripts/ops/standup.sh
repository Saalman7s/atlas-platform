#!/usr/bin/env bash
# standup.sh — the periodic status digest: what each operator's sessions did, across
# every repo and every Claude account, plus what actually landed in git.
#
# Built to be run by cron, not by a manager session. A manager writing this report
# costs Opus tokens every hour for numbers that are free to compute; ask the manager
# for judgement at the end of the day instead. See docs/core/ops/TOKEN_ECONOMY.md.
#
#   ./scripts/ops/standup.sh                    # since midnight, all repos, all accounts
#   ./scripts/ops/standup.sh --hours 1          # the last hour
#   ./scripts/ops/standup.sh --notify           # one line, for PushNotification / a bot
#   ./scripts/ops/standup.sh --markdown out.md  # a file to keep
#   ./scripts/ops/standup.sh --quiet-if-idle    # print nothing when nothing happened (cron)
#
# Reads only what is already on disk: it composes session-report.sh --json and
# token-report.sh --json, so there is one transcript scanner, not three.
set -uo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$HERE/../.."

HOURS=""; MODE=text; OUT=""; QUIET=0; REPOS_DEFAULT="$HOME/projects/atlas-platform $HOME/projects/aatilis_ops $HOME/projects/shaback"
REPOS="${ATLAS_STANDUP_REPOS:-$REPOS_DEFAULT}"
while [ $# -gt 0 ]; do
  case "$1" in
    --hours)         HOURS="$2"; shift 2 ;;
    --notify)        MODE=notify; shift ;;
    --json)          MODE=json; shift ;;
    --markdown)      MODE=markdown; OUT="${2:-}"; shift; [ -n "$OUT" ] && shift ;;
    --quiet-if-idle) QUIET=1; shift ;;
    --repos)         REPOS="$2"; shift 2 ;;
    -h|--help)       sed -n '2,18p' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
    *) echo "unknown argument: $1" >&2; exit 1 ;;
  esac
done

# window: --hours N, else since local midnight
if [ -n "$HOURS" ]; then
  SINCE_DAYS=$(python3 -c "print($HOURS/24.0)")
  SINCE_EPOCH=$(python3 -c "import time;print(int(time.time()-$HOURS*3600))")
  WINDOW="the last $HOURS hour(s)"
else
  SINCE_EPOCH=$(date -d 'today 00:00' +%s)
  SINCE_DAYS=$(python3 -c "import time;print(max(0.01,(time.time()-$SINCE_EPOCH)/86400))")
  WINDOW="today since midnight"
fi

SESSIONS=$("$HERE/session-report.sh" --projects --since "$SINCE_DAYS" --json 2>/dev/null || echo '[]')
TOKENS=$("$HERE/token-report.sh"  --projects --since "$SINCE_DAYS" --json 2>/dev/null || echo '[]')

# git activity per repo, in the same window
GITLOG=$(for r in $REPOS; do
  [ -d "$r/.git" ] || continue
  n=$(git -C "$r" log --oneline --since="@$SINCE_EPOCH" 2>/dev/null | wc -l)
  echo "REPO|$(basename "$r")|$n"
  git -C "$r" log --since="@$SINCE_EPOCH" --pretty=format:"COMMIT|$(basename "$r")|%h|%an|%s" 2>/dev/null
  echo
  d=$(git -C "$r" status --porcelain 2>/dev/null | grep -c . || true)
  echo "DIRTY|$(basename "$r")|$d"
done)

MODE="$MODE" WINDOW="$WINDOW" QUIET="$QUIET" OUT="$OUT" \
SESSIONS="$SESSIONS" TOKENS="$TOKENS" GITLOG="$GITLOG" python3 <<'PY'
import json, os, sys, time, datetime, collections

mode, window, quiet, out = os.environ["MODE"], os.environ["WINDOW"], os.environ["QUIET"] == "1", os.environ["OUT"]
sessions = json.loads(os.environ["SESSIONS"] or "[]")
tokens   = {r["session"]: r for r in json.loads(os.environ["TOKENS"] or "[]")}

OPERATORS = {}
try:
    with open(os.environ.get("ATLAS_OPERATORS",
              os.path.expanduser("~/.claude/operators.json"))) as fh:
        OPERATORS = {str(k): str(v) for k, v in json.load(fh).items()}
except Exception:
    pass
def who(o):
    if not o: return "(unknown account)"
    for pre, name in OPERATORS.items():
        if o.startswith(pre): return name
    return "@" + o[:6]

commits, repo_counts, dirty = [], {}, {}
for line in os.environ["GITLOG"].splitlines():
    parts = line.split("|")
    if parts[0] == "COMMIT" and len(parts) >= 5:
        commits.append(dict(repo=parts[1], hash=parts[2], author=parts[3], subject="|".join(parts[4:])))
    elif parts[0] == "REPO" and len(parts) >= 3:
        repo_counts[parts[1]] = int(parts[2] or 0)
    elif parts[0] == "DIRTY" and len(parts) >= 3:
        dirty[parts[1]] = int(parts[2] or 0)

by_op = collections.defaultdict(list)
for s in sessions:
    by_op[who(s.get("owner"))].append(s)

SHORT = {"claude-opus-5": "opus5", "claude-sonnet-5": "son5", "claude-sonnet-4-6": "son4.6",
         "claude-fable-5-1": "fable5.1"}
def shortmodel(m):
    if m.startswith("claude-haiku-4-5"): return "haiku4.5"
    return SHORT.get(m, m.replace("claude-", ""))

def k(n):
    for lim, suf in ((1e9,"B"),(1e6,"M"),(1e3,"k")):
        if abs(n) >= lim: return f"{n/lim:.1f}{suf}"
    return f"{n:.0f}"

handoff = [s for s in sessions if (s.get("pct") or 0) >= 50]
compacted = [s for s in sessions if s.get("compacts")]
total_req = sum(tokens.get(s["session"], {}).get("requests", 0) for s in sessions)
total_commits = sum(repo_counts.values())

if quiet and not sessions and not total_commits:
    sys.exit(0)

if mode == "json":
    print(json.dumps(dict(window=window, generated=datetime.datetime.now().isoformat(timespec="seconds"),
        sessions=len(sessions), requests=total_req, commits=total_commits,
        by_operator={op: [s["session"][:8] for s in ss] for op, ss in by_op.items()},
        needs_handoff=[s["session"][:8] for s in handoff],
        repos=repo_counts, uncommitted=dirty,
        commit_list=commits), ensure_ascii=False, indent=2))
    sys.exit(0)

if mode == "notify":
    bits = [f"{len(sessions)} session(s)", f"{total_req} requests", f"{total_commits} commit(s)"]
    if handoff:   bits.append(f"{len(handoff)} need handoff")
    if compacted: bits.append(f"{len(compacted)} compacted")
    print(f"{window}: " + " · ".join(bits))
    sys.exit(0)

L = []
w = L.append
md = mode == "markdown"
h1, h2 = ("# ", "## ") if md else ("", "")
w(f"{h1}standup — {window}")
w(f"generated {datetime.datetime.now():%Y-%m-%d %H:%M}")
w("")
w(f"{h2}summary")
w(f"  {len(sessions)} session(s) active · {total_req} API requests · {total_commits} commit(s) landed")
if handoff:
    w(f"  ⚠ {len(handoff)} session(s) past the 50% handoff threshold")
if compacted:
    w(f"  ⚠ {len(compacted)} session(s) were auto-compacted — context was dropped silently")
if not sessions:
    w("  no session activity in this window")
w("")

for op in sorted(by_op, key=lambda o: -len(by_op[o])):
    ss = sorted(by_op[op], key=lambda s: -(s.get("last") or 0))
    req = sum(tokens.get(s["session"], {}).get("requests", 0) for s in ss)
    w(f"{h2}{op} — {len(ss)} session(s), {req} requests")
    for s in ss:
        t = tokens.get(s["session"], {})
        flags = ""
        if (s.get("pct") or 0) >= 50: flags += "  ⚠HANDOFF"
        if s.get("compacts"):        flags += f"  ⚠compacted×{s['compacts']}"
        if s.get("errors"):          flags += f"  ({s['errors']} api error(s))"
        ago = int((time.time() - (s.get("last") or 0)) / 60)
        w(f"    {s['session'][:8]}  {(s.get('project') or '?'):10} "
          f"{','.join(shortmodel(m) for m in (s.get('models') or [])) or '-':14.14} {(s.get('effort') or '-'):6} "
          f"{t.get('requests', 0):>4} req  ctx {s.get('pct', 0):>3.0f}%  {ago:>4}m ago  "
          f"{(s.get('title') or '')[:44]}{flags}")
    w("")

w(f"{h2}what landed in git")
for repo, n in sorted(repo_counts.items(), key=lambda x: -x[1]):
    d = dirty.get(repo, 0)
    note = f"   ({d} uncommitted path(s))" if d else ""
    w(f"  {repo:18} {n:>3} commit(s){note}")
if commits:
    w("")
    for c in commits[:25]:
        w(f"    {c['repo']:14} {c['hash']}  {c['subject'][:64]}")
    if len(commits) > 25:
        w(f"    … and {len(commits)-25} more")
w("")
w("  A session with many requests and no commits is the signal to look at: either the")
w("  card was routed to the wrong model, or it is too big and needs splitting.")

text = "\n".join(L)
if md and out:
    with open(out, "w") as fh: fh.write(text + "\n")
    print(f"written to {out}")
else:
    print(text)
PY
