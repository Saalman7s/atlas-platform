#!/usr/bin/env bash
# ledger.sh — the maturity ledger: which (app, module) is at which layer, and
# whether it has moved to packages/core/ yet. Also tracks manager sessions, so
# two managers never get handed the same session code (see card 10 below).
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
# card 10 — why `claim`/`open`/`close` exist alongside `add-session`: `add-session`
# used to be called only at the *end* of a session, so for the hours a session ran
# before that call, the ledger did not know it existed and `next-code` could hand its
# code to someone else — verified live 2026-09-29, two managers were both handed
# `CORE-M2`/`KPX-M4` the same day. `claim` is called at the *start* instead: it
# allocates and records the code in one locked step, so a second `claim` (or
# `next-code`) running seconds later sees it. `add-session` still works exactly as it
# always has for a session that never claimed — it stays the closing operation either
# way, and existing call sites do not need to change.
#
# Subcommands: add, add-session, claim, open, close, show, best,
# core-candidates, render, next-code, task-find, apps, roles. Every read subcommand
# (show/best/core-candidates/render/next-code/open/task-find) takes --json for
# machine consumption; run any subcommand with -h for its flags.
#
# Card 19 (SMO-M60) added the opt-in ledger <-> ERPNext bridge: `claim --task
# <ERP Task name>` and `add-session` post a best-effort Comment on that Task
# (never fatal — a missing ~/.config/atlas/erpnext.env or unreachable ERP only
# warns on stderr); `task-find --app <app> [--q <text>]` lists that app's open
# ERP Tasks to pick a --task value from. Details: docs/core/ops/TASK_MANAGEMENT.md §5.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
exec python3 - "$@" <<'PY'
import argparse, datetime, fcntl, json, os, re, subprocess, sys
import urllib.request, urllib.parse, urllib.error
from zoneinfo import ZoneInfo

ROOT = os.getcwd()  # cd'd to repo toplevel by the bash wrapper above
_LEDGER_DIR_OVERRIDE = os.environ.get("ATLAS_LEDGER_DIR")
LEDGER_DIR = _LEDGER_DIR_OVERRIDE or os.path.join(ROOT, "docs", "core", "ops", "ledger")
MODULES_PATH = os.path.join(LEDGER_DIR, "modules.jsonl")
SESSIONS_PATH = os.path.join(LEDGER_DIR, "sessions.jsonl")
TAXONOMY_PATH = os.path.join(LEDGER_DIR, "taxonomy.txt")
APPS_PATH = os.path.join(LEDGER_DIR, "apps.tsv")
SESSIONS_LOCK_PATH = SESSIONS_PATH + ".lock"

LAYERS = ["L0", "L1", "L2", "L3", "L4", "L5"]
LAYER_RANK = {l: i for i, l in enumerate(LAYERS)}
CORE_STATES = ("local", "candidate", "in-core")
DEFAULT_STALE_HOURS = 12.0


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


APP_KINDS = ("app", "role")


def load_app_kinds():
    """slug -> kind, from the optional 4th column of apps.tsv ('app' when absent).

    A 'role' row is an agent manager role (smart-org «نظام مدیران») rather than an
    app with docs/<app>/ — same codes, same claim/add-session, so nothing else in
    this script needs to know the difference."""
    kinds = {}
    with open(APPS_PATH, encoding="utf-8") as fh:
        for i, line in enumerate(fh, 1):
            line = line.rstrip("\n")
            if not line or line.startswith("#"):
                continue
            parts = line.split("\t")
            if len(parts) < 2:
                continue
            kind = parts[3].strip() if len(parts) > 3 and parts[3].strip() else "app"
            if kind not in APP_KINDS:
                print(f"ledger.sh: warning: unknown kind '{kind}' on line {i} of apps.tsv "
                      f"(expected {'|'.join(APP_KINDS)})", file=sys.stderr)
            kinds[parts[0]] = kind
    return kinds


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


# ------------------------------------------------------------- ERP bridge ----
# Card 19 (SMO-M60): ledger <-> ERPNext link. Opt-in — a session that never
# passes --task (claim) or never claimed with one (add-session) sees zero
# behaviour change. Every ERP call here is best-effort: a missing/incomplete
# config or an unreachable ERPNext prints a warning on stderr and the ledger
# write itself still succeeds — `claim`/`add-session` must never fail because
# ERP is down (docs/core/ops/TASK_MANAGEMENT.md §5 stage 2/3). `task-find` is
# the one exception: it has no ledger-only fallback, so a missing config there
# is a hard error via die().
#
# Config file ~/.config/atlas/erpnext.env (chmod 600, never in git — same
# shape as apps/smart-org/.env.local's ERPNEXT_* vars, but a separate file
# because this runs as whichever Linux user invokes ledger.sh, not as the
# smart-org app): ERPNEXT_BASE_URL, ERPNEXT_HOST (optional, for a dev site
# behind a shared port), ERPNEXT_TOKEN_KEY, ERPNEXT_TOKEN_SECRET, ERPNEXT_USER (optional; saves a
# get_logged_user call before each Comment).
ERP_ENV_PATH = os.path.expanduser("~/.config/atlas/erpnext.env")


def load_erp_config():
    """dict with base_url/host/key/secret, or None if the file is absent or
    missing a required var. Never raises — callers decide fatal or warn-only."""
    if not os.path.isfile(ERP_ENV_PATH):
        return None
    cfg = {}
    try:
        with open(ERP_ENV_PATH, encoding="utf-8") as fh:
            for line in fh:
                line = line.strip()
                if not line or line.startswith("#") or "=" not in line:
                    continue
                k, v = line.split("=", 1)
                v = v.strip()
                if len(v) >= 2 and v[0] == v[-1] and v[0] in ("'", '"'):
                    v = v[1:-1]
                cfg[k.strip()] = v
    except OSError as e:
        print(f"ledger.sh: warning: could not read {ERP_ENV_PATH} ({e})", file=sys.stderr)
        return None
    base_url, key, secret = (cfg.get("ERPNEXT_BASE_URL"), cfg.get("ERPNEXT_TOKEN_KEY"),
                              cfg.get("ERPNEXT_TOKEN_SECRET"))
    if not base_url or not key or not secret:
        return None
    return {"base_url": base_url.rstrip("/"), "host": cfg.get("ERPNEXT_HOST"),
            "key": key, "secret": secret, "user": cfg.get("ERPNEXT_USER")}


