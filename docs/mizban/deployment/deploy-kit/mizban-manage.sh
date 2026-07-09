#!/bin/bash
# Mizban standalone — install / update / reset-password / destroy (Linux)
#
# یک اسکریپت برای همه‌چیز. همیشه از همین پوشه (deploy-kit) اجرا کنید.
#
# Usage:
#   ./mizban-manage.sh                    نصب اولیه (اگر نصب نشده) یا بروزرسانی (اگر نصب شده)
#   ./mizban-manage.sh reset-password [username]   ریست پسورد SuperAdmin (پیش‌فرض: admin)
#   ./mizban-manage.sh destroy            ⚠️ حذف کامل (کانتینرها + تمام داده‌ها)
#   ./mizban-manage.sh logs               نمایش لاگ زنده‌ی اپ
#
# پیش‌نیاز: Docker + Docker Compose نصب و در حال اجرا باشد.

set -e

DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$DIR"

COMPOSE="docker compose -f docker-compose.mizban.yml --env-file .env.mizban"
VOLUME="mizban-standalone_mizban_postgres_data"
ACTION="${1:-install}"

ensure_env() {
  if [ ! -f .env.mizban ]; then
    cp .env.mizban.example .env.mizban
    echo "📝 فایل .env.mizban ساخته شد. لطفاً مقادیر زیر را ویرایش کنید و دوباره اسکریپت را اجرا کنید:"
    echo "   POSTGRES_PASSWORD, NEXTAUTH_SECRET, NEXTAUTH_URL"
    echo "   nano .env.mizban   (یا هر ادیتور دیگر)"
    exit 1
  fi
}

is_installed() {
  [ -n "$(docker volume ls -q --filter "name=^${VOLUME}\$")" ]
}

wait_healthy() {
  echo "⏳ منتظر بالا آمدن سرویس..."
  for _ in $(seq 1 60); do
    STATUS="$(docker inspect --format '{{.State.Health.Status}}' mizban-app 2>/dev/null || echo starting)"
    [ "$STATUS" = "healthy" ] && return 0
    sleep 2
  done
  echo "⚠️  سرویس در زمان انتظار healthy نشد؛ برای بررسی: docker logs mizban-app"
  return 1
}

print_password_if_present() {
  local pw
  pw="$(docker logs mizban-app 2>&1 | grep -A2 '🔑' | grep 'password:' | tail -n1)"
  if [ -n "$pw" ]; then
    echo ""
    echo "═══════════════════════════════════════════════════"
    echo "  🔑 اطلاعات ورود اولیه (همین الان در جای امنی ذخیره کنید):"
    echo "     username: admin"
    echo "     $pw"
    echo "  ⚠️  این پسورد دیگر جایی نمایش داده نمی‌شود مگر با دستور reset-password."
    echo "═══════════════════════════════════════════════════"
    echo ""
  fi
}

do_install_or_update() {
  ensure_env
  if is_installed; then
    echo "🔄 نصب موجود شناسایی شد — در حال بروزرسانی به آخرین نسخه‌ی ایمیج..."
    $COMPOSE pull mizban
    $COMPOSE up -d
    wait_healthy || true
    echo "✅ بروزرسانی انجام شد."
    $COMPOSE ps
  else
    echo "🆕 نصب اولیه شناسایی شد — در حال راه‌اندازی..."
    $COMPOSE pull mizban
    $COMPOSE up -d
    wait_healthy || true
    print_password_if_present
    echo "✅ نصب انجام شد. دسترسی: از مقدار NEXTAUTH_URL در .env.mizban استفاده کنید."
  fi
}

do_reset_password() {
  local username="${2:-admin}"
  if ! docker ps --format '{{.Names}}' | grep -q '^mizban-app$'; then
    echo "❌ کانتینر mizban-app در حال اجرا نیست."
    exit 1
  fi
  docker exec mizban-app node ./prisma/mizban/reset-superadmin-password.js "$username"
}

do_destroy() {
  echo "⚠️  این عملیات کانتینرها را متوقف و تمام داده‌ها (دیتابیس + عکس‌ها + ولوم‌ها) را برای همیشه حذف می‌کند."
  printf "برای تایید عبارت DELETE را تایپ کنید: "
  read -r CONFIRM
  if [ "$CONFIRM" != "DELETE" ]; then
    echo "لغو شد."
    exit 1
  fi
  $COMPOSE down -v
  echo "🗑️  حذف کامل انجام شد."
}

do_logs() {
  docker logs -f mizban-app
}

case "$ACTION" in
  install|update|"") do_install_or_update ;;
  reset-password)     do_reset_password "$@" ;;
  destroy)             do_destroy ;;
  logs)                 do_logs ;;
  *)
    echo "Usage: $0 [install|reset-password [username]|destroy|logs]"
    exit 1
    ;;
esac
