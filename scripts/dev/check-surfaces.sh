#!/usr/bin/env bash
# Surface checks for aatilis-panel's deny-by-default middleware (consolidation card 05).
# Runs against the dev container: public host = "Host: uzify.localhost:3005", panel host = localhost.
#   bash scripts/dev/check-surfaces.sh            # BASE defaults to http://127.0.0.1:3005
# Prints one line per case and "N/N passed"; exits 1 on any miss.
set -u

BASE="${BASE:-http://127.0.0.1:3005}"
PUBLIC_HOST="${PUBLIC_HOST:-uzify.localhost:3005}"
PANEL_ORIGIN_EXPECTED="${PANEL_ORIGIN_EXPECTED:-http://localhost:3005}"
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"

total=0
passed=0

# req <host-kind: pub|pan> <method> <path> [extra curl args...]  -> sets CODE and HDRS (lowercased) and BODY
req() {
  local kind="$1" method="$2" path="$3"; shift 3
  local hostargs=()
  [ "$kind" = pub ] && hostargs=(-H "Host: ${PUBLIC_HOST}")
  local out
  out="$(curl -s -o /tmp/.surf_body.$$ -D - -X "$method" --max-time 30 "${hostargs[@]}" "$@" "${BASE}${path}")"
  CODE="$(printf '%s' "$out" | head -n1 | awk '{print $2}')"
  HDRS="$(printf '%s' "$out" | tr -d '\r' | tr 'A-Z' 'a-z')"
  BODY="$(cat /tmp/.surf_body.$$ 2>/dev/null)"
}

hdr() { printf '%s\n' "$HDRS" | grep -i "^$1:" | head -n1 | sed 's/^[^:]*: *//'; }
has() { printf '%s\n' "$HDRS" | grep -qi "^$1:"; }

# check <label> <condition-result 0/1>
check() {
  total=$((total + 1))
  if [ "$2" -eq 0 ]; then passed=$((passed + 1)); echo "ok    $1"; else echo "FAIL  $1  (code=$CODE)"; fi
}

# expect <label> <kind> <method> <path> <code> [flags: deny|nodeny|noacao|nostore|loc=<value>|robots|norobots|body=<text>] -- [curl args]
expect() {
  local label="$1" kind="$2" method="$3" path="$4" want="$5"; shift 5
  local flags=() extra=()
  while [ $# -gt 0 ] && [ "$1" != "--" ]; do flags+=("$1"); shift; done
  [ "${1:-}" = "--" ] && shift
  extra=("$@")
  req "$kind" "$method" "$path" "${extra[@]}"
  local ok=0
  [ "$want" = any ] || [ "$CODE" = "$want" ] || ok=1
  local f
  for f in "${flags[@]}"; do
    case "$f" in
      deny)    has x-surface-deny || ok=1 ;;
      nodeny)  has x-surface-deny && ok=1 ;;
      noacao)  has access-control-allow-origin && ok=1; has access-control-allow-credentials && ok=1 ;;
      nostore) hdr cache-control | grep -qi 'no-store' || ok=1 ;;
      robots)  has x-robots-tag || ok=1 ;;
      loc=*)   # Location may be absolute (same origin as the request) or the bare path
               local want_loc="${f#loc=}" got_loc; got_loc="$(hdr location)"
               got_loc="$(printf '%s' "$got_loc" | sed -E "s#^https?://[^/]+##")"
               [ "$got_loc" = "$want_loc" ] || { [ "$(hdr location)" = "$want_loc" ] || ok=1; } ;;
      body=*)  printf '%s' "$BODY" | grep -q "${f#body=}" || ok=1 ;;
      nocookie) has set-cookie && ok=1 ;;
      *) echo "bad flag $f"; ok=1 ;;
    esac
  done
  check "$label" "$ok"
}

