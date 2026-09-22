#!/usr/bin/env bash
# session-report.sh — inspect Claude Code sessions for a project from their
# on-disk transcripts: title, model, effort, message count, last activity,
# estimated context usage, and cost.
#
# The context percentage is what the 50% manager-handoff rule is measured against.
# See docs/core/ops/IMPLEMENTATION_MANAGEMENT.md and docs/core/ops/SESSION_OVERSIGHT.md
set -euo pipefail
exec python3 - "$@" <<'PY'
import json, os, re, sys, glob, time, datetime, argparse

HOME = os.path.expanduser("~")

ap = argparse.ArgumentParser(prog="session-report.sh", add_help=True,
    description="Report on Claude Code sessions for a project.")
ap.add_argument("--project", default=os.environ.get("ATLAS_PROJECT_DIR", os.getcwd()),
                help="project working directory (default: cwd)")
ap.add_argument("--projects", action="store_true",
                help="every project with session history, not just this one — the "
                     "cross-repo board (atlas-platform + aatilis_ops + shaback + ...)")
ap.add_argument("--self", action="store_true",
                help="only this session (uses $CLAUDE_CODE_SESSION_ID)")
ap.add_argument("--session", help="only this session id (prefix match is enough)")
ap.add_argument("--manager", action="store_true",
                help="only sessions whose title looks like a manager session")
ap.add_argument("--since", type=float, default=7.0,
                help="only sessions active within this many days (default 7)")
ap.add_argument("--all", action="store_true", help="no time limit")
ap.add_argument("--window", type=int,
                default=int(os.environ.get("ATLAS_CTX_WINDOW", "1000000")),
                help="context window the %% figure is measured against (default 1000000)")
ap.add_argument("--account", help="only sessions owned by this account uuid (prefix is enough)")
ap.add_argument("--accounts", action="store_true",
                help="just list the accounts that have sessions in this project, and stop")
ap.add_argument("--json", action="store_true", help="machine-readable output")
ap.add_argument("--transcript", action="store_true",
                help="with --session/--self: also print the transcript path")
a = ap.parse_args()

# A manager session is one whose title STARTS with مدیر / manager (the convention is
# "مدیر — <app> / فاز <N>"), or mentions "مدیر پیاده" / impl-manager anywhere.
# The negative lookahead keeps feature sessions like "مدیریت دسترسی کاربران" out.
MANAGER_RE = re.compile(r"^\s*(مدیر(?![\u0600-\u06FF])|manager\b)|مدیر\s*پیاده|impl-manager", re.I)

PROJECTS = os.path.join(HOME, ".claude", "projects")
if a.projects:
    projdirs = sorted(d for d in glob.glob(os.path.join(PROJECTS, "*")) if os.path.isdir(d))
    if not projdirs:
        sys.exit(f"no session history at all (looked in {PROJECTS})")
else:
    proj = os.path.join(PROJECTS, os.path.abspath(a.project).replace("/", "-"))
    if not os.path.isdir(proj):
        sys.exit(f"no session history for {a.project}\n  (looked in {proj})")
    projdirs = [proj]

# Operator labels: map a Claude account uuid to the person driving it, so a report
# reads "کارشناس" instead of "@c8f3". One JSON object, {"<uuid-or-prefix>": "name"}.
# Kept outside the repo because it names people; override the path with $ATLAS_OPERATORS.
OPERATORS = {}
try:
    with open(os.environ.get("ATLAS_OPERATORS",
                             os.path.join(HOME, ".claude", "operators.json"))) as fh:
        OPERATORS = {str(k): str(v) for k, v in json.load(fh).items()}
except Exception:
    pass
def who(owner):
    if not owner: return None
    for pre, name in OPERATORS.items():
        if owner.startswith(pre): return name
    return None

want = None
if a.self:
    want = os.environ.get("CLAUDE_CODE_SESSION_ID")
    if not want:
        sys.exit("--self needs $CLAUDE_CODE_SESSION_ID; run this from inside a Claude Code session")
elif a.session:
    want = a.session

