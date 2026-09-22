#!/usr/bin/env bash
# token-report.sh — where the tokens actually went, measured from the transcripts
# on disk rather than estimated.
#
#   ./scripts/ops/token-report.sh                     # aggregate over recent sessions
#   ./scripts/ops/token-report.sh --self              # this session, deep breakdown
#   ./scripts/ops/token-report.sh --session 3bc0291f  # one session, deep breakdown
#   ./scripts/ops/token-report.sh --tools --all       # which tools cost the most, repo-wide
#
# The headline number is CARRIED tokens. A tool result is not paid for once: it sits
# in the prompt and is re-sent (as a cache read) on every later request in the
# session. Carried = est. tokens of the result × requests that followed it. That is
# what a 2000-line `cat` actually costs, and it is why the same output early in a
# session costs far more than late.
set -euo pipefail
exec python3 - "$@" <<'PY'
import json, os, sys, glob, time, argparse, collections

HOME = os.path.expanduser("~")
ap = argparse.ArgumentParser(prog="token-report.sh")
ap.add_argument("--project", default=os.environ.get("ATLAS_PROJECT_DIR", os.getcwd()))
ap.add_argument("--projects", action="store_true",
                help="every project with session history, not just this one")
ap.add_argument("--self", action="store_true", help="this session (via $CLAUDE_CODE_SESSION_ID)")
ap.add_argument("--session", help="one session id (prefix is enough)")
ap.add_argument("--account", help="only sessions owned by this account uuid (prefix)")
ap.add_argument("--since", type=float, default=14.0, help="days back (default 14)")
ap.add_argument("--all", action="store_true", help="no time limit")
ap.add_argument("--tools", action="store_true", help="tool-consumption ranking only")
ap.add_argument("--top", type=int, default=12, help="rows in ranked tables (default 12)")
ap.add_argument("--json", action="store_true")
a = ap.parse_args()

# Anthropic cache pricing multipliers, relative to the base input-token price.
# Used only to attribute cost between fresh input, cache writes and cache reads;
# absolute dollars come from the transcript's own recorded costUSD.
W_FRESH, W_WRITE, W_READ = 1.0, 1.25, 0.10
CHARS_PER_TOKEN = 4          # rough, and stated as such wherever it is used

PROJECTS = os.path.join(HOME, ".claude", "projects")
if a.projects:
    projdirs = sorted(d for d in glob.glob(os.path.join(PROJECTS, "*")) if os.path.isdir(d))
    if not projdirs: sys.exit(f"no session history at all (looked in {PROJECTS})")
else:
    proj = os.path.join(PROJECTS, os.path.abspath(a.project).replace("/", "-"))
    if not os.path.isdir(proj): sys.exit(f"no session history for {a.project}")
    projdirs = [proj]

want = os.environ.get("CLAUDE_CODE_SESSION_ID") if a.self else a.session
if a.self and not want:
    sys.exit("--self needs $CLAUDE_CODE_SESSION_ID")