echo "== public host (${PUBLIC_HOST}) =="
expect "public GET /                     -> 200, lang=fa"      pub GET /                  200 'body=lang="fa"' nocookie
expect "public GET /landing              -> 308 Location: /"   pub GET /landing           308 'loc=/' deny nostore
expect "public GET /api/health           -> 200"               pub GET /api/health        200 nodeny
expect "public GET /robots.txt           -> not denied by middleware"        pub GET /robots.txt        any nodeny
expect "public GET /api/auth/session     -> 404 deny"          pub GET /api/auth/session  404 deny nocookie
expect "public GET /api/auth/csrf        -> 404 deny"          pub GET /api/auth/csrf     404 deny nocookie
expect "public POST /api/auth/callback/credentials -> 404"     pub POST /api/auth/callback/credentials 404 deny
expect "public POST /api/auth/signup     -> 404 deny"          pub POST /api/auth/signup  404 deny
expect "public POST /api/auth/register   -> 404 deny"          pub POST /api/auth/register 404 deny
expect "public POST /api/sites           -> 404 deny"          pub POST /api/sites        404 deny
expect "public GET /dashboard/sites      -> 404 deny"          pub GET /dashboard/sites   404 deny
expect "public GET /user-management      -> 404 deny"          pub GET /user-management/users 404 deny
expect "public GET /api/files/list       -> 404 deny"          pub GET /api/files/list    404 deny
expect "public OPTIONS /api/sites (Origin uzify.ir) -> 404, no ACAO" pub OPTIONS /api/sites 404 deny noacao -- -H 'Origin: https://uzify.ir'
expect "public GET /signin               -> 308 to panel"      pub GET /signin            308 "loc=${PANEL_ORIGIN_EXPECTED}/signin" deny
expect "public GET /signup               -> 308 to panel"      pub GET /signup            308 "loc=${PANEL_ORIGIN_EXPECTED}/signup" deny
expect "public /api/sites 404 is no-store"                     pub POST /api/sites        404 nostore
expect "public /signin 308 is no-store"                        pub GET /signin            308 nostore
expect "public GET /uploads/x (panel-only static) -> 404"      pub GET /uploads/avatars/x.png 404 deny
expect "public GET /vs/loader.js (panel-only static) -> 404"   pub GET /vs/loader.js      404 deny
expect "public GET /api/auth/../sites (dot segments) -> not served as panel" pub GET /api/health/%2e%2e/sites 404 deny
expect "public POST /api/health (read-only host) -> 404"       pub POST /api/health       404 deny

echo "== panel host (localhost) =="
expect "panel GET /landing               -> 404 deny"          pan GET /landing           404 deny robots
expect "panel GET /landing/x             -> 404 deny"          pan GET /landing/x         404 deny
expect "panel GET /                      -> 307 /signin"       pan GET /                  307 'loc=/signin?callbackUrl=%2F' deny nostore robots
expect "panel GET /dashboard/sites       -> 307 /signin"       pan GET /dashboard/sites   307 'loc=/signin?callbackUrl=%2Fdashboard%2Fsites' deny nostore
expect "panel GET /signin                -> 200 + x-robots-tag" pan GET /signin           200 robots nodeny
expect "panel GET /signup                -> 200"               pan GET /signup            200
expect "panel GET /api/health            -> 200"               pan GET /api/health        200
expect "panel GET /api/sites             -> 401 json"          pan GET /api/sites         401 deny nostore 'body=Unauthorized'
expect "panel GET /api/dashboard/overview -> 401"              pan GET /api/dashboard/overview 401 deny
expect "panel GET /api/files/list        -> 401 (no dev admin fallback)" pan GET /api/files/list 401 deny
expect "panel GET /api/plans             -> 401"               pan GET /api/plans         401 deny
expect "panel OPTIONS /api/sites (Origin uzify.ir) -> no ACAO" pan OPTIONS /api/sites     401 noacao -- -H 'Origin: https://uzify.ir'
expect "panel POST /api/webhooks/woocommerce -> no surface deny" pan POST /api/webhooks/woocommerce any nodeny
expect "panel GET /api/payment/zibal/verify  -> no surface deny" pan GET /api/payment/zibal/verify any nodeny
expect "panel GET /api/auth/session      -> 200, no surface deny" pan GET /api/auth/session 200 nodeny
expect "panel GET /robots.txt            -> not denied by middleware"    pan GET /robots.txt        any nodeny
expect "panel GET /user-management/users -> 307 /signin"       pan GET /user-management/users 307 deny
expect "panel GET /api/auth/%2e%2e/sites (Next normalises to /api/sites) -> 401, not allowlisted" pan GET /api/auth/%2e%2e/sites 401 deny

# Guard against drift: every top-level dir in public/ is either listed in lib/surface.ts or consciously panel-only.
echo "== static dirs =="
missing=""
for d in "$ROOT"/apps/aatilis-panel/public/*; do
  n="/$(basename "$d")"
  grep -q "'$n'" "$ROOT/apps/aatilis-panel/lib/surface.ts" || missing="$missing $n"
done
[ -z "$missing" ]; ok=$?
CODE="-"; check "every public/ entry is in lib/surface.ts allowlists${missing:+ (missing:$missing)}" "$ok"

rm -f /tmp/.surf_body.$$
echo
echo "${passed}/${total} passed"
[ "$passed" -eq "$total" ]
