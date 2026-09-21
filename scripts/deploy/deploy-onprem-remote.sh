#!/bin/bash
# دیپلوی روی سرور تعاونی با **build روی خود سرور** — نه انتقال ایمیج.
#
# چرا این روش:
#   لینک شبکه به سرور حدود ۶ مگابایت بر ثانیه است (اندازه‌گیری‌شده). با روش قدیمی
#   (`docker save | ssh | docker load`) هر دیپلوی یعنی فرستادن ۲۰۰ مگ تا ۱ گیگ ایمیج
#   فشرده — ۵ تا ۲۵ دقیقه، هر بار، حتی برای تغییر یک خط کد.
#
#   این‌جا فقط **سورس** می‌رود و rsync افزایشی است: بار اول حدود ۵۰۰ مگ، دفعات بعد
#   چند ده کیلوبایت. build روی سرور انجام می‌شود که ۶ هسته و اینترنت مستقیم دارد.
#
# 🔴 قواعد ایمنی که این اسکریپت رعایت می‌کند:
#   • هرگز `--delete` به ریشهٔ پروژه — `.env.production` و بک‌آپ‌هایش فقط آن‌جا
#     زندگی می‌کنند و در مخزن نیستند. یک بار همین اشتباه اعتبارنامه‌های پیامک
#     etebar را پاک کرد.
#   • فقط فایل‌های تحت گیت منتقل می‌شوند (`git ls-files`) — نه node_modules، نه
#     .buildcache (که یک بار ۳.۷ گیگ بی‌فایده روی سرور نشست)، نه docs.
#   • پیش از build فضای دیسک چک می‌شود و بعدش کش build پاک می‌شود؛ سرور فقط ~۵۰ گیگ
#     آزاد دارد و اگر پر شود etebar می‌خوابد.
#   • bring-up همیشه scope شده به سرویس خواسته‌شده — بدون `--remove-orphans`.
#   • در پایان ثابت می‌شود سرویس‌های دیگر ری‌استارت نشده‌اند.
#
# استفاده:
#   ./scripts/deploy/deploy-onprem-remote.sh bazaar
#   ./scripts/deploy/deploy-onprem-remote.sh kalapix-api
#   ./scripts/deploy/deploy-onprem-remote.sh vakil-yar            # مقصد pve1
#   ./scripts/deploy/deploy-onprem-remote.sh bazaar --no-sync   # سورس از قبل رفته
#   ./scripts/deploy/deploy-onprem-remote.sh bazaar --yes

set -euo pipefail

PROJECT_DIR="${ATLAS_DIR:-$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)}"
# ── پیش‌فرض‌های مقصد: سرور تعاونی ────────────────────────────────────────
# هر سرویس پایین‌تر می‌تواند این‌ها را عوض کند (پروفایل مقصد). تا ۱۴۰۵/۰۶/۳۰ این
# مقادیر ثابت و هاردکد بودند و همین باعث شد `vakil-yar` روی `pve1` نتواند از این
# اسکریپت استفاده کند و ایمیجش روی لپ‌تاپ ساخته و پوش شود — خلاف قاعده‌ی پروژه.
#
# ⚠️ ۱۴۰۵/۰۶/۱۲: میزبان تعاونی جابه‌جا شد. `etebar-onprem` (192.168.100.70) دیگر جواب
# نمی‌دهد؛ سرور روی 10.0.1.1 (هاست‌نیم server01-tavonigas) است.
# ⚠️ ۱۴۰۵/۰۶/۳۰: نام `etebar-tavonigas` در `~/.ssh/config` هیچ‌وقت وجود نداشت (alias‌های
# واقعی `tavonigas-remote` و `tavonigas-local` هستند)، پس هر اجرا بی‌صدا روی اولین ssh
# شکست می‌خورد. به‌جای یک نام ثابت، اولین alias قابل‌اتصال انتخاب می‌شود.
SSH_CANDIDATES="tavonigas-remote tavonigas-local etebar-tavonigas"