def erp_request(cfg, method, path, params=None, body=None, timeout=8):
    """Minimal stdlib REST call against ERPNext/Frappe — no new runtime
    dependency, same auth/Host-header pattern scripts/erpnext/provision.mjs
    uses in Node (`Authorization: token key:secret`, optional Host header for
    a dev site behind a shared port). Raises on any failure (HTTPError,
    URLError, timeout) — callers decide fatal (task-find) or warn-only
    (claim/add-session)."""
    url = cfg["base_url"] + path
    if params:
        url += "?" + urllib.parse.urlencode(params)
    headers = {"Authorization": f"token {cfg['key']}:{cfg['secret']}",
               "Accept": "application/json"}
    if cfg.get("host"):
        headers["Host"] = cfg["host"]
    data = None
    if body is not None:
        data = json.dumps(body).encode("utf-8")
        headers["Content-Type"] = "application/json"
    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return json.loads(resp.read().decode("utf-8"))


def erp_post_comment(cfg, doctype, name, content):
    # frappe.desk.form.utils.add_comment, not POST /api/resource/Comment: on prod
    # (v16) the service user atlas-manager (Projects Manager) gets 403 on the
    # Comment doctype itself; add_comment checks read access on the referenced
    # doc instead — the same path the desk UI uses (SMO-M65, 1405/08/23).
    user = cfg.get("user") or erp_request(
        cfg, "GET", "/api/method/frappe.auth.get_logged_user")["message"]
    body = {"reference_doctype": doctype, "reference_name": name, "content": content,
            "comment_email": user, "comment_by": user}
    return erp_request(cfg, "POST", "/api/method/frappe.desk.form.utils.add_comment",
                       body=body)


def erp_find_open_tasks(cfg, app_prefix, q=None):
    """Open (not Completed/Cancelled) Tasks of every Project whose atlas_app ==
    app_prefix (the SHORT CODE from apps.tsv, e.g. 'SMO' — see
    scripts/erpnext/desired.mjs's atlas_app Custom Field comment, not the
    ledger.sh --app slug). Returns a list of {name, subject, status} dicts, []
    if no Project has that atlas_app yet."""
    projects = erp_request(cfg, "GET", "/api/resource/Project", params={
        "filters": json.dumps([["atlas_app", "=", app_prefix]]),
        "fields": json.dumps(["name"]), "limit_page_length": 0,
    })
    proj_names = [p["name"] for p in projects.get("data", [])]
    if not proj_names:
        return []
    filters = [["project", "in", proj_names], ["status", "not in", ["Completed", "Cancelled"]]]
    if q:
        filters.append(["subject", "like", f"%{q}%"])
    tasks = erp_request(cfg, "GET", "/api/resource/Task", params={
        "filters": json.dumps(filters),
        "fields": json.dumps(["name", "subject", "status"]), "limit_page_length": 0,
    })
    return tasks.get("data", [])


def _erp_warn(msg):
    print(f"ledger.sh: warning: ERP — {msg}", file=sys.stderr)


# Card 21: the Activity Type to log a dev session under. scripts/erpnext/desired.mjs
# provisions ACTIVITY_TYPES = ['توسعه', 'طراحی', 'پشتیبانی', 'جلسه', 'agent'] — 'توسعه'
# ("development") is the one that fits a manager/worker session; the others are
# design/support/meeting/agent-specific and not what add-session is closing.
TIMESHEET_ACTIVITY_TYPE = "توسعه"

# Site-local timezone for Timesheet.time_logs.from_time — ERPNext/Frappe expects a
# naive "YYYY-MM-DD HH:MM:SS" string in the site's own timezone, not UTC and not with
# a tz suffix. Verified live on dev, 2026-11-13: GET /api/resource/System Settings
# reports time_zone = "Asia/Tehran" for this site, so claimed_at (stored UTC-aware in
# sessions.jsonl) must be converted to Tehran local before being sent.
SITE_TZ = ZoneInfo("Asia/Tehran")


def erp_comment_on_claim(task_name, code, title):
    """Best-effort Comment on an ERP Task when `claim --task` was given. Never
    raises — claim's own row is already written by the time this runs."""
    cfg = load_erp_config()
    if cfg is None:
        _erp_warn(f"{ERP_ENV_PATH} نیست یا کامل نیست — ردیف دفتر نوشته شد ولی روی "
                   f"Task '{task_name}' Comment نگذاشتم")
        return
    try:
        erp_post_comment(cfg, "Task", task_name, f"نوبت {code} شروع شد: {title}")
    except Exception as e:
        _erp_warn(f"نشد روی Task '{task_name}' Comment بگذارم ({e}) — ردیف دفتر درست نوشته شد")


def erp_comment_on_close(task_name, code, commits, note):
    """Best-effort closing Comment for `add-session` on a code whose `claim` row
    carried an erp_task. Always posted, independent of whether a Timesheet could
    also be created (erp_create_timesheet_on_close below, card 21) — the Comment
    is cheap and never gated on claimed_at being present, so even an unclaimed
    turn's close is visible on the Task."""
    cfg = load_erp_config()
    if cfg is None:
        _erp_warn(f"{ERP_ENV_PATH} نیست یا کامل نیست — ردیف دفتر نوشته شد ولی روی "
                   f"Task '{task_name}' Comment نگذاشتم")
        return
    parts = [f"نوبت {code} بسته شد"]
    if commits:
        parts.append("کامیت‌ها: " + ", ".join(commits))
    if note:
        parts.append("یادداشت: " + note)
    try:
        erp_post_comment(cfg, "Task", task_name, "؛ ".join(parts))
    except Exception as e:
        _erp_warn(f"نشد روی Task '{task_name}' Comment بگذارم ({e}) — ردیف دفتر درست نوشته شد")


