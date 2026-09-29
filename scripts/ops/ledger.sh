#!/usr/bin/env bash
# ledger.sh — the maturity ledger: which (app, module) is at which layer, and
# whether it has moved to packages/core/ yet.
#
# The question this replaces is "which app has the best version of this module to
# copy from?" — today that is guesswork and memory, and playbook/PROMPTS.md §5 calls
# picking the wrong reference app the single most expensive mistake a card can make.
# This script turns that question from a guess into a query: `ledger.sh best <module>`.
#
# Schema, the append-only rule and why it exists: docs/core/ops/ledger/README.md
# (short version: several managers run in parallel; a markdown table would mean two
# of them overwrite each other's edits — see MATURITY_LEDGER.md §6).
#
# ATLAS_LEDGER_DIR overrides the ledger directory (default: docs/core/ops/ledger),
# same pattern as session-report.sh's ATLAS_PROJECT_DIR/ATLAS_OPERATORS/ATLAS_CTX_WINDOW.
# Point it at a scratch copy (with taxonomy.txt and apps.tsv already in it) to test
# add/best/show/etc without touching the live ledger. Never `git checkout`, truncate
# or rm a file under docs/core/ops/ledger/ — other sessions have uncommitted rows in
# it at almost any hour and reverting the file destroys work that is not yours and
# cannot be recovered (README.md, "تست بدون آسیب به دفتر").
#
#   ./scripts/ops/ledger.sh add --app etebar --module kyc-identity --layer L3 \
#       --core local --why 'four phases shipped and reviewed' --evidence commit:847163f6
#   ./scripts/ops/ledger.sh best kyc-identity
#   ./scripts/ops/ledger.sh render --app etebar
#
# All seven subcommands: add, add-session, show, best, core-candidates, render,
# next-code. Every read subcommand (show/best/core-candidates/render/next-code)
# takes --json for machine consumption; run any subcommand with -h for its flags.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
exec python3 - "$@" <<'PY'
import argparse, datetime, json, os, re, subprocess, sys

ROOT = os.getcwd()  # cd'd to repo toplevel by the bash wrapper above
_LEDGER_DIR_OVERRIDE = os.environ.get("ATLAS_LEDGER_DIR")
LEDGER_DIR = _LEDGER_DIR_OVERRIDE or os.path.join(ROOT, "docs", "core", "ops", "ledger")
MODULES_PATH = os.path.join(LEDGER_DIR, "modules.jsonl")
SESSIONS_PATH = os.path.join(LEDGER_DIR, "sessions.jsonl")
TAXONOMY_PATH = os.path.join(LEDGER_DIR, "taxonomy.txt")
APPS_PATH = os.path.join(LEDGER_DIR, "apps.tsv")

LAYERS = ["L0", "L1", "L2", "L3", "L4", "L5"]
LAYER_RANK = {l: i for i, l in enumerate(LAYERS)}
CORE_STATES = ("local", "candidate", "in-core")


def die(msg, code=1):
    print(f"ledger.sh: {msg}", file=sys.stderr)
    sys.exit(code)


# Card 9: a test pointed at ATLAS_LEDGER_DIR must run against a real ledger copy,
# not silently create a blank one that would make every guard in this script (which
# --app/--module values are even valid) pass vacuously and look like a clean test.
if _LEDGER_DIR_OVERRIDE:
    _missing = [name for name, path in
                (("taxonomy.txt", TAXONOMY_PATH), ("apps.tsv", APPS_PATH))
                if not os.path.isfile(path)]
    if _missing:
        die(f"ATLAS_LEDGER_DIR={_LEDGER_DIR_OVERRIDE} is missing "
            f"{', '.join(_missing)} — refusing to run against a blank ledger; copy "
            f"the real files into it first (see docs/core/ops/ledger/README.md)")


def load_apps():
    """slug -> CODE, from apps.tsv. Missing file is a setup error, not a data error."""
    if not os.path.isfile(APPS_PATH):
        die(f"{APPS_PATH} is missing — cannot validate --app")
    apps = {}
    with open(APPS_PATH, encoding="utf-8") as fh:
        for i, line in enumerate(fh, 1):
            line = line.rstrip("\n")
            if not line or line.startswith("#"):
                continue
            parts = line.split("\t")
            if len(parts) < 2:
                print(f"ledger.sh: warning: skipping malformed line {i} in apps.tsv", file=sys.stderr)
                continue
            apps[parts[0]] = parts[1]
    return apps