# دایرکتوری سورس (build) و دایرکتوری compose می‌توانند یکی نباشند — روی `pve1`
# عمداً جدایند، توضیح در پروفایل `vakil-yar`.
REMOTE_DIR="/home/atlas/projects/atlas-platform"
COMPOSE_DIR=""            # خالی یعنی همان REMOTE_DIR
# ⚠️ فایل compose سرور تعاونی همین است، نه `docker-compose.prod.yml`.
# آن اسم در گیت هم وجود دارد ولی محتوایش فرق دارد (نسخهٔ کامل چنداپه، بدون bazaar).
# اسکریپت‌های قدیمی اولی را روی دومی کپی می‌کردند؛ آن کپی با همگام‌سازی سورس از گیت
# رونویسی می‌شد و `up` با «no such service: bazaar» می‌شکست. حالا مستقیم از فایل
# درست استفاده می‌کنیم و آن غیرمستقیم‌سازی حذف شد.
COMPOSE_FILE="docker-compose.etebar-onprem.yml"
SUDO=""                   # اگر فایل compose/env مال root باشد: "sudo -n"
# کانتینرهایی که این دیپلوی **نباید** به آن‌ها دست بزند؛ قبل و بعد مقایسه می‌شوند.
PEER_CONTAINERS="atlas-etebar-prod atlas-bazaar-prod atlas-kalapix-prod atlas-kalapix-api-prod atlas-kalapix-worker-prod"
APP_CONTAINER=""          # خالی یعنی atlas-<service>-prod
PS_FILTER="etebar|bazaar|kalapix"
MIN_DISK_GB=15
MIN_RAM_MB=0              # صفر یعنی چک نشود (سرور تعاونی RAM کافی دارد)

# ایمیج پایه و رجیستری npm، **از دید سرور**: nexus لپ‌تاپ آن‌جا نیست و Docker Hub
# از ایران ۴۰۳ می‌دهد، پس میرر آروان + npmjs مستقیم.
REMOTE_BASE_REGISTRY="docker.arvancloud.ir"
REMOTE_NPM_REGISTRY="https://registry.npmjs.org/"
# خط اول Dockerfile یک frontend از Docker Hub می‌خواهد (`# syntax=docker/dockerfile:…`)
# و آن خط build-arg قبول نمی‌کند. تنها راه رسمی override، همین متغیر خودِ BuildKit است.
# خالی یعنی دست نزن (سرور تعاونی خودش می‌کشدش)؛ روی pve1 لازم است چون Docker Hub از آن
# باکس connection refused می‌دهد — و این دقیقاً چیزی است که اولین build آن‌جا را شکست.
REMOTE_SYNTAX=""

SERVICE=""
DO_SYNC=1
ASSUME_YES=0
for arg in "$@"; do
  case "$arg" in
    --no-sync) DO_SYNC=0 ;;
    --yes|-y)  ASSUME_YES=1 ;;
    -h|--help) grep -E '^#( |$)' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
    -*) echo "❌ گزینهٔ ناشناخته: $arg"; exit 1 ;;
    *) SERVICE="$arg" ;;
  esac
done

[ -n "$SERVICE" ] || { echo "❌ نام سرویس لازم است. مثال: $0 bazaar"; exit 1; }