def scan(path):
    s = dict(session=os.path.basename(path)[:-6], title=None, owner=None,
             requests=0, human=0, sidechain_out=0, cost=None, cost_known=False,
             per_model=collections.defaultdict(lambda: collections.Counter()),
             tool_chars=collections.Counter(), tool_calls=collections.Counter(),
             sent_chars=collections.Counter(), last_ts=0.0,
             tool_carried=collections.Counter(), first_ctx=None, last_ctx=0,
             last=os.path.getmtime(path), thinking=0,
             project=os.path.basename(os.path.dirname(path)).strip("-").split("-")[-1])
    names = {}                      # tool_use id -> tool name
    pending = []                    # (name, chars) awaiting the requests that follow
    with open(path, errors="ignore") as fh:
        for line in fh:
            try: o = json.loads(line)
            except Exception: continue
            t = o.get("type")
            if t == "custom-title":  s["title"] = o.get("customTitle")
            elif t == "ai-title" and not s["title"]: s["title"] = o.get("aiTitle")
            elif t == "bridge-session": s["owner"] = o.get("ownerAccountUuid")
            elif t == "cost-state":
                s["cost"] = o.get("totalCostUSD"); s["cost_known"] = True
                for m, u in (o.get("modelUsage") or {}).items():
                    s["per_model"][m]["costUSD"] += u.get("costUSD") or 0
            elif t == "assistant":
                m = o.get("message") or {}
                model = m.get("model") or "?"
                if model.startswith("<"):        # synthetic turn, no API call
                    continue
                u = m.get("usage") or {}
                fresh = u.get("input_tokens") or 0
                read  = u.get("cache_read_input_tokens") or 0
                write = u.get("cache_creation_input_tokens") or 0
                out   = u.get("output_tokens") or 0
                think = ((u.get("output_tokens_details") or {}).get("thinking_tokens")) or 0
                try:
                    if o.get("timestamp"):
                        s["last_ts"] = max(s["last_ts"], __import__("datetime").datetime.fromisoformat(
                            o["timestamp"].replace("Z", "+00:00")).timestamp())
                except Exception: pass
                if o.get("isSidechain"):
                    s["sidechain_out"] += out
                else:
                    s["requests"] += 1
                    ctx = fresh + read + write
                    if s["first_ctx"] is None and ctx: s["first_ctx"] = ctx
                    s["last_ctx"] = max(s["last_ctx"], ctx)
                    # every pending tool result is carried by this request
                    for nm, ch in pending:
                        s["tool_carried"][nm] += ch // CHARS_PER_TOKEN
                c = s["per_model"][model]
                c["fresh"] += fresh; c["read"] += read; c["write"] += write
                c["out"] += out; c["requests"] += 1
                s["thinking"] += think
                for b in (m.get("content") or []):
                    if isinstance(b, dict) and b.get("type") == "tool_use":
                        nm = b.get("name") or "?"
                        names[b.get("id")] = nm
                        # what the model SENT to the tool (a heredoc writing a file, a
                        # long patch) is carried in the prompt exactly like the result
                        n = len(json.dumps(b.get("input") or {}, ensure_ascii=False))
                        s["sent_chars"][nm] += n
                        if not o.get("isSidechain"):
                            pending.append((nm, n))
            elif t == "user":
                m = o.get("message") or {}
                c = m.get("content")
                if isinstance(c, str) or (isinstance(c, list) and c and isinstance(c[0], dict)
                                          and c[0].get("type") == "text"):
                    if not o.get("isSidechain"): s["human"] += 1
                if isinstance(c, list):
                    for b in c:
                        if not isinstance(b, dict) or b.get("type") != "tool_result":
                            continue
                        nm = names.get(b.get("tool_use_id"), "?")
                        body = b.get("content")
                        if isinstance(body, str): n = len(body)
                        elif isinstance(body, list):
                            n = sum(len(x.get("text", "")) if isinstance(x, dict) else len(str(x))
                                    for x in body)
                        else: n = len(str(body or ""))
                        s["tool_chars"][nm] += n
                        s["tool_calls"][nm] += 1
                        if not o.get("isSidechain"):
                            pending.append((nm, n))
    if s["last_ts"]: s["last"] = s["last_ts"]
    return s

cutoff = 0 if a.all else time.time() - a.since * 86400
rows = []
for p in [f for d in projdirs for f in glob.glob(os.path.join(d, "*.jsonl"))]:
    sid = os.path.basename(p)[:-6]
    if want and not sid.startswith(want): continue
    if not want and os.path.getmtime(p) < cutoff: continue
    try: r = scan(p)
    except Exception: continue
    if r["requests"] == 0: continue
    if not want and r["last"] and r["last"] < cutoff: continue
    if a.account and not (r["owner"] or "").startswith(a.account): continue
    rows.append(r)
if not rows: sys.exit("no matching sessions")
rows.sort(key=lambda r: r["last"], reverse=True)

def eff(c):   # effective input-token equivalents, at cache pricing
    return c["fresh"] * W_FRESH + c["write"] * W_WRITE + c["read"] * W_READ
def k(n):
    for lim, suf in ((1e9, "B"), (1e6, "M"), (1e3, "k")):
        if abs(n) >= lim: return f"{n/lim:.1f}{suf}"
    return f"{n:.0f}"

