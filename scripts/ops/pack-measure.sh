#!/usr/bin/env bash
# pack-measure.sh — the cost of a task pack, per card, measured rather than felt.
#
# A pack is paid for twice: once when the manager writes it, and again on every
# dispatch that quotes a card into a worker prompt. So "is this format tighter?"
# is a question with a number, and this is the script that produces it.
#
#   ./scripts/ops/pack-measure.sh docs/smart-org/tasks/phase-0/PACK.md
#   ./scripts/ops/pack-measure.sh --cards docs/*/tasks/*/PACK.md   # per-card detail
#   ./scripts/ops/pack-measure.sh --compare OLD.md NEW.md          # before/after
#
# Token estimate is script-aware, because Persian costs ~1.5x more tokens per
# character than English does. The two coefficients below are not guesses: they
# were measured from 142 real Write calls to .md files in this repo's own
# transcripts, where output_tokens is exact and the character count is known.
# Re-derive them any time with --calibrate. --calibrate reads transcripts for
# the project it is run from — ATLAS_PROJECT_DIR/--project, same convention
# token-report.sh and session-report.sh already use — not a hard-coded repo.
set -euo pipefail

CHARS_PER_TOKEN_FA=1.26      # Persian-dominant markdown, measured
CHARS_PER_TOKEN_EN=1.92      # English/ASCII-dominant markdown, measured

usage() { sed -n '2,20p' "$0" | sed 's/^# \{0,1\}//'; exit "${1:-0}"; }

MODE=summary
PROJECT_DIR="${ATLAS_PROJECT_DIR:-$(pwd)}"
case "${1:-}" in
  -h|--help) usage ;;
  --cards)   MODE=cards;   shift ;;
  --compare) MODE=compare; shift ;;
  --calibrate) MODE=calibrate; shift
    case "${1:-}" in
      --project) PROJECT_DIR="$2"; shift 2 ;;
    esac
    ;;