# نگاشت سرویس → Dockerfile و build-argها
case "$SERVICE" in
  bazaar|etebar|kalapix)
    DOCKERFILE="docker/prod/Dockerfile"
    BUILD_ARGS="--build-arg APP_NAME=$SERVICE"
    IMAGE="atlas/$SERVICE:local" ;;
  kalapix-api)
    DOCKERFILE="docker/prod/Dockerfile.api"
    BUILD_ARGS="--build-arg SERVICE_NAME=kalapix-api --build-arg PRISMA_APP=kalapix --build-arg SERVICE_PORT=4020 --build-arg SERVICE_HEALTH_PATH=/health"
    IMAGE="atlas/kalapix-api:local" ;;
  kalapix-worker)
    # ⚠️ ایمیج پایهٔ Playwright از mcr.microsoft.com می‌آید که سرور به آن دسترسی ندارد.
    echo "❌ kalapix-worker روی سرور build نمی‌شود: ایمیج پایهٔ Playwright"
    echo "   (mcr.microsoft.com) از سرور در دسترس نیست. برای آن از"
    echo "   scripts/deploy/deploy-kalapix-onprem.sh استفاده کنید (build روی لپ‌تاپ)."
    exit 1 ;;
  vakil-yar)
    # مقصد دیگری است: نود `pve1` (کلاستر بنیاد رشد)، نه سرور تعاونی.
    DOCKERFILE="docker/prod/Dockerfile"
    # سقف هیپ: با RAM آزادِ ~۲.۳ گیگ، پیش‌فرض Node (که تا ~۲ گیگ بالا می‌رود) خطرناک است.
    # deb.debian.org از این باکس connection refused می‌دهد. میرر باید هم `/debian` و هم
    # `/debian-security` را تازه نگه دارد: `mirror.iranserver.com` هر دو را می‌دهد ولی
    # Release‌هایش منقضی بودند (bookworm-updates ۱۹۸ روز) و apt ردشان کرد. میرر آروان هر
    # دو را تازه دارد و از قبل هم ایمیج پایه از همان‌جا می‌آید.
    BUILD_ARGS="--build-arg APP_NAME=vakil-yar --build-arg NODE_BUILD_MEMORY_MB=4096 --build-arg APT_MIRROR=http://mirror.arvancloud.ir"
    # باید دقیقاً همان ارجاعی باشد که compose سرور انتظار دارد؛ چون رجیستری روی
    # همان باکس است، `localhost:5000` هیچ پرش شبکه‌ای ندارد و پوش هم لازم نیست.
    IMAGE="localhost:5000/atlas/vakil-yar:latest"
    SSH_CANDIDATES="bonyad-roshd-atlas-remote bonyad-roshd-atlas-local"
    # سورس در خانه‌ی کاربر ssh می‌نشیند، compose در /root — عمداً جدا: rsync سورس
    # روی /root/vekalatkhaneh فایل compose سرور را که با نسخه‌ی گیت فرق دارد
    # (ارجاع localhost:5000، اصلاح mount پستگرس ۱۸) رونویسی می‌کرد.
    REMOTE_DIR="/root/atlas-src"
    COMPOSE_DIR="/root/vekalatkhaneh"
    COMPOSE_FILE="docker-compose.vakilyar-pve1.yml"
    SUDO=""   # کاربر ssh این باکس root است
    APP_CONTAINER="vakalatkhaneh-app"
    # 🔴 این باکس زیرساخت پروژه‌ی دیگری است (مسجد امام حسن/بنیاد رشد). ERPNext و
    # گیتا و رجیستری رویش زنده‌اند و build نباید بخوابانَدشان.
    PEER_CONTAINERS="vakalatkhaneh-db vakalatkhaneh-minio erpnext-personal-backend erpnext-personal-frontend erpnext-personal-db gitea-personal registry"
    PS_FILTER="vakalatkhaneh|erpnext-personal-backend|gitea-personal|registry"
    # ⚠️ تنها گلوگاه واقعی این مقصد: نود ۱۶ گیگ دارد که ۸ گیگش VM شماره ۱۰۱
    # (`ai-node1`) است و swap صفر است. کانتینر ۴ گیگ سهم دارد و ERPNext هم داخل
    # همان است. `next build` این مونوریپو زیر ~۲ گیگ آزاد OOM می‌شود و OOM این‌جا
    # یعنی خوابیدن ERPNext و گیتا. پس پیش از build سخت‌گیرانه چک می‌شود.
    REMOTE_SYNTAX="docker.arvancloud.ir/docker/dockerfile:1.7-labs"
    # npm مستقیم از npmjs: DNS این باکس روی شکن است و مسیر ۱۴۰۵/۰۶/۳۰ درست شد. اگر باز
    # `connection refused` دیدی اول شکن را چک کن، بعد میرر جایگزین
    # (`https://package-mirror.liara.ir/repository/npm/` تست‌شده و کار می‌کند).
    MIN_RAM_MB="${ATLAS_ONPREM_MIN_RAM_MB:-2200}"
    MIN_DISK_GB=12 ;;
  *) echo "❌ سرویس ناشناخته: $SERVICE"; exit 1 ;;