def load_taxonomy():
    if not os.path.isfile(TAXONOMY_PATH):
        die(f"{TAXONOMY_PATH} is missing — cannot validate --module")
    mods = []
    with open(TAXONOMY_PATH, encoding="utf-8") as fh:
        for line in fh:
            line = line.rstrip("\n")
            if not line or line.startswith("#"):
                continue
            mods.append(line)
    return mods


def append_module_to_taxonomy(module):
    mods = load_taxonomy()
    if module in mods:
        return
    mods.append(module)
    mods.sort()
    with open(TAXONOMY_PATH, "w", encoding="utf-8") as fh:
        fh.write("# واژگان کنترل‌شدهٔ اسم ماژول — یک slug در هر خط، مرتب الفبایی.\n")
        fh.write("# بدون این فایل «best <module>» کار نمی‌کند: اگر یک اپ بنویسد users و دیگری\n")
        fh.write("# user-management، کوئری هیچ‌وقت آن دو را کنار هم نمی‌بیند. اسم‌ها اینجا مرجع‌اند.\n")
        fh.write("# افزودن با: ledger.sh add --new-module (مرتب نگه‌داشته می‌شود).\n")
        for m in mods:
            fh.write(m + "\n")


def read_jsonl(path):
    """Yield (line_no, obj) for every well-formed line. Rule 12: a broken line must
    not break the whole script — skip it and warn on stderr, keep going."""
    if not os.path.isfile(path):
        return
    with open(path, encoding="utf-8") as fh:
        for i, line in enumerate(fh, 1):
            line = line.rstrip("\n")
            if not line:
                continue
            try:
                yield i, json.loads(line)
            except json.JSONDecodeError as e:
                print(f"ledger.sh: warning: skipping malformed line {i} in "
                      f"{os.path.relpath(path, ROOT)}: {e}", file=sys.stderr)


def latest_module_rows():
    """(app, module) -> (order, obj) using the LAST line for each pair — modules.jsonl
    is append-only, so the last occurrence is the current status (§card 1-پ)."""
    latest = {}
    for order, obj in read_jsonl(MODULES_PATH):
        key = (obj.get("app"), obj.get("module"))
        if None in key:
            continue
        latest[key] = (order, obj)
    return latest


def age_days(date_str):
    try:
        d = datetime.date.fromisoformat(date_str)
    except Exception:
        return None
    return (datetime.date.today() - d).days


# ---------------------------------------------------------------- add --------

def validate_evidence(evidence):
    """Cards 6+8: --evidence must resolve, not just be non-empty. A value may carry
    several tokens — commit:<sha>[,commit:<sha>...], optionally mixed with doc:/test:
    tokens — but the string is split ONLY where a comma is immediately followed by a
    known prefix (commit:/doc:/test:). Splitting on every comma would break a test:
    value, which is a shell command and may legitimately contain one of its own
    (e.g. `test:vitest run a,b`). Every token must carry its own prefix — a bare
    continuation like 'commit:a,b' is not a second commit, it is one malformed token,
    and is rejected. Each token is then validated independently with the rules card 6
    established: commit: sha resolves via `git cat-file -e`; doc: path must exist
    relative to repo root; test: is not statically verifiable and is accepted as-is;
    anything without a recognised prefix is rejected. Errors always name the specific
    token that failed, never the whole evidence string."""
    tokens = re.split(r",(?=(?:commit|doc|test):)", evidence)
    for token in tokens:
        if not token:
            die(f"--evidence: بخش خالی در '{evidence}'")
        elif token.startswith("commit:"):
            sha = token[len("commit:"):].strip()
            if not sha:
                die(f"--evidence: 'commit:' با sha خالی — token: '{token}'")
            if "," in sha:
                die(f"--evidence: 'commit:a,b' یک sha دوم نیست، یک token خراب است — "
                    f"هر بخش باید پیشوند خودش را داشته باشد — token: '{token}'")
            try:
                subprocess.run(["git", "cat-file", "-e", sha], cwd=ROOT,
                                capture_output=True, check=True)
            except subprocess.CalledProcessError:
                die(f"--evidence: commit '{sha}' در مخزن پیدا نشد (git cat-file -e شکست خورد) — token: '{token}'")
        elif token.startswith("doc:"):
            path = token[len("doc:"):].strip()
            if not path or not os.path.isfile(os.path.join(ROOT, path)):
                die(f"--evidence: مسیر '{path}' وجود ندارد — token: '{token}'")
        elif token.startswith("test:"):
            pass  # not statically verifiable — accepted as-is (card 6)
        else:
            die(f"--evidence: هر بخش باید با commit: یا doc: یا test: شروع شود، نه "
                f"'{token}' (در '{evidence}')")