if a.json:
    print(json.dumps([{**{x: y for x, y in r.items() if not isinstance(y, (collections.Counter, collections.defaultdict))},
                       "per_model": {m: dict(c) for m, c in r["per_model"].items()},
                       "tool_chars": dict(r["tool_chars"]),
                       "sent_chars": dict(r["sent_chars"]),
                       "tool_carried": dict(r["tool_carried"]),
                       "tool_calls": dict(r["tool_calls"])} for r in rows],
                     ensure_ascii=False, indent=2, default=str))
    sys.exit(0)

def tool_table(agg_chars, agg_carried, agg_calls, total_carried, agg_sent, indent="  "):
    print(f"{indent}{'TOOL':24} {'CALLS':>7} {'SENT':>8} {'RETURNED':>9} {'CARRIED':>9} "
          f"{'SHARE':>7} {'per call':>9}")
    for nm, carried in agg_carried.most_common(a.top):
        calls = agg_calls[nm] or 1
        share = 100.0 * carried / total_carried if total_carried else 0
        both = (agg_chars[nm] + agg_sent[nm]) / CHARS_PER_TOKEN
        print(f"{indent}{nm[:24]:24} {agg_calls[nm]:>7} "
              f"{k(agg_sent[nm]/CHARS_PER_TOKEN):>8} {k(agg_chars[nm]/CHARS_PER_TOKEN):>9} "
              f"{k(carried):>9} {share:>6.1f}% {k(both/calls):>9}")

if want or len(rows) == 1:
    r = rows[0]
    print(f"session  {r['session'][:8]}   {r['title'] or '(untitled)'}")
    print(f"account  {r['owner'] or '?'}")
    print(f"turns    {r['human']} human / {r['requests']} API requests"
          f"   context grew {k(r['first_ctx'] or 0)} → {k(r['last_ctx'])}")
    if r["requests"]:
        print(f"         average context per request: "
              f"{k(((r['first_ctx'] or 0) + r['last_ctx']) / 2)} (linear approximation)")
    print()
    print("per model:")
    print(f"  {'MODEL':26} {'REQ':>5} {'FRESH IN':>9} {'CACHE WR':>9} {'CACHE RD':>9} "
          f"{'OUT':>8} {'CACHE HIT':>10} {'COST':>9}")
    tot = collections.Counter()
    for m, c in sorted(r["per_model"].items(), key=lambda x: -eff(x[1])):
        if not c["requests"]: continue
        inp = c["fresh"] + c["write"] + c["read"]
        hit = 100.0 * c["read"] / inp if inp else 0
        cost = f"${c['costUSD']:.2f}" if c.get("costUSD") else "-"
        print(f"  {m[:26]:26} {c['requests']:>5} {k(c['fresh']):>9} {k(c['write']):>9} "
              f"{k(c['read']):>9} {k(c['out']):>8} {hit:>9.1f}% {cost:>9}")
        for key in ("fresh", "write", "read", "out"): tot[key] += c[key]
    inp = tot["fresh"] + tot["write"] + tot["read"]
    print(f"  {'TOTAL':26} {r['requests']:>5} {k(tot['fresh']):>9} {k(tot['write']):>9} "
          f"{k(tot['read']):>9} {k(tot['out']):>8} "
          f"{100.0*tot['read']/inp if inp else 0:>9.1f}% "
          f"{('$%.2f' % r['cost']) if r['cost'] else '(in progress)':>9}")
    e = eff(tot)
    if e:
        print(f"\n  where the input cost went (at cache pricing "
              f"{W_FRESH}/{W_WRITE}/{W_READ} for fresh/write/read):")
        print(f"    fresh input   {100*tot['fresh']*W_FRESH/e:5.1f}%")
        print(f"    cache writes  {100*tot['write']*W_WRITE/e:5.1f}%")
        print(f"    cache reads   {100*tot['read']*W_READ/e:5.1f}%   "
              f"← the tax on everything already in the prompt")
    if r["thinking"]:
        print(f"\n  thinking tokens: {k(r['thinking'])} "
              f"({100.0*r['thinking']/tot['out'] if tot['out'] else 0:.0f}% of output)")
    if r["sidechain_out"]:
        print(f"  subagent output: {k(r['sidechain_out'])} tokens "
              f"({100.0*r['sidechain_out']/(tot['out']+r['sidechain_out']):.0f}% of all output) "
              f"— this did NOT enter this session's context")
    print()
    total_carried = sum(r["tool_carried"].values())
    print(f"tool traffic carried in the prompt (est. tokens; total {k(total_carried)} "
          f"token·requests):")
    tool_table(r["tool_chars"], r["tool_carried"], r["tool_calls"], total_carried,
               r["sent_chars"])
    sys.exit(0)