esac

# ── انتخاب میزبان ssh و مشتق‌های مقصد ────────────────────────────────────
# همه‌ی این‌ها با متغیر محیطی قابل override‌اند تا مقصد جدید نیازی به ویرایش
# اسکریپت نداشته باشد.
SSH_HOST="${ATLAS_ONPREM_SSH_HOST:-}"
if [ -z "$SSH_HOST" ]; then
  for candidate in $SSH_CANDIDATES; do
    if ssh -o BatchMode=yes -o ConnectTimeout=5 "$candidate" true 2>/dev/null; then
      SSH_HOST="$candidate"; break
    fi
  done
  [ -n "$SSH_HOST" ] || {
    echo "❌ هیچ‌کدام از alias‌های ssh مقصد جواب ندادند ($SSH_CANDIDATES)."
    echo "   تونل WireGuard را چک کنید یا ATLAS_ONPREM_SSH_HOST را دستی بدهید."
    exit 1
  }
  echo "🔗 میزبان ssh: $SSH_HOST"
fi
REMOTE_DIR="${ATLAS_ONPREM_REMOTE_DIR:-$REMOTE_DIR}"
COMPOSE_FILE="${ATLAS_ONPREM_COMPOSE_FILE:-$COMPOSE_FILE}"
COMPOSE_DIR="${ATLAS_ONPREM_COMPOSE_DIR:-${COMPOSE_DIR:-$REMOTE_DIR}}"
APP_CONTAINER="${APP_CONTAINER:-atlas-${SERVICE}-prod}"

cd "$PROJECT_DIR"

echo "🚀 دیپلوی $SERVICE — build روی $SSH_HOST"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

sync_source() {
  echo ""
  echo "📁 همگام‌سازی سورس (فقط فایل‌های تحت گیت، افزایشی)..."
  # ⚠️ بدون --delete. فایل‌های فقط-سروری (.env.production، بک‌آپ‌ها) باید بمانند.
  # فایل‌های حذف‌شده از گیت روی سرور می‌مانند ولی چون build از فهرست گیت می‌آید
  # بی‌اثرند؛ برای پاک‌سازی واقعی باید دستی و آگاهانه انجام شود.
  # ⚠️ `--ignore-missing-args`: `git ls-files` فایل‌هایی را هم فهرست می‌کند که تحت گیت
  # ثبت شده‌اند ولی در درخت کاری حذف شده‌اند (کار ناتمام نشست‌های دیگر). بدون این فلگ
  # rsync روی اولین موردشان کل انتقال را با کد ۲۳ متوقف می‌کند.
  ssh "$SSH_HOST" "mkdir -p $REMOTE_DIR"
  git ls-files -z | rsync -az --files-from=- --from0 --ignore-missing-args ./ "$SSH_HOST:$REMOTE_DIR/"
  echo "✅ سورس همگام شد"
}