def cmd_add(a):
    if not a.app:
        die("--app لازم است")
    if not a.module:
        die("--module لازم است")
    apps = load_apps()
    if a.app not in apps:
        die(f"--app '{a.app}' در apps.tsv نیست")
    if a.layer not in LAYER_RANK:
        die(f"--layer باید یکی از {', '.join(LAYERS)} باشد، نه '{a.layer}'")
    if a.core not in CORE_STATES:
        die(f"--core باید یکی از {', '.join(CORE_STATES)} باشد، نه '{a.core}'")
    if not a.why or not a.why.strip():
        die("--why لازم است (یک جمله)")
    if not a.evidence or not a.evidence.strip():
        die("--evidence لازم است — ثبت بی‌شاهد از خانهٔ خالی بدتر است "
            "(commit:<sha> | test:<cmd> | doc:<path>)")
    validate_evidence(a.evidence)

    mods = load_taxonomy()
    if a.module not in mods:
        if not a.new_module:
            die(f"--module '{a.module}' در taxonomy.txt نیست — برای افزودنش "
                f"--new-module بده (و اول بگرد هم‌معنایش آنجا نباشد)")
        append_module_to_taxonomy(a.module)

    date = a.date or datetime.date.today().isoformat()
    try:
        datetime.date.fromisoformat(date)
    except ValueError:
        die(f"--date باید YYYY-MM-DD باشد، نه '{date}'")

    row = {
        "date": date,
        "app": a.app,
        "module": a.module,
        "layer": a.layer,
        "core": a.core,
        "why": a.why,
        "evidence": a.evidence,
        "session": a.session or "-",
    }
    with open(MODULES_PATH, "a", encoding="utf-8") as fh:
        fh.write(json.dumps(row, ensure_ascii=False) + "\n")
    print(f"added: {a.app}/{a.module} -> {a.layer} ({a.core})")


# ------------------------------------------------------------ add-session ----

def cmd_add_session(a):
    apps = load_apps()
    if a.app not in apps:
        die(f"--app '{a.app}' در apps.tsv نیست")
    prefix = apps[a.app]
    if not a.code.startswith(prefix + "-M"):
        die(f"--code '{a.code}' با پیشوند اپ '{prefix}-M...' جور نیست (apps.tsv)")

    date = a.date or datetime.date.today().isoformat()
    try:
        datetime.date.fromisoformat(date)
    except ValueError:
        die(f"--date باید YYYY-MM-DD باشد، نه '{date}'")

    row = {"date": date, "code": a.code, "app": a.app, "title": a.title}
    if a.cards:
        row["cards"] = a.cards
    if a.commits:
        row["commits"] = [c.strip() for c in a.commits.split(",") if c.strip()]
    if a.modules:
        row["modules"] = [m.strip() for m in a.modules.split(",") if m.strip()]
    if a.note:
        row["note"] = a.note

    # Rule 10: --session enriches model/ctx_pct/cost_usd automatically, but a
    # failure here (script missing, no match, bad JSON, ...) must never break
    # add-session itself — drop the three fields and carry on.
    if a.session:
        try:
            out = subprocess.run(
                ["./scripts/ops/session-report.sh", "--session", a.session, "--json"],
                cwd=ROOT, capture_output=True, text=True, timeout=30, check=True,
            )
            data = json.loads(out.stdout)
            if isinstance(data, list) and data:
                rec = data[0]
                models = rec.get("models") or []
                if models:
                    row["model"] = models[-1]
                if rec.get("pct") is not None:
                    row["ctx_pct"] = rec["pct"]
                if rec.get("cost") is not None:
                    row["cost_usd"] = rec["cost"]
        except Exception as e:
            print(f"ledger.sh: warning: could not enrich from session-report.sh "
                  f"({e}) — recording without model/ctx_pct/cost_usd", file=sys.stderr)

    with open(SESSIONS_PATH, "a", encoding="utf-8") as fh:
        fh.write(json.dumps(row, ensure_ascii=False) + "\n")
    print(f"added session: {a.code}")


# --------------------------------------------------------------- show --------

