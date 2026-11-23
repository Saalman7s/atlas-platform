#!/usr/bin/env python3
"""claude-usage-collector.py — SMO-M38 card 1.

Samples the Claude Code 5-hour and weekly usage caps for a fixed set of
local CLI accounts (saeed/zeynali/redman by default) and writes one JSON
snapshot the smart-org panel's `/api/claude-usage` route reads.

Run by `deploy/systemd/smart-org-claude-usage.timer` every 5 minutes —
see `deploy/systemd/README.md` for the install.

Stdlib only, on purpose: this script must run unmodified under
`python3 -I` (isolated mode), exactly like station-auto-move.py.

READ-ONLY on credentials, always: this script opens each account's
`.credentials.json` to read `claudeAiOauth.accessToken` and never writes
to it, never calls anything that would refresh it. Refreshing from here
would race the `claude` CLI's own refresh of the same file.

Accounts (name=configDir), overridable with --accounts or the
SMART_ORG_CLAUDE_USAGE_ACCOUNTS env var (same "name=dir,name=dir" form):
    saeed=gapcode:/home/saeed/.gapcode   (۱۴۰۵/۰۸/۲۳، SMO-M66 — see below)
    zeynali=/home/saeed/.claude-zeynali
    redman=/home/saeed/.claude-redman

Output path — --output or SMART_ORG_CLAUDE_USAGE_OUTPUT env var, default
/tmp/smart-org-claude-usage.json:

    This is deliberately OUTSIDE /home/saeed. The smart-org panel's own
    dev process (`smart-org-panel.service`, CORE-M28) runs as a different
    OS user, `svc-smart-org`, whose HOME is /srv/smart-org — and
    /home/saeed is mode 0700, so NOTHING under it (no matter the
    subdirectory's own permissions) is readable by that user. A file
    under ~/.local/state (the convention used elsewhere in this repo for
    collector output, e.g. aatilis_ops's base-budget.log) would silently
    never be visible to the one process that actually needs to read it.
    /tmp is the simplest path both accounts can reach without any sudo
    or directory-ACL setup; the file is chmod 644 explicitly below since
    NamedTemporaryFile defaults to 0600. Override the env var if CORE
    sets up a better-owned shared directory later.

A `gapcode:<GAPCODE_HOME>` config dir means the station runs on GapCode
(SMO-M66): its 5-hour/weekly windows come from GapCode's own local
app-server daemon (`account/rateLimits/read` over the daemon's unix
socket, the same call the GapCode TUI makes) instead of Anthropic's
OAuth usage endpoint. Same row shape, so the panel needs no change.

No retry loop and no sleep here, deliberately: the systemd *timer* is the
retry mechanism (every 5 minutes). A per-account HTTP failure (expired
token, network blip, non-200) is recorded as that account's own `error`
and the script still writes the file and exits 0 — one account being
down is an expected, steady-state condition here (e.g. a token expired
between CLI refreshes), not a collector bug worth paging on.
"""

import base64
import json
import os
import socket
import struct
import sys
import tempfile
import time
import urllib.error
import urllib.request
from datetime import datetime, timezone

TIMEOUT_SECONDS = 15
USAGE_URL = "https://api.anthropic.com/api/oauth/usage"
USER_AGENT = "claude-code/2.1.319"
ANTHROPIC_BETA = "oauth-2025-04-20"

DEFAULT_ACCOUNTS = {
    "saeed": "gapcode:/home/saeed/.gapcode",
    "zeynali": "/home/saeed/.claude-zeynali",
    "redman": "/home/saeed/.claude-redman",
}
DEFAULT_OUTPUT = "/tmp/smart-org-claude-usage.json"


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def parse_accounts(raw: str) -> dict[str, str]:
    accounts: dict[str, str] = {}
    for part in raw.split(","):
        part = part.strip()
        if not part:
            continue
        name, _, config_dir = part.partition("=")
        name = name.strip()
        config_dir = config_dir.strip()
        if name and config_dir:
            accounts[name] = config_dir
    return accounts


def load_args(argv: list[str]) -> tuple[dict[str, str], str]:
    accounts_raw = os.environ.get("SMART_ORG_CLAUDE_USAGE_ACCOUNTS", "").strip()
    output = os.environ.get("SMART_ORG_CLAUDE_USAGE_OUTPUT", "").strip() or DEFAULT_OUTPUT

    i = 0
    while i < len(argv):
        if argv[i] == "--accounts" and i + 1 < len(argv):
            accounts_raw = argv[i + 1]
            i += 2
        elif argv[i] == "--output" and i + 1 < len(argv):
            output = argv[i + 1]
            i += 2
        else:
            i += 1

    accounts = parse_accounts(accounts_raw) if accounts_raw else dict(DEFAULT_ACCOUNTS)
    return accounts, output