preflight() {
  echo ""
  echo "🔍 پیش‌نیازها روی سرور..."
  local avail
  avail=$(ssh "$SSH_HOST" "df -BG --output=avail / | tail -1 | tr -dc '0-9'")
  echo "   فضای دیسک آزاد: ${avail}G"
  if [ "$avail" -lt "$MIN_DISK_GB" ]; then
    echo "   ❌ کمتر از ${MIN_DISK_GB} گیگ آزاد — build ممکن است دیسک را پر کند و سرویس‌های زنده را بخواباند."
    echo "      روی سرور: docker builder prune -af && docker image prune -f"
    exit 1
  fi
  # RAM: تنها چیزی که روی `pve1` واقعاً build را می‌شکند. OOM آن‌جا فقط build را
  # نمی‌کُشد، kernel هر چیزی را که بزرگ باشد می‌زند — یعنی ERPNext و گیتا.
  if [ "$MIN_RAM_MB" -gt 0 ]; then
    local ram
    ram=$(ssh "$SSH_HOST" "free -m | awk '/^Mem:/{print \$7}'")
    echo "   RAM آزاد: ${ram}M (حداقل لازم: ${MIN_RAM_MB}M)"
    if [ "$ram" -lt "$MIN_RAM_MB" ]; then
      echo "   ❌ RAM کافی نیست. build نصفه‌کاره OOM می‌شود و سرویس‌های هم‌خانه را هم می‌برد."
      echo "      روی نود pve1: VM شماره ۱۰۱ (ai-node1) هشت گیگ گرفته — خاموش/کوچکش کنید"
      echo "      یا با ATLAS_ONPREM_MIN_RAM_MB آگاهانه این محافظ را پایین بیاورید."
      exit 1
    fi
  fi

  ssh "$SSH_HOST" "$SUDO test -f $COMPOSE_DIR/.env.production" \
    || { echo "   ❌ .env.production روی سرور نیست ($COMPOSE_DIR)"; exit 1; }
  echo "   ✅ .env.production موجود است"

  # ⚠️ پیش از build چنددقیقه‌ای چک می‌کنیم سرویس اصلاً در فایل compose هست — یک بار
  # build کامل شد و بعد `up` با «no such service» شکست.
  if ssh "$SSH_HOST" "cd $COMPOSE_DIR && $SUDO docker compose -f $COMPOSE_FILE --env-file .env.production config --services 2>/dev/null" | grep -qx "$SERVICE"; then
    echo "   ✅ سرویس «$SERVICE» در $COMPOSE_FILE تعریف شده"
  else
    echo "   ❌ سرویس «$SERVICE» در $COMPOSE_FILE سرور نیست"
    exit 1
  fi
}

capture_baseline() {
  BASELINE=$(peer_state)
}

# وضعیت کانتینرهای هم‌خانه — قبل و بعد مقایسه می‌شود.
peer_state() {
  ssh "$SSH_HOST" "for c in $PEER_CONTAINERS; do
      printf '%s=%s\n' \"\$c\" \"\$(docker inspect \"\$c\" --format '{{.State.StartedAt}}' 2>/dev/null || echo none)\"
    done"
}

remote_build() {
  echo ""
  echo "📦 build روی سرور..."
  # ⚠️ سرویس‌های زنده هم‌زمان روی همین ماشین‌اند؛ build چند دقیقه CPU می‌گیرد.
  local syntax_arg=""
  [ -n "$REMOTE_SYNTAX" ] && syntax_arg="--build-arg BUILDKIT_SYNTAX=$REMOTE_SYNTAX"
  ssh "$SSH_HOST" "cd $REMOTE_DIR && \
    docker build -f $DOCKERFILE $BUILD_ARGS $syntax_arg \
      --build-arg BASE_IMAGE_REGISTRY=$REMOTE_BASE_REGISTRY \
      --build-arg NPM_REGISTRY=$REMOTE_NPM_REGISTRY \
      -t $IMAGE ."
  echo "✅ ایمیج ساخته شد: $IMAGE"
}