def scan(path):
    sid = os.path.basename(path)[:-6]
    r = dict(session=sid, path=path, title=None, custom=None, ai=None, first=None,
             user=0, asst=0, models=[], effort=None, ctx=0, cost=None,
             branch=None, entry=None, last=0.0, compacts=0, errors=0, owner=None,
             project=None)
    models, last_asst = [], None
    with open(path, errors="ignore") as fh:
        for line in fh:
            try:
                o = json.loads(line)
            except Exception:
                continue
            t = o.get("type")
            ts = o.get("timestamp")
            if ts:
                try:
                    r["last"] = max(r["last"], datetime.datetime.fromisoformat(
                        ts.replace("Z", "+00:00")).timestamp())
                except Exception:
                    pass
            if t == "custom-title":
                r["custom"] = o.get("customTitle")
            elif t == "ai-title":
                r["ai"] = o.get("aiTitle")
            elif t == "user":
                m = o.get("message") or {}
                c = m.get("content")
                text = None
                if isinstance(c, str):
                    text = c
                elif isinstance(c, list) and c and isinstance(c[0], dict) and c[0].get("type") == "text":
                    text = c[0].get("text")
                human = (o.get("origin") or {}).get("kind") == "human" or text is not None
                if human:
                    r["user"] += 1              # tool_result records are type "user" too — excluded
                    if r["first"] is None and text:
                        r["first"] = text
                r["branch"] = o.get("gitBranch") or r["branch"]
                r["entry"] = o.get("entrypoint") or r["entry"]
            elif t == "assistant":
                if o.get("isSidechain"):
                    continue          # subagent turns, not this session's context
                r["asst"] += 1
                mm = (o.get("message") or {}).get("model")
                if mm and not mm.startswith("<"):
                    last_asst = o   # skip <synthetic> turns: they carry an all-zero usage
                if mm and mm not in models and not mm.startswith("<"):
                    models.append(mm)
                if o.get("effort"):
                    r["effort"] = o["effort"]
            elif t == "cost-state":
                r["cost"] = o.get("totalCostUSD")
            elif t == "bridge-session":
                # Sessions from a DIFFERENT Claude account on this machine land in the
                # same project directory. That is how a second person's work is visible
                # here even though list_sessions only ever shows the logged-in account.
                r["owner"] = o.get("ownerAccountUuid")
            elif t == "system":
                if o.get("subtype") == "compact_boundary":
                    r["compacts"] += 1
                elif o.get("level") == "error":
                    r["errors"] += 1
    r["models"] = models
    if last_asst:
        u = (last_asst.get("message") or {}).get("usage") or {}
        r["ctx"] = (u.get("input_tokens") or 0) + (u.get("cache_read_input_tokens") or 0) \
                   + (u.get("cache_creation_input_tokens") or 0)
    r["project"] = os.path.basename(os.path.dirname(path)).replace("-", "/", 1).replace("-", "/")
    r["title"] = r["custom"] or r["ai"] or (r["first"] or "").strip().replace("\n", " ")[:70] or "(untitled)"
    return r

rows = []
cutoff = 0 if a.all else time.time() - a.since * 86400
for p in [f for d in projdirs for f in glob.glob(os.path.join(d, "*.jsonl"))]:
    sid = os.path.basename(p)[:-6]
    if want and not sid.startswith(want):
        continue
    # mtime is only a cheap pre-filter: the app rewrites a transcript (titles, bridge
    # records) long after the last message, so mtime >= last activity but is not it.
    if not want and os.path.getmtime(p) < cutoff:
        continue
    try:
        r = scan(p)
    except Exception:
        continue
    if not want and r["last"] and r["last"] < cutoff:
        continue
    if r["asst"] == 0 and r["user"] == 0:
        continue
    if a.manager and not MANAGER_RE.search(r["title"] or ""):
        continue
    if a.account and not (r["owner"] or "").startswith(a.account):
        continue
    rows.append(r)