def load_previous(output_path: str) -> dict[str, dict]:
    """Keep the last good sample per account across a restart — the UI
    rule (card) is to show stale data with its real fetchedAt, not to
    blank the card the moment one tick fails."""
    try:
        with open(output_path, "r", encoding="utf-8") as f:
            data = json.load(f)
    except (OSError, json.JSONDecodeError):
        return {}
    out: dict[str, dict] = {}
    for row in data.get("accounts", []):
        name = row.get("account")
        if isinstance(name, str):
            out[name] = row
    return out


def read_access_token(config_dir: str) -> tuple[str, str, int]:
    """Returns (accessToken, subscriptionType, expiresAtMs). Raises on
    any problem reading/parsing the credentials file — caller turns that
    into this account's `error`."""
    creds_path = os.path.join(config_dir, ".credentials.json")
    with open(creds_path, "r", encoding="utf-8") as f:
        creds = json.load(f)
    oauth = creds.get("claudeAiOauth") or {}
    token = oauth.get("accessToken")
    if not token:
        raise ValueError("claudeAiOauth.accessToken not found")
    subscription_type = oauth.get("subscriptionType")
    expires_at = oauth.get("expiresAt")
    if not isinstance(expires_at, (int, float)):
        raise ValueError("claudeAiOauth.expiresAt missing/invalid")
    return token, subscription_type, int(expires_at)


def fetch_usage(token: str) -> dict:
    request = urllib.request.Request(
        USAGE_URL,
        headers={
            "Authorization": f"Bearer {token}",
            "anthropic-beta": ANTHROPIC_BETA,
            "User-Agent": USER_AGENT,
        },
    )
    with urllib.request.urlopen(request, timeout=TIMEOUT_SECONDS) as response:
        if response.status != 200:
            raise RuntimeError(f"HTTP {response.status}")
        return json.loads(response.read().decode("utf-8"))


def window(body: dict, key: str) -> dict | None:
    raw = body.get(key)
    if not isinstance(raw, dict):
        return None
    utilization = raw.get("utilization")
    resets_at = raw.get("resets_at")
    # `resets_at` is null while no window is running (e.g. an idle account's
    # 5-hour session: utilization 0, resets_at null) — still a valid sample.
    if not isinstance(utilization, (int, float)):
        return None
    if resets_at is not None and not isinstance(resets_at, str):
        return None
    return {"utilization": utilization, "resets_at": resets_at}


def _ws_frame(obj: dict) -> bytes:
    data = json.dumps(obj).encode()
    n = len(data)
    head = bytes([0x81]) + (bytes([0x80 | n]) if n < 126 else bytes([0x80 | 126]) + struct.pack(">H", n))
    mask = os.urandom(4)
    return head + mask + bytes(b ^ mask[i % 4] for i, b in enumerate(data))


def fetch_gapcode_rate_limits(gapcode_home: str) -> dict:
    """`account/rateLimits/read` from the running GapCode daemon. Raises on any failure."""
    sock_path = os.path.join(gapcode_home, "app-server-control", "app-server-control.sock")
    s = socket.socket(socket.AF_UNIX)
    s.settimeout(TIMEOUT_SECONDS)
    try:
        s.connect(sock_path)
        key = base64.b64encode(os.urandom(16)).decode()
        s.sendall((f"GET / HTTP/1.1\r\nHost: localhost\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n"
                   f"Sec-WebSocket-Key: {key}\r\nSec-WebSocket-Version: 13\r\n\r\n").encode())
        buf = b""
        while b"\r\n\r\n" not in buf:
            chunk = s.recv(4096)
            if not chunk:
                raise RuntimeError("daemon closed during handshake")
            buf += chunk
        if b" 101 " not in buf.split(b"\r\n", 1)[0]:
            raise RuntimeError("daemon refused websocket upgrade")
        buf = buf.split(b"\r\n\r\n", 1)[1]

        def read(n: int) -> bytes:
            nonlocal buf
            while len(buf) < n:
                chunk = s.recv(65536)
                if not chunk:
                    raise RuntimeError("daemon closed the connection")
                buf += chunk
            out, buf = buf[:n], buf[n:]
            return out

        def recv() -> dict:
            message = b""
            while True:
                b0, b1 = read(2)
                n = b1 & 0x7F
                if n == 126:
                    n = struct.unpack(">H", read(2))[0]
                elif n == 127:
                    n = struct.unpack(">Q", read(8))[0]
                payload = read(n)
                if b0 & 0x0F == 0x8:
                    raise RuntimeError("daemon closed the websocket")
                if b0 & 0x0F == 0x9:
                    continue
                message += payload
                if b0 & 0x80:
                    return json.loads(message)

        def call(rid: int, method: str, params) -> dict:
            s.sendall(_ws_frame({"id": rid, "method": method, "params": params}))
            while True:
                m = recv()
                if m.get("id") == rid and "method" not in m:
                    if "error" in m:
                        raise RuntimeError(f"{method}: {m['error'].get('message')}")
                    return m.get("result") or {}

        call(1, "initialize", {"clientInfo": {"name": "smart-org-usage", "version": "1"}})
        s.sendall(_ws_frame({"method": "initialized", "params": None}))
        return call(2, "account/rateLimits/read", None).get("rateLimits") or {}
    finally:
        s.close()