bring_up() {
  echo ""
  echo "🐳 بالا آوردن $SERVICE (scope شده)..."
  ssh "$SSH_HOST" "cd $COMPOSE_DIR && $SUDO docker compose -f $COMPOSE_FILE --env-file .env.production \
    up -d --no-build --force-recreate $SERVICE"
}

# ⚠️ این تابع یک بار اشتباه نوشته شد و خودش build بعدی را شکست: `docker builder
# prune -af` علاوه بر لایه‌های build، **کش mount شدهٔ pnpm store** را هم پاک می‌کند.
# نتیجه: build بعدی «reused 0» شد و مجبور شد هر ۹۳۲ پکیج را دوباره از npmjs بکشد —
# روی لینک کند سرور (۱۵ تا ۲۵ کیلوبایت بر ثانیه) به timeout خورد.
#
# حالا کش build فقط وقتی پاک می‌شود که دیسک واقعاً کم باشد. در حالت عادی فقط
# ایمیج‌های dangling پاک می‌شوند که به هیچ کشی دست نمی‌زنند.
cleanup_cache() {
  echo ""
  echo "🧹 پاک‌سازی سبک (ایمیج‌های بلااستفاده)..."
  ssh "$SSH_HOST" 'docker image prune -f >/dev/null 2>&1 || true'

  local avail
  avail=$(ssh "$SSH_HOST" "df -BG --output=avail / | tail -1 | tr -dc '0-9'")
  if [ "$avail" -lt 20 ]; then
    echo "⚠️  فقط ${avail}G آزاد مانده — کش build هم پاک می‌شود."
    echo "   (build بعدی کندتر خواهد بود چون کش pnpm هم می‌رود)"
    ssh "$SSH_HOST" 'docker builder prune -af >/dev/null 2>&1 || true'
  else
    echo "   ${avail}G آزاد — کش build نگه داشته شد تا build بعدی سریع باشد."
  fi
  ssh "$SSH_HOST" 'df -h / | tail -1'
}

verify() {
  echo ""
  echo "🔍 تأیید..."
  ssh "$SSH_HOST" "docker logs $APP_CONTAINER --tail 20" 2>&1 | tail -20 || true

  echo ""
  echo "— سرویس‌های دیگر ری‌استارت نشده‌اند؟ —"
  local now untouched=1
  now=$(peer_state)
  while IFS= read -r line; do
    local name="${line%%=*}"
    [ "$name" = "$APP_CONTAINER" ] && continue   # این یکی عمداً ری‌استارت شد
    local before after
    before=$(echo "$BASELINE" | grep "^${name}=" | cut -d= -f2-)
    after=$(echo "$now" | grep "^${name}=" | cut -d= -f2-)
    if [ "$before" = "$after" ]; then
      echo "  ✅ $name دست‌نخورده"
    else
      echo "  ⚠️  $name عوض شد! before=$before after=$after"; untouched=0
    fi
  done <<< "$now"

  echo ""
  echo "— وضعیت کانتینرها —"
  ssh "$SSH_HOST" "docker ps --format '{{.Names}}\t{{.Status}}' | grep -E '$PS_FILTER'"

  [ "$untouched" -eq 1 ] || { echo ""; echo "❌ یک سرویس دیگر ری‌استارت شد — بررسی کنید."; exit 1; }
}

echo "  سرویس:    $SERVICE"
echo "  Dockerfile: $DOCKERFILE"
echo "  ایمیج:    $IMAGE"
echo ""
if [ "$ASSUME_YES" -ne 1 ]; then
  read -r -p "ادامه؟ [y/N] " confirm
  [ "$confirm" = "y" ] || [ "$confirm" = "Y" ] || { echo "لغو شد."; exit 1; }
fi

preflight
[ "$DO_SYNC" -eq 1 ] && sync_source
capture_baseline
remote_build
bring_up
cleanup_cache
verify

echo ""
echo "🎉 دیپلوی $SERVICE کامل شد."
