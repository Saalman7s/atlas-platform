#!/bin/sh
# dev-killswitch: استثنای محدود SSH (UID 1000 → یک IP:22) — runtime + persistent
#
# پیش‌فرض dev-killswitch همه‌ی خروجی را می‌بندد و فقط IP های DNS ی شکن را باز می‌گذارد.
# برای سرورهای بیرونی که با SSH مدیریت می‌شوند (نه ترافیک عمومی) یک drop-in جدا با
# همان الگوی gpu1-ssh.conf می‌سازد: ExecStartPost ⇒ بعد از هر restart/بوت هم برمی‌گردد.
# سرویس restart/disable نمی‌شود؛ فقط daemon-reload + درج قاعده در زمان اجرا.
#
# اجرا از dev (root داخل CT لازم است؛ sudo ی کاربر نیست):
#   ssh server01 'pct exec 103 -- bash -s -- 94.183.176.225' < scripts/ops/dev-killswitch-allow-ssh.sh
#   ssh server01 'pct exec 103 -- bash -s -- 94.183.176.225 2222' < scripts/ops/dev-killswitch-allow-ssh.sh
#
# idempotent: اجرای دوباره قاعده‌ی تکراری نمی‌سازد و محتوای drop-in را فقط در صورت تفاوت می‌نویسد.
set -eu

IP=${1:-}
PORT=${2:-22}
DROPIN_DIR=/etc/systemd/system/dev-killswitch.service.d

case "$IP" in
  '') echo "usage: $0 <ipv4> [port]" >&2; exit 2 ;;
  *[!0-9.]*) echo "bad ipv4: $IP" >&2; exit 2 ;;
esac
[ "$(echo "$IP" | awk -F. 'NF==4 && $1<256 && $2<256 && $3<256 && $4<256 {print "ok"}')" = ok ] || {
  echo "bad ipv4: $IP" >&2; exit 2; }
case "$PORT" in *[!0-9]*) echo "bad port: $PORT" >&2; exit 2 ;; esac

TAG="gpu-ssh-$(echo "$IP" | tr . -)"
RULE="meta skuid 1000 ip daddr $IP tcp dport $PORT counter accept"
DROPIN="$DROPIN_DIR/$TAG.conf"

command -v nft >/dev/null || { echo "nft missing" >&2; exit 1; }

# ۱) ماندگاری: همان قالب gpu1-ssh.conf
mkdir -p "$DROPIN_DIR"
WANT="[Service]
ExecStartPost=/usr/sbin/nft insert rule inet devks egress $RULE
"
if [ "$(cat "$DROPIN" 2>/dev/null || true)" != "$WANT" ]; then
  printf '%s' "$WANT" > "$DROPIN"
  chmod 644 "$DROPIN"
  systemctl daemon-reload
  echo "drop-in نوشته شد: $DROPIN"
else
  echo "drop-in از قبل درست است: $DROPIN"
fi

# ۲) زمان اجرا: قبل از قاعده‌ی allow4 (اگر نبود، ابتدای زنجیره)
if nft list chain inet devks egress 2>/dev/null | grep -q "ip daddr $IP tcp dport $PORT "; then
  echo "قاعده‌ی runtime از قبل هست"
else
  H=$(nft -a list chain inet devks egress 2>/dev/null \
        | awk '/@allow4/{for(i=1;i<=NF;i++) if($i=="handle"){print $(i+1); exit}}')
  if [ -n "${H:-}" ]; then
    nft insert rule inet devks egress position "$H" $RULE
  else
    nft insert rule inet devks egress $RULE
  fi
  echo "قاعده‌ی runtime درج شد"
fi

nft list chain inet devks egress | grep "ip daddr $IP tcp dport $PORT "