# aggregate
agg_chars, agg_carried, agg_calls = collections.Counter(), collections.Counter(), collections.Counter()
agg_sent = collections.Counter()
per_model = collections.defaultdict(collections.Counter)
known_cost, known_n = 0.0, 0
for r in rows:
    agg_chars.update(r["tool_chars"]); agg_carried.update(r["tool_carried"])
    agg_calls.update(r["tool_calls"]); agg_sent.update(r["sent_chars"])
    for m, c in r["per_model"].items():
        for key, v in c.items(): per_model[m][key] += v
    if r["cost"]: known_cost += r["cost"]; known_n += 1

print(f"{len(rows)} session(s)" + ("" if a.all else f" active in the last {a.since:g} days")
      + f" in {a.project}")
if known_n:
    print(f"recorded cost: ${known_cost:.2f} across {known_n} session(s) that wrote a cost "
          f"record  (avg ${known_cost/known_n:.2f}/session)")
print()
if not a.tools:
    print(f"{'MODEL':26} {'REQ':>6} {'FRESH IN':>9} {'CACHE WR':>9} {'CACHE RD':>9} "
          f"{'OUT':>8} {'CACHE HIT':>10} {'COST':>9} {'EFF SHARE':>10}")
    total_eff = sum(eff(c) for c in per_model.values()) or 1
    for m, c in sorted(per_model.items(), key=lambda x: -eff(x[1])):
        inp = c["fresh"] + c["write"] + c["read"]
        cost = f"${c['costUSD']:.2f}" if c.get("costUSD") else "-"
        print(f"{m[:26]:26} {c['requests']:>6} {k(c['fresh']):>9} {k(c['write']):>9} "
              f"{k(c['read']):>9} {k(c['out']):>8} "
              f"{100.0*c['read']/inp if inp else 0:>9.1f}% {cost:>9} "
              f"{100*eff(c)/total_eff:>9.1f}%")
    print("\n  EFF SHARE = share of all input-token cost, weighting cache reads at "
          f"{W_READ}× and writes at {W_WRITE}×")
    print()
    print(f"{'SESSION':10} {'REQ':>5} {'CTX END':>9} {'CARRIED':>9} {'COST':>9}  TITLE")
    for r in sorted(rows, key=lambda r: -sum(r["tool_carried"].values()))[:a.top]:
        print(f"{r['session'][:8]:10} {r['requests']:>5} {k(r['last_ctx']):>9} "
              f"{k(sum(r['tool_carried'].values())):>9} "
              f"{('$%.2f' % r['cost']) if r['cost'] else '-':>9}  {(r['title'] or '')[:46]}")
    print("\n  sorted by CARRIED — tool output re-sent on every later request. The worst")
    print("  sessions are where the biggest savings are.")
    print()
total_carried = sum(agg_carried.values())
print(f"tool traffic carried in the prompt, all {len(rows)} session(s) "
      f"(total {k(total_carried)} token·requests):")
tool_table(agg_chars, agg_carried, agg_calls, total_carried, agg_sent, indent="")
print()
print("  SENT     = est. tokens the model sent INTO the tool (a heredoc, a patch)")
print("  RETURNED = est. tokens the tool returned, summed")
print("  CARRIED  = those tokens × the number of later requests that re-sent them")
print("  per call = average output size per call — the number a tighter command shrinks")
PY