def erp_create_timesheet_on_close(task_name, code, title, claimed_at, closed_at_dt,
                                   commits, note, cost_usd, ctx_pct, model):
    """Card 21 (§5 stage 3): `add-session` closing a code whose `claim` row carried
    BOTH erp_task and claimed_at (an unclaimed turn has no claimed_at and must not
    reach here — see the call site in cmd_add_session) creates one Timesheet row
    with task/project/from_time/hours/activity_type/description.

    Idempotent across re-runs of the same `add-session` call (and across a retried
    one): a Timesheet is treated as already done for this code if any existing
    Timesheet has a time_logs row whose task matches AND whose description starts
    with "<code>: " — checked with one GET before the POST.

    Submitted, not left draft: verified live on dev, 2026-11-13 — a Draft
    Timesheet's hours do not reach Task.actual_time or Project.actual_time (both
    stayed 0.0 with one sitting against the Task), only a submitted one does
    (both updated to the logged hours immediately on submit). Since the whole
    point of this stage is an ERP report Saeed can read (TASK_MANAGEMENT.md §3),
    a draft would silently fail that, so this submits right after creating — if
    submit itself fails, the Timesheet is left as the draft it already is and a
    warning explains why, instead of losing the record.

    Never raises — the ledger row and the closing Comment are already written by
    the time this runs; any ERP error here must not affect either."""
    cfg = load_erp_config()
    if cfg is None:
        _erp_warn(f"{ERP_ENV_PATH} نیست یا کامل نیست — Timesheet روی Task "
                   f"'{task_name}' نساختم")
        return
    claimed_dt = _parse_ts(claimed_at)
    if claimed_dt is None:
        _erp_warn(f"claimed_at '{claimed_at}' قابل parse نیست — Timesheet روی "
                   f"Task '{task_name}' نساختم")
        return
    try:
        existing = erp_request(cfg, "GET", "/api/resource/Timesheet", params={
            "filters": json.dumps([["Timesheet Detail", "task", "=", task_name],
                                    ["Timesheet Detail", "description", "like", f"{code}:%"]]),
            "fields": json.dumps(["name"]), "limit_page_length": 0,
        })
        if existing.get("data"):
            return  # already created for this code on this Task — nothing to do
        task_doc = erp_request(cfg, "GET",
                                "/api/resource/Task/" + urllib.parse.quote(task_name, safe=""))
        project = (task_doc.get("data") or {}).get("project")
        hours = round(max((closed_at_dt - claimed_dt).total_seconds() / 3600.0, 0.01), 2)
        from_time = claimed_dt.astimezone(SITE_TZ).strftime("%Y-%m-%d %H:%M:%S")
        parts = [f"{code}: {title}"]
        extra = []
        if cost_usd:
            extra.append(f"cost_usd={cost_usd}")
        if ctx_pct is not None:
            extra.append(f"ctx_pct={ctx_pct}")
        if model:
            extra.append(f"model={model}")
        if extra:
            parts.append("(" + ", ".join(extra) + ")")
        if commits:
            parts.append("کامیت‌ها: " + ", ".join(commits))
        if note:
            parts.append("یادداشت: " + note)
        log = {"task": task_name, "from_time": from_time, "hours": hours,
               "activity_type": TIMESHEET_ACTIVITY_TYPE, "description": " ".join(parts)}
        if project:
            log["project"] = project
        created = erp_request(cfg, "POST", "/api/resource/Timesheet",
                               body={"doctype": "Timesheet", "time_logs": [log]})
        ts_name = (created.get("data") or {}).get("name")
        if not ts_name:
            _erp_warn(f"Timesheet روی Task '{task_name}' ساخته شد ولی نام آن در "
                       f"پاسخ ERP نبود — submit نکردم")
            return
        try:
            erp_request(cfg, "PUT",
                        "/api/resource/Timesheet/" + urllib.parse.quote(ts_name, safe=""),
                        body={"docstatus": 1})
        except Exception as e:
            _erp_warn(f"Timesheet '{ts_name}' ساخته شد ولی submit نشد ({e}) — draft "
                       f"می‌ماند و در گزارش پروژه دیده نمی‌شود تا دستی submit شود")
    except Exception as e:
        _erp_warn(f"نشد روی Task '{task_name}' Timesheet بسازم ({e}) — ردیف دفتر درست نوشته شد")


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


def truncate_why(why_text, max_len=None, escape_pipes=True):
    """Card 14: truncate `why` to max_len characters, optionally escape pipes.
    Must truncate first, then escape, to avoid a trailing backslash escaping
    the closing pipe and breaking the markdown table row. If escape_pipes is
    False, return the truncated text as-is (for use in human-readable output)."""
    text = why_text or ""
    if max_len and len(text) > max_len:
        text = text[:max_len - 3] + "..."
    if escape_pipes:
        text = text.replace("|", "\\|")
    return text


# --------------------------------------------------------- session rows -----

def latest_session_rows():
    """code -> (order, obj) using the LAST line for that code — same append-only,
    last-line-wins rule as modules.jsonl. `claim` writes the opening row, `add-session`
    or `close` write a later row for the same code that supersedes it."""
    latest = {}
    for order, obj in read_jsonl(SESSIONS_PATH):
        code = obj.get("code")
        if not code:
            continue
        latest[code] = (order, obj)
    return latest


def session_status(obj):
    """Card 10 point 7: the 15 rows that existed before this card have no `status`
    field at all. A missing status MUST read as `closed` — reading it as `open` would
    make every historical row look like a session still running, and `next-code`
    would refuse a code for every app at once. `add`/`add-session` never wrote a
    `status` field before this card; only `claim` (and this card's `add-session`/
    `close`) do, so "no field" unambiguously means "written before this existed"."""
    return obj.get("status") or "closed"


def _parse_ts(ts):
    """Accepts an ISO datetime (claimed_at/closed_at, timezone-aware) or a bare
    YYYY-MM-DD date (the historical `date` field, no time-of-day) and returns an
    aware UTC datetime, or None if it cannot be parsed. Never raises."""
    if not ts:
        return None
    try:
        if len(ts) == 10:  # YYYY-MM-DD only — assume start of day UTC
            d = datetime.date.fromisoformat(ts)
            return datetime.datetime.combine(d, datetime.time.min, tzinfo=datetime.timezone.utc)
        dt = datetime.datetime.fromisoformat(ts.replace("Z", "+00:00"))
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=datetime.timezone.utc)
        return dt
    except Exception:
        return None


def age_hours(ts):
    dt = _parse_ts(ts)
    if dt is None:
        return None
    now = datetime.datetime.now(datetime.timezone.utc)
    return (now - dt).total_seconds() / 3600.0


def fmt_age(hours):
    if hours is None:
        return "?"
    if hours < 1:
        return f"{int(round(hours * 60))}m"
    if hours < 48:
        return f"{hours:.1f}h"
    return f"{hours / 24:.1f}d"