def cmd_show(a):
    latest = latest_module_rows()
    rows = sorted((obj for (app, _mod), (_o, obj) in latest.items() if app == a.app),
                  key=lambda o: o["module"])
    if a.json:
        print(json.dumps(rows, ensure_ascii=False, indent=2))
        return
    if not rows:
        print(f"هیچ ردیفی برای اپ '{a.app}' در دفتر نیست")
        return
    print(f"{'MODULE':24} {'LAYER':6} {'CORE':10} {'DATE':11} {'WHY':42} {'EVIDENCE'}")
    for o in rows:
        why = (o.get("why") or "")
        if len(why) > 40:
            why = why[:37] + "..."
        print(f"{o['module']:24} {o['layer']:6} {o['core']:10} {o['date']:11} "
              f"{why:42} {o['evidence']}")


# --------------------------------------------------------------- best --------

def cmd_best(a):
    latest = latest_module_rows()
    candidates = {app: obj for (app, mod), (order, obj) in latest.items() if mod == a.module}
    orders = {app: order for (app, mod), (order, obj) in latest.items() if mod == a.module}

    core_row = candidates.get("core")
    if core_row and core_row.get("core") == "in-core":
        result = {
            "answer": "in-core",
            "module": a.module,
            "layer": core_row["layer"],
            "evidence": core_row["evidence"],
            "message": f"'{a.module}' در هسته است (packages/core) — کپی نکن، مصرف کن.",
        }
        if a.json:
            print(json.dumps(result, ensure_ascii=False))
        else:
            print(result["message"])
            print(f"  layer={result['layer']} evidence={result['evidence']}")
            if core_row.get("why"):
                print(f"  why={core_row['why']}")
        sys.exit(0)

    if not candidates:
        result = {
            "answer": "unknown",
            "module": a.module,
            "message": f"دفتر برای '{a.module}' هیچ ردیفی ندارد — جواب معلوم نیست، "
                       f"خودت باید نگاه کنی. هیچ‌وقت یک اپ را حدسی پیشنهاد نده.",
        }
        if a.json:
            print(json.dumps(result, ensure_ascii=False))
        else:
            print(result["message"])
        sys.exit(0)

    # highest layer wins; tie -> newer row (by date, then by later append order)
    def sort_key(item):
        app, obj = item
        return (LAYER_RANK.get(obj["layer"], -1), obj.get("date", ""), orders[app])

    ranked = sorted(candidates.items(), key=sort_key, reverse=True)
    win_app, win_obj = ranked[0]
    also = [{"app": app, "layer": obj["layer"]} for app, obj in ranked[1:]]

    result = {
        "answer": "app",
        "module": a.module,
        "app": win_app,
        "layer": win_obj["layer"],
        "evidence": win_obj["evidence"],
        "also": also,
    }
    if a.json:
        print(json.dumps(result, ensure_ascii=False))
    else:
        print(f"{win_app} دارد '{a.module}' را در {win_obj['layer']} "
              f"(evidence: {win_obj['evidence']})")
        if win_obj.get("why"):
            print(f"  why={win_obj['why']}")
        if also:
            print("  also: " + ", ".join(f"{x['app']}={x['layer']}" for x in also))
    sys.exit(0)


# ------------------------------------------------------ core-candidates ------

def cmd_core_candidates(a):
    # Two groups, because MATURITY_LEDGER.md §2 makes `candidate` the state a module
    # is PUT IN when someone proposes moving it to core. Listing only L4/local would
    # hide every module already proposed — i.e. exactly the queue this command is for.
    #   proposed = the manager marked it `candidate` (any layer; L4 is the bar for the
    #              move, and `add` is where that judgement was made)
    #   ready    = sitting at L4 and still `local` — nobody has proposed it yet
    latest = latest_module_rows()
    proposed, ready = [], []
    for (_app, _mod), (_o, obj) in latest.items():
        if obj.get("core") == "candidate":
            proposed.append(obj)
        elif obj.get("layer") == "L4" and obj.get("core") == "local":
            ready.append(obj)
    proposed.sort(key=lambda o: (o["app"], o["module"]))
    ready.sort(key=lambda o: (o["app"], o["module"]))
    if a.json:
        print(json.dumps({"proposed": proposed, "ready": ready},
                         ensure_ascii=False, indent=2))
        return
    if not proposed and not ready:
        print("هیچ ماژولی نه پیشنهاد انتقال به هسته دارد، نه L4/local است")
        return
    def table(rows):
        print(f"  {'APP':16} {'MODULE':24} {'LAYER':6} {'DATE':11} {'EVIDENCE'}")
        for o in rows:
            print(f"  {o['app']:16} {o['module']:24} {o['layer']:6} "
                  f"{o['date']:11} {o['evidence']}")
    if proposed:
        print("پیشنهاد انتقال ثبت شده (core=candidate) — منتظر انتقال به packages/core:")
        table(proposed)
    if ready:
        if proposed:
            print()
        print("به L4 رسیده و هنوز local — کسی هنوز پیشنهادش نداده:")
        table(ready)