esac
[ "$MODE" = calibrate ] || [ $# -gt 0 ] || usage 1

export MODE CHARS_PER_TOKEN_FA CHARS_PER_TOKEN_EN PROJECT_DIR
python3 - "$@" <<'PY'
import sys, os, re, json, glob, collections

MODE = os.environ["MODE"]
FA_CPT = float(os.environ["CHARS_PER_TOKEN_FA"])
EN_CPT = float(os.environ["CHARS_PER_TOKEN_EN"])
PERSIAN = re.compile(r'[؀-ۿ]')
CARD_RE = re.compile(r'^##\s+(?:کارت|Card)\s', re.M)

def est_tokens(text):
    """Script-aware estimate: split the character budget by script, then apply
    each script's own measured chars/token. Returns (tokens, persian_share)."""
    fa = len(PERSIAN.findall(text))
    other = len(text) - fa
    if not text:
        return 0.0, 0.0
    return fa / FA_CPT + other / EN_CPT, fa / len(text)

def split_cards(body):
    """Return (preamble, [(title, text), ...])."""
    idx = [m.start() for m in CARD_RE.finditer(body)]
    if not idx:
        return body, []
    cards = []
    for i, s in enumerate(idx):
        e = idx[i + 1] if i + 1 < len(idx) else len(body)
        chunk = body[s:e]
        cards.append((chunk.splitlines()[0].strip('# ').strip(), chunk))
    return body[:idx[0]], cards

def measure(path):
    body = open(path, encoding='utf-8').read()
    pre, cards = split_cards(body)
    tot_tok, fa_share = est_tokens(body)
    rows = []
    for title, chunk in cards:
        t, f = est_tokens(chunk)
        rows.append({"title": title, "lines": len(chunk.splitlines()),
                     "chars": len(chunk), "tokens": round(t), "fa": f})
    return {"path": path, "lines": len(body.splitlines()), "chars": len(body),
            "tokens": round(tot_tok), "fa": fa_share,
            "preamble_lines": len(pre.splitlines()),
            "n": len(cards), "cards": rows}

def fmt(m):
    n = max(m["n"], 1)
    return (f'{m["path"]}\n'
            f'  {m["lines"]:>6} lines   {m["chars"]:>7} chars   ~{m["tokens"]:>6} tokens'
            f'   {m["fa"]*100:>4.0f}% Persian\n'
            f'  {m["n"]:>6} cards   preamble {m["preamble_lines"]} lines\n'
            f'  per card: {m["lines"]/n:>5.1f} lines   ~{m["tokens"]/n:>5.0f} tokens')

def calibrate():
    # Same derivation token-report.sh/session-report.sh use: the transcript dir
    # name is the absolute project path with '/' turned into '-'. No repo is
    # hard-coded, so this reads whichever project ATLAS_PROJECT_DIR/--project
    # points at (default: cwd) rather than always atlas-platform's own history.
    project = os.path.abspath(os.environ["PROJECT_DIR"])
    projdir = os.path.join(os.path.expanduser('~/.claude/projects'),
                            project.replace('/', '-'))
    rows = []
    for f in glob.glob(os.path.join(projdir, '*.jsonl')):
        try: fh = open(f, encoding='utf-8')
        except OSError: continue
        for line in fh:
            try: r = json.loads(line)
            except ValueError: continue
            if r.get('type') != 'assistant': continue
            msg = r.get('message') or {}
            u = msg.get('usage') or {}
            out = u.get('output_tokens') or 0
            if ((u.get('output_tokens_details') or {}).get('thinking_tokens')) or 0:
                continue                      # thinking tokens are not in the text
            c = msg.get('content') or []
            if not isinstance(c, list): continue
            tools = [b for b in c if isinstance(b, dict) and b.get('type') == 'tool_use']
            text = ''.join(b.get('text', '') for b in c
                           if isinstance(b, dict) and b.get('type') == 'text')
            if len(tools) != 1 or text.strip(): continue
            t = tools[0]; inp = t.get('input') or {}
            if not str(inp.get('file_path', '')).endswith('.md'): continue
            body = inp.get('content') if t.get('name') == 'Write' else \
                   inp.get('new_string') if t.get('name') == 'Edit' else None
            if not body or len(body) < 1500 or out < 100: continue
            rows.append((len(PERSIAN.findall(body)) / len(body), len(body), out))
    if not rows:
        print(f'no samples found in transcripts (looked in {projdir})'); return
    print(f"{'persian-char share':>24} {'n':>5} {'chars':>10} {'tokens':>9} {'chars/token':>12}")
    for lo, hi, lab in [(0, .05, 'English / ASCII'), (.05, .25, '5-25% mixed'),
                        (.25, .45, '25-45% mixed'), (.45, 1.01, 'Persian prose')]:
        s = [r for r in rows if lo <= r[0] < hi]
        if not s: continue
        ch = sum(r[1] for r in s); tk = sum(r[2] for r in s)
        print(f"{lab:>24} {len(s):>5} {ch:>10} {tk:>9} {ch/tk:>12.2f}")
    print(f"\n  {len(rows)} samples. Persian costs "
          f"~{EN_CPT/FA_CPT:.2f}x more tokens per character than English.")

if MODE == 'calibrate':
    calibrate(); sys.exit()

paths = [p for p in sys.argv[1:] if os.path.exists(p)]
if not paths:
    print('no such pack file', file=sys.stderr); sys.exit(1)

if MODE == 'compare':
    if len(paths) != 2:
        print('--compare needs exactly two files', file=sys.stderr); sys.exit(1)
    a, b = (measure(p) for p in paths)
    for m in (a, b): print(fmt(m), '\n')
    def d(x, y, lab, unit=''):
        if not x: return
        print(f'  {lab:<22} {x:>8.0f} → {y:>8.0f}{unit}   {(y-x)/x*100:>+6.1f}%')
    print('change:')
    d(a['lines'], b['lines'], 'lines')
    d(a['tokens'], b['tokens'], 'tokens')
    if a['n'] and b['n']:
        d(a['lines']/a['n'], b['lines']/b['n'], 'lines per card')
        d(a['tokens']/a['n'], b['tokens']/b['n'], 'tokens per card')
else:
    for p in paths:
        m = measure(p)
        print(fmt(m))
        if MODE == 'cards' and m['cards']:
            print(f'    {"lines":>6} {"~tokens":>8}  {"fa":>4}  card')
            for c in sorted(m['cards'], key=lambda c: -c['lines']):
                print(f'    {c["lines"]:>6} {c["tokens"]:>8}  {c["fa"]*100:>3.0f}%  {c["title"][:60]}')
        print()
PY