def with_sessions_lock(fn):
    """Card 10: 'allocation and write must happen in one step — two sessions
    claiming at the same instant must not get the same code.' An flock on a
    dedicated lock file (not SESSIONS_PATH itself, so reads are never blocked)
    serializes the read-compute-append sequence across concurrent `claim` calls,
    including across separate processes on this machine — a plain in-process check
    is not enough since ledger.sh is invoked fresh per call."""
    os.makedirs(os.path.dirname(SESSIONS_LOCK_PATH), exist_ok=True)
    with open(SESSIONS_LOCK_PATH, "a+") as lf:
        fcntl.flock(lf.fileno(), fcntl.LOCK_EX)
        try:
            return fn()
        finally:
            fcntl.flock(lf.fileno(), fcntl.LOCK_UN)


def running_manager_codes():
    """Card 10 point 5: 'the ledger cannot be the only source' — a session can start
    without ever calling `claim` (this is exactly what happened on 2026-09-29).
    Cross-check against session-report.sh --manager --json, which reads live
    transcripts directly, and pull an <APP>-M<n> code out of each manager session's
    title. Returns (rows, warning): rows is always a list (possibly empty); warning
    is None on success or a message to surface when the cross-check itself failed —
    callers must degrade to the ledger alone and must NOT fail the command."""
    try:
        out = subprocess.run(
            ["./scripts/ops/session-report.sh", "--manager", "--json"],
            cwd=ROOT, capture_output=True, text=True, timeout=15, check=True,
        )
        data = json.loads(out.stdout)
        if not isinstance(data, list):
            return [], None
        found = []
        for rec in data:
            title = rec.get("title") or ""
            m = re.search(r"\b([A-Z]{2,6}-M\d+)\b", title)
            if m:
                found.append({"code": m.group(1), "title": title,
                              "session": rec.get("session")})
        return found, None
    except Exception as e:
        return [], (f"could not cross-check running sessions via session-report.sh "
                     f"({e}) — degraded to the ledger alone")


def self_session_id():
    """ledger-claim pack #1: the calling session must never see ITS OWN live title
    as a 'running, unclaimed' collision. §۲ has a session set its title (with that
    session's own code already in it) before it calls `claim` — so a manager that
    follows the convention correctly always finds its own code in
    running_manager_codes()'s cross-check, with no ledger row yet, and
    compute_next_free_code folds that phantom collision into best_n and skips a
    number. (Measured live: AAT-M1 titled itself, then `claim --app aatilis-panel`
    handed back AAT-M2 instead of AAT-M1.)

    `./scripts/ops/session-report.sh --self --json` is the verified mechanism for
    the caller's own id: it reads $CLAUDE_CODE_SESSION_ID and returns a one-element
    array whose 'session' key is that id — do not invent a new env var for this.

    Returns (session_id, warning): session_id is None if it could not be
    determined; warning is None on success. Never raises — a caller that can't
    determine its own id must degrade to the unfiltered behaviour, never fail."""
    try:
        out = subprocess.run(
            ["./scripts/ops/session-report.sh", "--self", "--json"],
            cwd=ROOT, capture_output=True, text=True, timeout=15, check=True,
        )
        data = json.loads(out.stdout)
        if isinstance(data, list) and data and data[0].get("session"):
            return data[0]["session"], None
        return None, None
    except Exception as e:
        return None, (f"could not determine the calling session's own id via "
                       f"session-report.sh --self ({e}) — self-collision guard "
                       f"skipped this time, degraded to the unfiltered behaviour")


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

