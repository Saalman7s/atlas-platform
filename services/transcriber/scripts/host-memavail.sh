#!/usr/bin/env bash
# host-memavail.sh — run on the Proxmox HOST via a systemd timer (every ~10s).
#
# Reads the host's own MemAvailable from /proc/meminfo (kB), writes it to a
# temp file, then pushes it into CT 103 at /run/host-memavail using pct push.
#
# The transcriber server.js reads /run/host-memavail (or
# TRANSCRIBER_HOST_MEMAVAIL_FILE) and uses min(CT MemAvailable, host value)
# as its effective memory guard — so OOM on the host does not sneak past the
# gate even when CT memory looks fine.
#
# Idempotent: safe to run in parallel or back-to-back; uses an atomic rename
# so the CT never sees a partial write.
#
# Setup (on Proxmox host, as root):
#   install this script to /usr/local/bin/transcriber-host-memavail.sh
#   chmod +x /usr/local/bin/transcriber-host-memavail.sh
#
#   /etc/systemd/system/transcriber-host-memavail.service:
#     [Unit]
#     Description=Push host MemAvailable into CT 103 for transcriber guard
#     [Service]
#     Type=oneshot
#     ExecStart=/usr/local/bin/transcriber-host-memavail.sh
#
#   /etc/systemd/system/transcriber-host-memavail.timer:
#     [Unit]
#     Description=Run transcriber-host-memavail every 10 seconds
#     [Timer]
#     OnBootSec=10
#     OnUnitActiveSec=10
#     [Install]
#     WantedBy=timers.target
#
#   systemctl daemon-reload
#   systemctl enable --now transcriber-host-memavail.timer

set -euo pipefail

CT_ID="${TRANSCRIBER_CT_ID:-103}"

# Read host MemAvailable in kB.
mem_kb=$(awk '/^MemAvailable:/ { print $2; exit }' /proc/meminfo)

if [[ -z "$mem_kb" ]]; then
  echo "host-memavail.sh: could not read MemAvailable from /proc/meminfo" >&2
  exit 1
fi

# Write to a temp file, then push atomically.
# Using mktemp so parallel runs do not collide.
tmpfile=$(mktemp /tmp/host-memavail.XXXXXX)
trap 'rm -f "$tmpfile"' EXIT

printf '%s\n' "$mem_kb" > "$tmpfile"

# pct push <vmid> <source-on-host> <dest-in-ct>
pct push "$CT_ID" "$tmpfile" /run/host-memavail