def gapcode_window(raw: dict | None) -> dict | None:
    if not isinstance(raw, dict) or not isinstance(raw.get("usedPercent"), (int, float)):
        return None
    resets = raw.get("resetsAt")
    return {
        "utilization": float(raw["usedPercent"]),
        "resets_at": datetime.fromtimestamp(resets, timezone.utc).isoformat() if isinstance(resets, (int, float)) else None,
    }


def sample_gapcode_account(row: dict, gapcode_home: str) -> dict:
    try:
        limits = fetch_gapcode_rate_limits(gapcode_home)
    except (OSError, RuntimeError, ValueError) as exc:
        row["error"] = f"gapcode daemon: {exc}"
        row["errorKind"] = "http"
        return row
    five_hour = gapcode_window(limits.get("primary"))
    seven_day = gapcode_window(limits.get("secondary"))
    if five_hour is None or seven_day is None:
        row["error"] = "gapcode response missing primary/secondary window"
        return row
    row.update(ok=True, error=None, errorKind=None, fetchedAt=now_iso(), five_hour=five_hour, seven_day=seven_day,
               subscriptionType=f"gapcode {limits.get('planType') or ''}".strip())
    return row


def sample_account(name: str, config_dir: str, previous: dict | None) -> dict:
    prev_five_hour = (previous or {}).get("five_hour")
    prev_seven_day = (previous or {}).get("seven_day")
    prev_fetched_at = (previous or {}).get("fetchedAt")

    row = {
        "account": name,
        "configDir": config_dir,
        "subscriptionType": (previous or {}).get("subscriptionType"),
        "ok": False,
        "error": None,
        "errorKind": None,
        "fetchedAt": prev_fetched_at,
        "five_hour": prev_five_hour,
        "seven_day": prev_seven_day,
    }

    if config_dir.startswith("gapcode:"):
        return sample_gapcode_account(row, config_dir[len("gapcode:"):])

    try:
        token, subscription_type, expires_at_ms = read_access_token(config_dir)
    except (OSError, ValueError, json.JSONDecodeError) as exc:
        row["error"] = f"credentials unreadable: {exc}"
        row["errorKind"] = "login_expired"
        return row

    row["subscriptionType"] = subscription_type

    if expires_at_ms < int(time.time() * 1000):
        row["error"] = "access token expired (not refreshed by this collector — read-only)"
        row["errorKind"] = "login_expired"
        return row

    try:
        body = fetch_usage(token)
    except urllib.error.HTTPError as exc:
        row["error"] = f"HTTP {exc.code}"
        row["errorKind"] = "login_expired" if exc.code in (401, 403) else "http"
        return row
    except (urllib.error.URLError, TimeoutError) as exc:
        row["error"] = f"request failed: {exc}"
        return row
    except json.JSONDecodeError as exc:
        row["error"] = f"bad JSON response: {exc}"
        return row

    five_hour = window(body, "five_hour")
    seven_day = window(body, "seven_day")
    if five_hour is None or seven_day is None:
        row["error"] = "response missing five_hour/seven_day"
        return row

    row["ok"] = True
    row["error"] = None
    row["errorKind"] = None
    row["fetchedAt"] = now_iso()
    row["five_hour"] = five_hour
    row["seven_day"] = seven_day
    return row


def write_atomic(output_path: str, payload: dict) -> None:
    out_dir = os.path.dirname(output_path) or "."
    fd, tmp_path = tempfile.mkstemp(prefix=".claude-usage-", dir=out_dir)
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as f:
            json.dump(payload, f, ensure_ascii=False, indent=2)
            f.write("\n")
        os.chmod(tmp_path, 0o644)
        os.replace(tmp_path, output_path)
    except BaseException:
        try:
            os.unlink(tmp_path)
        except OSError:
            pass
        raise


def main(argv: list[str]) -> int:
    accounts, output_path = load_args(argv)
    if not accounts:
        print("claude-usage-collector: no accounts configured — nothing to do")
        return 1

    previous = load_previous(output_path)

    rows = []
    for name, config_dir in accounts.items():
        row = sample_account(name, config_dir, previous.get(name))
        status = "ok" if row["ok"] else f"ERROR ({row['error']})"
        print(f"claude-usage-collector: {name} ({config_dir}) — {status}")
        rows.append(row)

    payload = {"generatedAt": now_iso(), "accounts": rows}

    try:
        write_atomic(output_path, payload)
    except OSError as exc:
        print(f"claude-usage-collector: failed to write {output_path} — {exc}")
        return 1

    print(f"claude-usage-collector: wrote {output_path}")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