if a.accounts:
    import collections
    by = collections.Counter(r["owner"] or "(unknown)" for r in rows)
    print("accounts with sessions in " + ("all projects" if a.projects else a.project) + ":")
    for acct, n in by.most_common():
        newest = max((r["last"] for r in rows if (r["owner"] or "(unknown)") == acct), default=0)
        when = datetime.datetime.fromtimestamp(newest).strftime("%Y-%m-%d %H:%M") if newest else "?"
        label = who(acct if acct != "(unknown)" else None)
        print(f"  {acct}  {n:4d} session(s)  newest {when}"
              + (f"   → {label}" if label else ""))
    print("\n  filter to one with:  --account <uuid-prefix>")
    if not OPERATORS:
        print("  name them: put {\"<uuid-prefix>\": \"<person>\"} in ~/.claude/operators.json")
    sys.exit(0)

if not rows:
    print("no matching sessions" + ("" if a.all else f" active in the last {a.since:g} days"))
    sys.exit(0)

rows.sort(key=lambda r: r["last"], reverse=True)
for r in rows:
    r["pct"] = round(100.0 * r["ctx"] / a.window, 1) if a.window else 0.0

if a.json:
    print(json.dumps([{k: v for k, v in r.items() if k != "first"} for r in rows],
                     ensure_ascii=False, indent=2))
    sys.exit(0)

SHORT = {"claude-opus-5": "opus5", "claude-opus-4-8": "opus4.8", "claude-opus-4-6": "opus4.6",
         "claude-sonnet-5": "son5", "claude-sonnet-4-6": "son4.6", "claude-sonnet-4-5": "son4.5",
         "claude-fable-5-1": "fable5.1"}
def shortmodel(m):
    if m.startswith("claude-haiku-4-5"): return "haiku4.5"
    return SHORT.get(m, m.replace("claude-", ""))

def ago(ts):
    if not ts: return "?"
    d = time.time() - ts
    for n, s in ((86400, "d"), (3600, "h"), (60, "m")):
        if d >= n: return f"{int(d//n)}{s}"
    return "now"

owners = sorted({r["owner"] for r in rows if r["owner"]})
tag = {o: (who(o) or f"@{o[:4]}") for o in owners} if len(owners) > 1 else {}
w = max([len(v) for v in tag.values()] + [4]) + 1 if tag else 0
oh = f"{'WHO':{w}}" if tag else ""
print(f"{'SESSION':10} {oh}{'PROJ':14}" if a.projects else f"{'SESSION':10} {oh}", end="")
print(f"{'MODEL':22} {'EFF':6} {'MSG':>5} {'CTX':>10} {'%':>6} {'COST':>8} {'AGO':>5}  TITLE")
for r in rows:
    models = ",".join(shortmodel(m) for m in r["models"]) or "-"
    ctx = f"{r['ctx']:,}" if r["ctx"] else "-"
    pct = f"{r['pct']:.0f}%" if r["ctx"] else "-"
    cost = f"${r['cost']:.2f}" if r["cost"] else "-"
    flag = ""
    if r["pct"] >= 50: flag += " ⚠HANDOFF"
    if r["compacts"]:  flag += f" ⚠compacted×{r['compacts']}"
    ov = f"{tag.get(r['owner'], '@????'):{w}}" if tag else ""
    pv = f"{(r['project'] or '?').split('/')[-1][:13]:14}" if a.projects else ""
    print(f"{r['session'][:8]:10} {ov}{pv}{models[:22]:22} {(r['effort'] or '-'):6} "
          f"{r['user']}/{r['asst']:<3} {ctx:>10} {pct:>6} {cost:>8} {ago(r['last']):>5}  "
          f"{(r['title'] or '')[:60]}{flag}")

print()
print(f"  MSG = human/assistant turns · CTX = prompt size of the last request "
      f"(≈ context in use) · % of {a.window:,}")
if any(r["pct"] >= 50 for r in rows):
    print("  ⚠  a manager session at ≥50% should hand off: /impl-handoff")
if (a.self or a.session) and a.transcript:
    for r in rows:
        print(f"  transcript: {r['path']}")
PY