# ------------------------------------------------------------- render --------

def cmd_render(a):
    latest = latest_module_rows()
    rows = [obj for (app, _mod), (_o, obj) in latest.items() if not a.app or app == a.app]
    rows.sort(key=lambda o: (o["app"], o["module"]))
    if a.json:
        print(json.dumps(rows, ensure_ascii=False, indent=2))
        return
    print("| APP | MODULE | LAYER | CORE | AGE | WHY | EVIDENCE |")
    print("|---|---|---|---|---|---|---|")
    for o in rows:
        age = age_days(o.get("date", ""))
        age_s = f"{age}d" if age is not None else "?"
        why = (o.get("why") or "").replace("|", "\\|")
        print(f"| {o['app']} | {o['module']} | {o['layer']} | {o['core']} | "
              f"{age_s} | {why} | {o['evidence']} |")


# ----------------------------------------------------------- next-code -------

def cmd_next_code(a):
    apps = load_apps()
    if a.app not in apps:
        die(f"--app/آرگومان '{a.app}' در apps.tsv نیست")
    prefix = apps[a.app]
    best_n = 0
    for _order, obj in read_jsonl(SESSIONS_PATH):
        code = obj.get("code") or ""
        if not code.startswith(prefix + "-M"):
            continue
        try:
            n = int(code[len(prefix) + 2:])
        except ValueError:
            continue
        best_n = max(best_n, n)
    code = f"{prefix}-M{best_n + 1}"
    if a.json:
        print(json.dumps({"app": a.app, "next_code": code}, ensure_ascii=False))
    else:
        print(code)


# ------------------------------------------------------------------ main -----

ap = argparse.ArgumentParser(prog="ledger.sh", add_help=True,
    description="Maturity ledger — layer + core status per (app, module).")
sub = ap.add_subparsers(dest="cmd", required=True)

p = sub.add_parser("add", help="append one (app, module) status row")
# Validated by cmd_add itself (not argparse `required=True`): every failure here
# must exit 1 with a clear Persian message, not argparse's generic exit-2 usage
# dump — --evidence missing is an acceptance-tested case.
p.add_argument("--app")
p.add_argument("--module")
p.add_argument("--layer")
p.add_argument("--core")
p.add_argument("--why")
p.add_argument("--evidence")
p.add_argument("--session", default="-")
p.add_argument("--date")
p.add_argument("--new-module", action="store_true")
p.set_defaults(func=cmd_add)

p = sub.add_parser("add-session", help="append one session row")
p.add_argument("--code", required=True)
p.add_argument("--app", required=True)
p.add_argument("--title", required=True)
p.add_argument("--cards")
p.add_argument("--commits")
p.add_argument("--modules")
p.add_argument("--note")
p.add_argument("--session", help="Claude Code session id, to auto-fill model/ctx_pct/cost_usd")
p.add_argument("--date")
p.set_defaults(func=cmd_add_session)

p = sub.add_parser("show", help="current status of every module for one app")
p.add_argument("app")
p.add_argument("--json", action="store_true")
p.set_defaults(func=cmd_show)

p = sub.add_parser("best", help="which app has this module at the highest layer")
p.add_argument("module")
p.add_argument("--json", action="store_true")
p.set_defaults(func=cmd_best)

p = sub.add_parser("core-candidates", help="proposed for core, plus L4 modules still local")
p.add_argument("--json", action="store_true")
p.set_defaults(func=cmd_core_candidates)

p = sub.add_parser("render", help="markdown table of current status, to stdout")
p.add_argument("--app")
p.add_argument("--json", action="store_true")
p.set_defaults(func=cmd_render)

p = sub.add_parser("next-code", help="next free session code for an app")
p.add_argument("app")
p.add_argument("--json", action="store_true")
p.set_defaults(func=cmd_next_code)

args = ap.parse_args()
args.func(args)
PY
