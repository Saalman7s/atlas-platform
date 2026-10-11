#!/usr/bin/env bash
# check-origin.sh — origin-vs-edge health probe for domains sitting behind ArvanCloud.
#
# Why this exists: an HTTP 200 from ArvanCloud is NOT proof the origin is up — it can be
# a cached edge answer. aatilis.ir and vekalat-khaneh.ir share one edge IP pair, and a
# monitor that only checks "did I get a 200" would have reported the ۱۴۰۵/۰۷/۱۸ outage
# (docs/vakil-yar/deployment/PVE1_DEPLOY.md §۱۰) as healthy, because the edge itself
# never went down — only the origin behind it did.
#
# Classification is exactly the three-loop table in PVE1_DEPLOY.md §۷:
#   404 + x-turbo-charged-by: LiteSpeed  -> no vhost (ArvanCloud is routing to the
#                                            shared-hosting default, not the real origin)
#   502 + server: ArvanCloud             -> vhost exists, but origin is not listening
#   200                                  -> DNAT (and the rest of the chain) is in place
# x-cache: BYPASS on a 200 is what proves the response made a real origin round-trip
# rather than being served from ArvanCloud's cache; we surface it, never hide it.
#
# Usage:
#   scripts/ops/check-origin.sh <host>
#   scripts/ops/check-origin.sh vekalat-khaneh.ir
#
# Exit codes (a monitoring tool is the caller — these are a contract, not cosmetic):
#   0   origin healthy (edge up, vhost present, origin answering)
#   1   edge up, origin down (502 from ArvanCloud)
#   2   edge up, no vhost (404 from LiteSpeed shared hosting)
#   3   host unreachable / DNS or connection failure
#   64  usage error (no host given)
#
# curl + shell only, no new dependency. Runs on the office server (not laptop-only).

set -u

usage() {
  echo "usage: $(basename "$0") <host>   # e.g. $(basename "$0") vekalat-khaneh.ir" >&2
}

if [ $# -lt 1 ] || [ -z "${1:-}" ]; then
  usage
  exit 64
fi

host="$1"
url="https://${host}/"

# -sS: silent but show errors; -D -: dump response headers to stdout (captured below);
# -o /dev/null: discard body, we only need status + headers; -m 10: cap total time so a
# hung origin can't hang the monitor forever; --fail-with-body not used — we need to
# read headers/status even on 4xx/5xx, so no -f. %{time_appconnect} is the TLS-handshake
# completion time: nonzero means the edge itself answered and completed TLS, zero means
# we never got that far (DNS/connect failure).
response="$(curl -sS -D - -o /dev/null -m 10 \
  -w 'HTTP_STATUS:%{http_code} TLS_OK:%{time_appconnect}\n' "$url" 2>&1)"
curl_exit=$?

if [ "$curl_exit" -ne 0 ]; then
  # curl 28 = operation timed out. If TLS already completed (time_appconnect > 0), the
  # edge itself is up and it is the origin behind it that never answered — this is the
  # ۱۴۰۵/۰۷/۱۸ incident shape from PVE1_DEPLOY.md §۱۰ ("۵۰۲ داد، بعد hang شد"): a
  # connection that hangs instead of cleanly returning 502 is still "origin down", not
  # "unreachable". Only report exit 3 (unreachable/DNS) when the edge itself was never
  # reached at all.
  tls_ok="$(printf '%s\n' "$response" | grep -o 'TLS_OK:[0-9.]*' | tail -1 | cut -d: -f2)"
  if [ "$curl_exit" -eq 28 ] && [ -n "$tls_ok" ] && [ "$tls_ok" != "0.000000" ]; then
    echo "edge=up(tls-ok,no-response) origin=down(timeout) host=${host} curl_exit=${curl_exit}"
    exit 1
  fi
  echo "UNREACHABLE host=${host} curl_exit=${curl_exit}"
  exit 3
fi

status="$(printf '%s\n' "$response" | grep -o 'HTTP_STATUS:[0-9]*' | tail -1 | cut -d: -f2)"
server_header="$(printf '%s\n' "$response" | grep -i '^server:' | tail -1 | tr -d '\r' | sed 's/^[Ss]erver: *//')"
turbo_header="$(printf '%s\n' "$response" | grep -i '^x-turbo-charged-by:' | tail -1 | tr -d '\r' | sed 's/^[^:]*: *//')"
cache_header="$(printf '%s\n' "$response" | grep -i '^x-cache:' | tail -1 | tr -d '\r' | sed 's/^[^:]*: *//')"

if [ -z "$status" ]; then
  echo "UNREACHABLE host=${host} reason=no-http-status"
  exit 3
fi

case "$status" in
  404)
    if [ -n "$turbo_header" ]; then
      echo "edge=up(404,x-turbo-charged-by=${turbo_header}) origin=no-vhost host=${host}"
      exit 2
    fi
    echo "edge=up(404) origin=unknown host=${host} (no x-turbo-charged-by header — does not match the known no-vhost signature)"
    exit 2
    ;;
  502)
    echo "edge=up(502,server=${server_header:-unknown}) origin=down host=${host}"
    exit 1
    ;;
  200)
    echo "edge=up(200) origin=up host=${host} x-cache=${cache_header:-absent}"
    exit 0
    ;;
  *)
    echo "edge=up(${status}) origin=unknown host=${host} server=${server_header:-unknown} (unclassified status, see PVE1_DEPLOY.md §۷)"
    exit 1
    ;;
esac
