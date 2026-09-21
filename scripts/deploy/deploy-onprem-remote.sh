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
#   ./scripts/deploy/deploy-onprem-remote.sh bazaar --no-sync   # سورس از قبل رفته
#   ./scripts/deploy/deploy-onprem-remote.sh bazaar --yes

set -euo pipefail

PROJECT_DIR="${ATLAS_DIR:-$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)}"
# ⚠️ ۱۴۰۵/۰۶/۱۲: میزبان جابه‌جا شد. `etebar-onprem` (192.168.100.70) دیگر جواب نمی‌دهد؛
# سرور روی 10.0.1.1 (هاست‌نیم server01-tavonigas) است.
# ⚠️ ۱۴۰۵/۰۶/۳۰: نام `etebar-tavonigas` در `~/.ssh/config` هیچ‌وقت وجود نداشت (alias‌های واقعی
# `tavonigas-remote` و `tavonigas-local` هستند)، پس هر اجرا بی‌صدا روی اولین ssh شکست می‌خورد.
# به‌جای یک نام ثابت، اولین alias قابل‌اتصال انتخاب می‌شود؛ `ATLAS_ONPREM_SSH_HOST` همه را override می‌کند.
SSH_HOST="${ATLAS_ONPREM_SSH_HOST:-}"
if [ -z "$SSH_HOST" ]; then
  for candidate in tavonigas-remote tavonigas-local etebar-tavonigas; do
    if ssh -o BatchMode=yes -o ConnectTimeout=5 "$candidate" true 2>/dev/null; then
      SSH_HOST="$candidate"; break
    fi
  done
  [ -n "$SSH_HOST" ] || {
    echo "❌ هیچ‌کدام از alias‌های ssh سرور تعاونی جواب ندادند (tavonigas-remote / tavonigas-local)."
    echo "   تونل WireGuard را چک کنید یا ATLAS_ONPREM_SSH_HOST را دستی بدهید."
    exit 1
  }
  echo "🔗 میزبان ssh: $SSH_HOST"
fi
REMOTE_DIR="/home/atlas/projects/atlas-platform"

# ایمیج پایه و رجیستری npm، **از دید سرور**: nexus لپ‌تاپ آن‌جا نیست و Docker Hub
# از ایران ۴۰۳ می‌دهد، پس میرر آروان + npmjs مستقیم.
# ⚠️ فایل compose سرور تعاونی همین است، نه `docker-compose.prod.yml`.
# آن اسم در گیت هم وجود دارد ولی محتوایش فرق دارد (نسخهٔ کامل چنداپه، بدون bazaar).
# اسکریپت‌های قدیمی اولی را روی دومی کپی می‌کردند؛ آن کپی با همگام‌سازی سورس از گیت
# رونویسی می‌شد و `up` با «no such service: bazaar» می‌شکست. حالا مستقیم از فایل
# درست استفاده می‌کنیم و آن غیرمستقیم‌سازی حذف شد.
COMPOSE_FILE="docker-compose.etebar-onprem.yml"
REMOTE_BASE_REGISTRY="docker.arvancloud.ir"
REMOTE_NPM_REGISTRY="https://registry.npmjs.org/"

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
  *) echo "❌ سرویس ناشناخته: $SERVICE"; exit 1 ;;
esac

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
  git ls-files -z | rsync -az --files-from=- --from0 --ignore-missing-args ./ "$SSH_HOST:$REMOTE_DIR/"
  echo "✅ سورس همگام شد"
}

preflight() {
  echo ""
  echo "🔍 پیش‌نیازها روی سرور..."
  local avail
  avail=$(ssh "$SSH_HOST" "df -BG --output=avail / | tail -1 | tr -dc '0-9'")
  echo "   فضای دیسک آزاد: ${avail}G"
  if [ "$avail" -lt 15 ]; then
    echo "   ❌ کمتر از ۱۵ گیگ آزاد — build ممکن است دیسک را پر کند و سرویس‌های زنده را بخواباند."
    echo "      روی سرور: docker builder prune -af && docker image prune -f"
    exit 1
  fi
  ssh "$SSH_HOST" "test -f $REMOTE_DIR/.env.production" \
    || { echo "   ❌ .env.production روی سرور نیست"; exit 1; }
  echo "   ✅ .env.production موجود است"

  # ⚠️ پیش از build چنددقیقه‌ای چک می‌کنیم سرویس اصلاً در فایل compose هست — یک بار
  # build کامل شد و بعد `up` با «no such service» شکست.
  if ssh "$SSH_HOST" "cd $REMOTE_DIR && docker compose -f $COMPOSE_FILE --env-file .env.production config --services 2>/dev/null" | grep -qx "$SERVICE"; then
    echo "   ✅ سرویس «$SERVICE» در $COMPOSE_FILE تعریف شده"
  else
    echo "   ❌ سرویس «$SERVICE» در $COMPOSE_FILE سرور نیست"
    exit 1
  fi
}

capture_baseline() {
  BASELINE=$(ssh "$SSH_HOST" '
    for c in atlas-etebar-prod atlas-bazaar-prod atlas-kalapix-prod atlas-kalapix-api-prod atlas-kalapix-worker-prod; do
      printf "%s=%s\n" "$c" "$(docker inspect "$c" --format "{{.State.StartedAt}}" 2>/dev/null || echo none)"
    done')
}

remote_build() {
  echo ""
  echo "📦 build روی سرور (۶ هسته)..."
  # ⚠️ سرویس‌های زنده هم‌زمان روی همین ماشین‌اند؛ build چند دقیقه CPU می‌گیرد.
  ssh "$SSH_HOST" "cd $REMOTE_DIR && \
    docker build -f $DOCKERFILE $BUILD_ARGS \
      --build-arg BASE_IMAGE_REGISTRY=$REMOTE_BASE_REGISTRY \
      --build-arg NPM_REGISTRY=$REMOTE_NPM_REGISTRY \
      -t $IMAGE ."
  echo "✅ ایمیج ساخته شد: $IMAGE"
}

bring_up() {
  echo ""
  echo "🐳 بالا آوردن $SERVICE (scope شده)..."
  ssh "$SSH_HOST" "cd $REMOTE_DIR && \
    docker compose -f $COMPOSE_FILE --env-file .env.production \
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
  ssh "$SSH_HOST" "docker logs atlas-${SERVICE}-prod --tail 20" 2>&1 | tail -20 || true

  echo ""
  echo "— سرویس‌های دیگر ری‌استارت نشده‌اند؟ —"
  local now untouched=1
  now=$(ssh "$SSH_HOST" '
    for c in atlas-etebar-prod atlas-bazaar-prod atlas-kalapix-prod atlas-kalapix-api-prod atlas-kalapix-worker-prod; do
      printf "%s=%s\n" "$c" "$(docker inspect "$c" --format "{{.State.StartedAt}}" 2>/dev/null || echo none)"
    done')
  while IFS= read -r line; do
    local name="${line%%=*}"
    [ "$name" = "atlas-${SERVICE}-prod" ] && continue   # این یکی عمداً ری‌استارت شد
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
  ssh "$SSH_HOST" 'docker ps --format "{{.Names}}\t{{.Status}}" | grep -E "etebar|bazaar|kalapix"'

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
