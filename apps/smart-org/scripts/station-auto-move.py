#!/usr/bin/env python3
"""station-auto-move.py — SMO-M37 m9.

Ticks the smart-org panel's `POST /api/public/console/auto-move` endpoint.
Run by `deploy/systemd/smart-org-station-auto-move.timer` every 5 minutes —
see `deploy/systemd/README.md` for who installs it and on which host.

Stdlib only, on purpose: this script must run unmodified under
`python3 -I` (isolated mode — no site-packages, no script-relative
imports), exactly like a systemd `ExecStart=` or any other hardened
invocation would run it.

Env (from `/etc/atlas/smart-org-automove.env`, CORE's file, not this repo):
    SMART_ORG_AUTOMOVE_URL    full URL of the POST endpoint, e.g.
                              http://127.0.0.1:3019/api/public/console/auto-move
    SMART_ORG_AUTOMOVE_TOKEN  bearer token — must equal the panel's own
                              SMART_ORG_AUTOMOVE_TOKEN (>=32 chars, or the
                              route answers 404)

No retry loop and no sleep here, deliberately: the systemd *timer* is the
retry mechanism (every 5 minutes, `Persistent=false`). A script-level retry
loop would duplicate that and could race a slow request against the next
tick.
"""

import json
import os
import sys
import urllib.error
import urllib.request

TIMEOUT_SECONDS = 30


def main() -> int:
    url = os.environ.get("SMART_ORG_AUTOMOVE_URL", "").strip()
    token = os.environ.get("SMART_ORG_AUTOMOVE_TOKEN", "").strip()

    if not url or not token:
        print("station-auto-move: SMART_ORG_AUTOMOVE_URL/SMART_ORG_AUTOMOVE_TOKEN not set — skipping tick")
        return 1

    request = urllib.request.Request(
        url,
        method="POST",
        data=b"{}",
        headers={
            "Authorization": f"Bearer {token}",
            "Content-Type": "application/json",
        },
    )

    try:
        with urllib.request.urlopen(request, timeout=TIMEOUT_SECONDS) as response:
            status = response.status
            raw_body = response.read().decode("utf-8", errors="replace")
    except urllib.error.HTTPError as exc:
        status = exc.code
        raw_body = exc.read().decode("utf-8", errors="replace")
    except urllib.error.URLError as exc:
        print(f"station-auto-move: request failed — {exc.reason}")
        return 1

    if status != 200:
        print(f"station-auto-move: HTTP {status} — {raw_body[:300]}")
        return 1

    try:
        body = json.loads(raw_body)
    except json.JSONDecodeError:
        print(f"station-auto-move: HTTP 200 but body is not JSON — {raw_body[:300]}")
        return 1

    enabled = body.get("enabled")
    checked = body.get("checked", 0)
    moved = body.get("moved") or []
    skipped = body.get("skipped") or []
    print(
        f"station-auto-move: enabled={enabled} checked={checked} "
        f"moved={len(moved)} skipped={len(skipped)}"
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