def _enrich_from_session_report(row, session_id):
    # Rule 10: --session enriches model/ctx_pct/cost_usd automatically, but a
    # failure here (script missing, no match, bad JSON, ...) must never break
    # add-session itself — drop the three fields and carry on.
    try:
        out = subprocess.run(
            ["./scripts/ops/session-report.sh", "--session", session_id, "--json"],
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
            # Card 14: only write cost_usd if cost is a positive number.
            # A cost of 0 means "not recorded", not "free" — leave the key out.
            if rec.get("cost") and rec.get("cost") > 0:
                row["cost_usd"] = rec["cost"]
    except Exception as e:
        print(f"ledger.sh: warning: could not enrich from session-report.sh "
              f"({e}) — recording without model/ctx_pct/cost_usd", file=sys.stderr)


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

    # Card 10 point 2: add-session is now the CLOSING operation. A session that
    # `claim`ed first has an `open` row already sitting under this code; a session
    # that never called claim (every call site before this card, and still a
    # supported path) has none. Either way, this call appends a row with
    # status=closed — that row becomes "latest" and the code stops reading as open.
    # (One lookup, not two — the prior version called latest_session_rows() twice.)
    prior = latest_session_rows().get(a.code, (0, {}))[1]
    was_open = session_status(prior) == "open"
    # Card 19: erp_task travels forward with the code. `claim --task` wrote it
    # once on the opening row; carrying it onto this closing row too means a
    # reader of sessions.jsonl alone still sees the link (no need to scan back
    # to the opening row), and add-session knows whether there is a Task to
    # post a closing Comment on at all.
    erp_task = prior.get("erp_task")

    row = {"date": date, "code": a.code, "app": a.app, "title": a.title,
           "status": "closed"}
    closed_at_dt = datetime.datetime.now(datetime.timezone.utc)
    row["closed_at"] = closed_at_dt.isoformat(timespec="seconds")
    if a.cards:
        row["cards"] = a.cards
    if a.commits:
        row["commits"] = [c.strip() for c in a.commits.split(",") if c.strip()]
    if a.modules:
        row["modules"] = [m.strip() for m in a.modules.split(",") if m.strip()]
    if a.note:
        row["note"] = a.note
    if erp_task:
        row["erp_task"] = erp_task

    if a.session:
        _enrich_from_session_report(row, a.session)

    with open(SESSIONS_PATH, "a", encoding="utf-8") as fh:
        fh.write(json.dumps(row, ensure_ascii=False) + "\n")
    verb = "closed" if was_open else "added"
    print(f"{verb} session: {a.code}")

    # Card 19/21: a linked Task always gets the closing Comment; it ALSO gets a
    # Timesheet, but only when this code was actually `claim`ed (claimed_at on the
    # prior/opening row) — a session that only ever called add-session without
    # claim has no start time to measure hours from, so there is nothing to log.
    if erp_task:
        erp_comment_on_close(erp_task, a.code, row.get("commits"), a.note)
        claimed_at = prior.get("claimed_at")
        if claimed_at:
            erp_create_timesheet_on_close(erp_task, a.code, a.title, claimed_at, closed_at_dt,
                                           row.get("commits"), a.note, row.get("cost_usd"),
                                           row.get("ctx_pct"), row.get("model"))


# ----------------------------------------------- shared code allocation -----

def classify_running_sessions(latest, prefix=None):
    """Card 13: a running manager session (from the session-report.sh cross-check)
    relates to the ledger's `latest` (code -> (order, obj)) map in three ways, and
    two of them are a missing signal, not a settled fact:

      - running_unclaimed        -- no row for this code exists in the ledger at
                                     all (card 10/11's case: the session never
                                     called `claim` or `add-session`).
      - running_closed_but_alive -- a row DOES exist for this code, but it reads
                                     as closed (session_status() != "open"), while
                                     the session is still running. This is the case
                                     card 13 fixes: `CORE-M2` called `add-session`
                                     early and kept working, or a pre-card-10 row
                                     with no `status` field belongs to a session
                                     that is still alive — either way the ledger
                                     says "done" and the session says otherwise.
                                     This is the MORE alarming of the two, because
                                     it looks settled until you cross-check.

    A code that is currently `open` in the ledger is deliberately excluded from
    both lists — that case is already `open_rows`'s job and has its own warning.

    ledger-claim pack #1: the CALLING session's own row (per self_session_id())
    is excluded from `running` entirely, before either list is built — it is the
    single shared choke point both `compute_next_free_code` (via running_unclaimed)
    and `open`/`next-code` go through, so the self-collision guard lives once, not
    twice. This is safe for running_closed_but_alive too: the only way a session's
    own code legitimately belongs there is a closed-but-alive row for ITSELF, and
    that would mean the session had already `claim`ed and the row reads open — in
    which case it is already surfaced via `open_rows`, not this function.

    `prefix=None` matches every app (for `open` with no `--app`); otherwise only
    codes starting with `<prefix>-M`. Returns
    (running_unclaimed, running_closed_but_alive, cross_warn) — cross_warn is None
    on success or a message when the session-report.sh cross-check itself failed
    (never raises; callers degrade to the ledger alone)."""
    running, cross_warn = running_manager_codes()
    if prefix is not None:
        running = [r for r in running if r["code"].startswith(prefix + "-M")]
    self_id, self_warn = self_session_id()
    if self_id:
        running = [r for r in running if r.get("session") != self_id]
    if self_warn:
        cross_warn = f"{cross_warn}; {self_warn}" if cross_warn else self_warn
    running_unclaimed, running_closed_but_alive = [], []
    for r in running:
        entry = latest.get(r["code"])
        if entry is None:
            running_unclaimed.append(r)
        elif session_status(entry[1]) != "open":
            running_closed_but_alive.append(r)
    return running_unclaimed, running_closed_but_alive, cross_warn


def compute_next_free_code(prefix):
    """Card 12: the ONE place that decides 'what is the next free code for this
    app-prefix'. `claim` (authoritative — writes a row, hands out a code a session
    will use) and `next-code` (advisory — just answers the question) both call this,
    so they cannot drift apart the way card 12 exists to prevent ("one function, two
    callers"). Folds sources of "taken" into the same best_n, exactly as card 11
    established: (a) any code for this prefix in sessions.jsonl regardless of status
    — a historical row with no `status` field reads as closed via session_status()
    and does not, by itself, hold a number back, it just marks the ceiling already
    used; (b) any `open` row specifically, tracked separately only so callers can
    warn about *which* codes are open; (c) a running manager-session title whose
    code was never claimed at all, from the session-report.sh cross-check — this is
    what makes `claim` safe against a session that started without calling `claim`,
    the exact 2026-09-29 failure mode.

    Card 13 adds a fourth thing this reports but must NOT fold into best_n: a running
    session whose code IS already in the ledger (so its number is already counted by
    the loop below) but whose row reads closed. That is a missing warning, not a
    missing number — `CORE-M4` stays `CORE-M4` even though `CORE-M2` turns out to be
    alive; this function only ever hands back a bigger number when a number was
    genuinely never accounted for.

    Returns (code, open_rows, running_unclaimed, running_closed_but_alive, cross_warn):
      code                       -- "<PREFIX>-M<n>", the next free number
      open_rows                  -- [(code, obj), ...] ledger rows currently status=open
      running_unclaimed          -- [{"code","title","session"}, ...] running, no ledger row at all
      running_closed_but_alive   -- [{"code","title","session"}, ...] running, but the
                                     ledger's latest row for that code reads closed
      cross_warn                 -- None, or a message when the session-report.sh
                                     cross-check itself failed (degrades to the ledger alone)
    """
    latest = latest_session_rows()
    best_n = 0
    open_rows = []
    for code, (_o, obj) in latest.items():
        if not code.startswith(prefix + "-M"):
            continue
        try:
            n = int(code[len(prefix) + 2:])
        except ValueError:
            continue
        best_n = max(best_n, n)
        if session_status(obj) == "open":
            open_rows.append((code, obj))

    running_unclaimed, running_closed_but_alive, cross_warn = classify_running_sessions(latest, prefix)
    for r in running_unclaimed:
        # running_closed_but_alive codes are NOT folded here — they are already in
        # `latest` and their number was already counted by the loop above. Folding
        # them again would not change best_n (max is idempotent) but doing it only
        # for running_unclaimed keeps the intent explicit: this loop exists solely
        # to account for numbers the ledger loop could not have seen.
        try:
            n = int(r["code"][len(prefix) + 2:])
        except ValueError:
            continue
        best_n = max(best_n, n)

    code = f"{prefix}-M{best_n + 1}"
    return code, open_rows, running_unclaimed, running_closed_but_alive, cross_warn


def print_collision_warnings(app, open_rows, running_unclaimed, running_closed_but_alive, cross_warn):
    """Shared stderr explanation for `claim`/`next-code`: names exactly why the
    returned number is higher than a naive 'max ledger code + 1' would give, AND
    (card 13) flags a running session the ledger currently calls closed — that one
    doesn't change the number, but a reader must not mistake silence for safety."""
    for c, o in open_rows:
        hrs = age_hours(o.get("claimed_at") or o.get("date"))
        print(f"ledger.sh: warning: {c} برای {app} همین الان open است "
              f"({fmt_age(hrs)}) — مطمئنی یک مدیر همین الان در حال اجرا نیست؟ ببین: "
              f"ledger.sh open --app {app}", file=sys.stderr)
    for r in running_unclaimed:
        print(f"ledger.sh: warning: نشستی با عنوان «{r['title']}» در حال اجراست و "
              f"کد {r['code']} به نظر می‌رسد، ولی دفتر claim ای برایش ندارد — session "
              f"{r.get('session')}", file=sys.stderr)
    for r in running_closed_but_alive:
        print(f"ledger.sh: warning: نشستی با عنوان «{r['title']}» در حال اجراست و کد "
              f"{r['code']} به نظر می‌رسد، ولی ردیف آن در دفتر closed خوانده می‌شود — "
              f"عدد جدید عوض نمی‌شود، ولی این کد احتمالاً هنوز زنده است، به دفتر "
              f"اعتماد نکن — session {r.get('session')}", file=sys.stderr)
    if cross_warn:
        print(f"ledger.sh: note: {cross_warn}", file=sys.stderr)


# ------------------------------------------------------------------ claim ----

def cmd_claim(a):
    apps = load_apps()
    if a.app not in apps:
        die(f"--app '{a.app}' در apps.tsv نیست")
    if not a.title or not a.title.strip():
        die("--title لازم است")
    prefix = apps[a.app]

    date = a.date or datetime.date.today().isoformat()
    try:
        datetime.date.fromisoformat(date)
    except ValueError:
        die(f"--date باید YYYY-MM-DD باشد، نه '{date}'")

    def _allocate_and_write():
        # Card 12: claim is the AUTHORITATIVE allocator — it writes the row a session
        # then actually uses, so it runs the exact same collision check next-code
        # does (compute_next_free_code), not a narrower ledger-only computation. The
        # earlier version of this function only looked at sessions.jsonl and could
        # (and did, verified live) hand out a code a running-but-unclaimed session
        # was already using.
        code, open_rows, running_unclaimed, running_closed_but_alive, cross_warn = \
            compute_next_free_code(prefix)
        row = {
            "date": date,
            "code": code,
            "app": a.app,
            "title": a.title,
            "status": "open",
            "claimed_at": datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds"),
        }
        if a.session:
            row["session"] = a.session
        if a.task:
            row["erp_task"] = a.task
        with open(SESSIONS_PATH, "a", encoding="utf-8") as fh:
            fh.write(json.dumps(row, ensure_ascii=False) + "\n")
        return code, open_rows, running_unclaimed, running_closed_but_alive, cross_warn

    # The lock is the whole point of this command (card 10: "allocation and write
    # must happen in one step") — compute-then-append happens while holding it, so a
    # second `claim` cannot read the same "highest code so far" before this one lands.
    # It also now covers the session-report.sh cross-check inside
    # compute_next_free_code, so two concurrent claims can't both read the same
    # "not yet claimed but running" snapshot either.
    code, open_rows, running_unclaimed, running_closed_but_alive, cross_warn = \
        with_sessions_lock(_allocate_and_write)
    # Stdout stays the bare code ONLY — impl-manager-chip.md and any other caller
    # depends on `CODE=$(ledger.sh claim ...)` capturing nothing else.
    print(code)
    print_collision_warnings(a.app, open_rows, running_unclaimed, running_closed_but_alive, cross_warn)
    # Card 19: the ERP Comment happens AFTER the lock is released and the code
    # already printed — a slow or unreachable ERP must never delay the ledger
    # allocation other sessions may be waiting on for the lock.
    if a.task:
        erp_comment_on_claim(a.task, code, a.title)


# -------------------------------------------------------------------- open ---

def cmd_open(a):
    apps = load_apps()
    if a.app and a.app not in apps:
        die(f"--app '{a.app}' در apps.tsv نیست")

    latest = latest_session_rows()
    rows = []
    for code, (_o, obj) in latest.items():
        if session_status(obj) != "open":
            continue
        if a.app and obj.get("app") != a.app:
            continue
        rows.append(obj)
    rows.sort(key=lambda o: o.get("claimed_at") or o.get("date") or "")

    threshold = a.stale_hours if a.stale_hours is not None else DEFAULT_STALE_HOURS
    enriched = []
    for o in rows:
        hrs = age_hours(o.get("claimed_at") or o.get("date"))
        # Card 10 point 6, the orphan-open trap: a dead session leaves its row open
        # forever, which would otherwise block that code for good. `open` cannot
        # rewrite the row (append-only), so it flags it here instead — the human
        # (or the next manager-chip run) sees STALE and knows to run
        # `ledger.sh close --code <CODE>` by hand. next-code deliberately still
        # treats it as open until someone does that; a silent auto-close would hide
        # the very failure this exists to surface.
        enriched.append({**o, "stale": hrs is not None and hrs >= threshold,
                          "age_hours": round(hrs, 2) if hrs is not None else None})

    # Card 13: this used to be an inline "not in latest at all" check duplicating
    # (with the same blind spot) what compute_next_free_code had — `open --app core`
    # reported nothing for a session that had already called add-session early and
    # was still running, because its row read as closed. Use the shared classifier
    # so `open` and `next-code`/`claim` can't disagree about what counts as running.
    prefix = apps[a.app] if a.app else None
    running_unclaimed, running_closed_but_alive, cross_warn = \
        classify_running_sessions(latest, prefix)

    if a.json:
        out = {"open": enriched, "running_unclaimed": running_unclaimed,
               "running_closed_but_alive": running_closed_but_alive}
        if cross_warn:
            out["cross_check_warning"] = cross_warn
        print(json.dumps(out, ensure_ascii=False, indent=2))
        return

    if not enriched and not running_unclaimed and not running_closed_but_alive:
        scope = f" برای {a.app}" if a.app else ""
        print(f"هیچ نشست بازی{scope} نیست")
    for o in enriched:
        flag = "  [STALE — ledger.sh close --code %s]" % o["code"] if o["stale"] else ""
        print(f"{o['code']:12} {o['app']:16} {fmt_age(o['age_hours']):8}{flag}  {o.get('title', '')}")
    for r in running_unclaimed:
        print(f"{r['code']:12} {'?':16} {'در حال اجرا':8}  {r['title']}  "
              f"(⚠ در دفتر claim نشده — session {r.get('session')})")
    for r in running_closed_but_alive:
        print(f"{r['code']:12} {'?':16} {'در حال اجرا':8}  {r['title']}  "
              f"(⚠️ دفتر این کد را closed می‌داند ولی نشست زنده است — session {r.get('session')})")
    if cross_warn:
        print(f"ledger.sh: note: {cross_warn}", file=sys.stderr)


# ------------------------------------------------------------------- close ---

def cmd_close(a):
    if not a.code or not a.code.strip():
        die("--code لازم است")
    apps = load_apps()
    rev = {code: slug for slug, code in apps.items()}  # CODE -> slug
    m = re.match(r"^([A-Za-z]+)-M(\d+)$", a.code)
    if not m:
        die(f"--code '{a.code}' شکل درستی ندارد (انتظار <PREFIX>-M<n>)")
    prefix = m.group(1)
    app = a.app or rev.get(prefix)
    if not app:
        die(f"پیشوند '{prefix}' در apps.tsv پیدا نشد — با --app صریح بده")
    if app not in apps:
        die(f"--app '{app}' در apps.tsv نیست")

    date = a.date or datetime.date.today().isoformat()
    try:
        datetime.date.fromisoformat(date)
    except ValueError:
        die(f"--date باید YYYY-MM-DD باشد، نه '{date}'")

    row = {"date": date, "code": a.code, "app": app, "status": "closed",
           "closed_at": datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds")}
    if a.note:
        row["note"] = a.note
    with open(SESSIONS_PATH, "a", encoding="utf-8") as fh:
        fh.write(json.dumps(row, ensure_ascii=False) + "\n")
    print(f"closed: {a.code}")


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
        why = truncate_why(o.get("why"), max_len=40, escape_pipes=False)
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
        why = truncate_why(o.get("why"), max_len=80, escape_pipes=True)
        print(f"| {o['app']} | {o['module']} | {o['layer']} | {o['core']} | "
              f"{age_s} | {why} | {o['evidence']} |")


# ----------------------------------------------------------- next-code -------

def cmd_next_code(a):
    apps = load_apps()
    if a.app not in apps:
        die(f"--app/آرگومان '{a.app}' در apps.tsv نیست")
    prefix = apps[a.app]

    # Card 12: this MUST be the same call `claim` makes (compute_next_free_code),
    # not a parallel copy of the same logic — that duplication is exactly how card
    # 11's fix could have come back on whichever of the two forgot to be updated.
    # Card 10 point 7 (a row with no `status` field reads as closed, never open),
    # card 11 (a running-but-unclaimed session counts as taken too), and card 13 (a
    # running session whose row reads closed is reported, without moving the number)
    # all live inside that one function now.
    code, open_rows, running_unclaimed, running_closed_but_alive, cross_warn = \
        compute_next_free_code(prefix)

    if a.json:
        result = {
            "app": a.app,
            "next_code": code,
            "open": [{"code": c, "claimed_at": o.get("claimed_at"),
                      "age_hours": (lambda h: round(h, 2) if h is not None else None)
                                   (age_hours(o.get("claimed_at") or o.get("date")))}
                     for c, o in open_rows],
            # Card 13: kept as its original name/shape (running, no ledger row at
            # all) for existing consumers; the new "running but ledger says closed"
            # case is a new key rather than folded in here, since the two mean
            # different things to whoever reads them.
            "running_unclaimed": running_unclaimed,
            "running_closed_but_alive": running_closed_but_alive,
        }
        if cross_warn:
            result["cross_check_warning"] = cross_warn
        print(json.dumps(result, ensure_ascii=False))
        return

    print(code)
    print_collision_warnings(a.app, open_rows, running_unclaimed, running_closed_but_alive, cross_warn)


# --------------------------------------------------------------- task-find ---

def cmd_task_find(a):
    """Card 19: list open ERP Tasks under the Project(s) whose atlas_app matches
    this app, so a manager can pick a --task value for `claim` without leaving
    the terminal. Unlike claim/add-session's ERP calls, this command has no
    ledger-only fallback — a missing config or unreachable ERP is a hard error."""
    apps = load_apps()
    if a.app not in apps:
        die(f"--app '{a.app}' در apps.tsv نیست")
    prefix = apps[a.app]
    cfg = load_erp_config()
    if cfg is None:
        die(f"{ERP_ENV_PATH} نیست یا کامل نیست "
            f"(ERPNEXT_BASE_URL/ERPNEXT_TOKEN_KEY/ERPNEXT_TOKEN_SECRET لازم است)")
    try:
        tasks = erp_find_open_tasks(cfg, prefix, a.q)
    except Exception as e:
        die(f"ERP در دسترس نیست یا خطا داد ({e})")

    if a.json:
        print(json.dumps(tasks, ensure_ascii=False, indent=2))
        return
    if not tasks:
        print(f"هیچ Task باز برای اپ '{a.app}' (atlas_app={prefix}) پیدا نشد")
        return
    print(f"{'NAME':20} {'STATUS':14} SUBJECT")
    for t in tasks:
        print(f"{t.get('name', ''):20} {t.get('status', ''):14} {t.get('subject', '')}")


# -------------------------------------------------------------------- apps ---

def cmd_apps(a):
    apps = load_apps()
    kinds = load_app_kinds()
    descs = {}
    with open(APPS_PATH, encoding="utf-8") as fh:
        for line in fh:
            parts = line.rstrip("\n").split("\t")
            if len(parts) >= 3 and not parts[0].startswith("#"):
                descs[parts[0]] = parts[2]
    rows = [{"slug": s, "code": c, "kind": kinds.get(s, "app"), "desc": descs.get(s, "")}
            for s, c in apps.items() if not a.kind or kinds.get(s, "app") == a.kind]
    if a.json:
        print(json.dumps(rows, ensure_ascii=False))
        return
    for r in rows:
        print(f"{r['slug']:<20} {r['code']:<6} {r['kind']:<5} {r['desc']}")


# ------------------------------------------------------------------- roles ---

ROLES_PATH = os.path.join(LEDGER_DIR, "roles.json")

REQUIRED_ROLE_FIELDS = ("code", "kind", "label", "station", "cwd",
                        "model", "effort", "active", "titleTemplate", "firstTurnHint")
VALID_KINDS    = {"role", "app"}
VALID_STATIONS = {"saeed", "zeynali", "redman", "tech01"}


def _load_roles_json():
    """Return the parsed roles.json dict, or die with a clear message."""
    if not os.path.isfile(ROLES_PATH):
        die(f"{ROLES_PATH} missing — run `ledger.sh roles --check` to diagnose")
    with open(ROLES_PATH, encoding="utf-8") as fh:
        try:
            return json.load(fh)
        except json.JSONDecodeError as exc:
            die(f"roles.json is not valid JSON: {exc}")


def cmd_roles(a):
    data = _load_roles_json()
    roles = data.get("roles", [])

    if a.check:
        _check_roles(data, roles)
        return

    if a.json:
        print(json.dumps(data, ensure_ascii=False, indent=2))
        return

    # Compact table — active only unless --all
    visible = roles if a.all else [r for r in roles if r.get("active", True)]
    if not visible:
        print("(no entries)")
        return
    # Header
    print(f"{'CODE':<8} {'KIND':<5} {'STATION':<9} {'EFFORT':<7} {'ACTIVE':<7} LABEL")
    print("-" * 70)
    for r in sorted(visible, key=lambda x: x.get("code", "")):
        active_str = "yes" if r.get("active", True) else "no"
        print(f"{r.get('code','?'):<8} {r.get('kind','?'):<5} {r.get('station','?'):<9}"
              f" {r.get('effort','?'):<7} {active_str:<7} {r.get('label','')}")


def _check_roles(data, roles):
    errors = []
    warnings = []

    # Top-level fields
    if data.get("version") != 1:
        errors.append("top-level 'version' must be 1")

    # Per-entry validation
    seen_codes = {}
    for i, r in enumerate(roles):
        loc = f"roles[{i}] ({r.get('code', '?')})"

        # Required fields
        for field in REQUIRED_ROLE_FIELDS:
            if field not in r:
                errors.append(f"{loc}: missing required field '{field}'")

        code = r.get("code", "")

        # Type checks
        if not isinstance(r.get("active"), bool):
            errors.append(f"{loc}: 'active' must be a boolean")
        if not isinstance(code, str) or not code:
            errors.append(f"{loc}: 'code' must be a non-empty string")

        # Enum checks
        if r.get("kind") not in VALID_KINDS:
            errors.append(f"{loc}: 'kind' must be one of {sorted(VALID_KINDS)}, got {r.get('kind')!r}")
        if r.get("station") not in VALID_STATIONS:
            errors.append(f"{loc}: 'station' must be one of {sorted(VALID_STATIONS)}, got {r.get('station')!r}")

        # Uniqueness
        if code in seen_codes:
            errors.append(f"duplicate code '{code}' at roles[{seen_codes[code]}] and {loc}")
        else:
            seen_codes[code] = i

        # cwd must exist
        cwd = r.get("cwd", "")
        if cwd and not os.path.isdir(cwd):
            errors.append(f"{loc}: cwd '{cwd}' does not exist on disk")

    # Cross-check: every apps.tsv code should have a roles.json entry
    apps = load_apps()  # slug -> CODE
    roles_codes = {r.get("code", "") for r in roles}
    for slug, code in apps.items():
        if code not in roles_codes:
            warnings.append(f"apps.tsv code '{code}' (slug '{slug}') has no entry in roles.json")

    # Print results
    for w in warnings:
        print(f"ledger.sh roles --check: WARNING: {w}", file=sys.stderr)
    if errors:
        for e in errors:
            print(f"ledger.sh roles --check: ERROR: {e}", file=sys.stderr)
        sys.exit(1)
    else:
        role_count = sum(1 for r in roles if r.get("kind") == "role")
        app_count  = sum(1 for r in roles if r.get("kind") == "app")
        active_count = sum(1 for r in roles if r.get("active", True))
        print(f"roles.json OK — {len(roles)} entries ({role_count} role, {app_count} app), "
              f"{active_count} active, {len(warnings)} warning(s)")


# ------------------------------------------------------------------ main -----

ap = argparse.ArgumentParser(prog="ledger.sh", add_help=True,
    description="Maturity ledger — layer + core status per (app, module), and "
                 "manager-session codes.")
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

p = sub.add_parser("add-session", help="append the CLOSING row for one session — "
                    "works whether or not `claim` was called first")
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

p = sub.add_parser("claim", help="allocate this app's next session code NOW, "
                    "marked open — prints the code alone on stdout")
p.add_argument("--app", required=True)
p.add_argument("--title", required=True)
p.add_argument("--session", help="Claude Code session id")
p.add_argument("--date")
p.add_argument("--task", help="ERP Task name (e.g. TASK-2026-00123) to link this "
                "session to — opt-in (card 19): stores erp_task on the row and "
                "posts a best-effort Comment on that Task; ERP being down never "
                "fails the claim itself")
p.set_defaults(func=cmd_claim)

p = sub.add_parser("open", help="list open (unclosed) session codes")
p.add_argument("--app")
p.add_argument("--stale-hours", type=float, default=None,
               help=f"age past which an open row is flagged stale (default {DEFAULT_STALE_HOURS:g})")
p.add_argument("--json", action="store_true")
p.set_defaults(func=cmd_open)

p = sub.add_parser("close", help="manually close one open (likely orphaned) code")
p.add_argument("--code", required=True)
p.add_argument("--app", help="override the app derived from the code's prefix")
p.add_argument("--note")
p.add_argument("--date")
p.set_defaults(func=cmd_close)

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

p = sub.add_parser("next-code", help="next free session code for an app, warning "
                    "about any session already open for it")
p.add_argument("app")
p.add_argument("--json", action="store_true")
p.set_defaults(func=cmd_next_code)

p = sub.add_parser("task-find", help="list open ERP Tasks of the Project(s) whose "
                    "atlas_app matches this app, to pick a --task for `claim` "
                    "(card 19) — requires ~/.config/atlas/erpnext.env")
p.add_argument("--app", required=True)
p.add_argument("--q", help="filter by a substring of the Task subject")
p.add_argument("--json", action="store_true")
p.set_defaults(func=cmd_task_find)

p = sub.add_parser("apps", help="list apps.tsv — slug, code, kind (app|role)")
p.add_argument("--kind", choices=APP_KINDS)
p.add_argument("--json", action="store_true")
p.set_defaults(func=cmd_apps)

p = sub.add_parser("roles",
    help="list startable roles and apps from roles.json (the machine-readable registry "
         "used by the session-console to look up station/cwd/model when launching a manager)")
p.add_argument("--json",  action="store_true", help="print the full roles.json file")
p.add_argument("--all",   action="store_true", help="include inactive entries (active: false)")
p.add_argument("--check", action="store_true",
               help="validate roles.json: required fields, enum values, unique codes, "
                    "cwd on disk, every apps.tsv code covered (warn only); exit 1 on errors")
p.set_defaults(func=cmd_roles)

args = ap.parse_args()
args.func(args)
PY
