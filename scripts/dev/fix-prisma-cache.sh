#!/usr/bin/env bash
# fix-prisma-cache.sh
# اسکریپت رفع مشکل Prisma cache و Turbopack در محیط‌های dev و production

set -e

# رنگ‌ها برای خروجی
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# تابع نمایش پیام
log_info() {
    echo -e "${BLUE}ℹ️  $1${NC}"
}

log_success() {
    echo -e "${GREEN}✅ $1${NC}"
}

log_warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

log_error() {
    echo -e "${RED}❌ $1${NC}"
}

# تابع نمایش راهنما
show_help() {
    cat << HELP
استفاده: ./scripts/dev/fix-prisma-cache.sh [OPTIONS]

رفع مشکلات Prisma cache و Turbopack در محیط‌های dev و production

OPTIONS:
    -e, --env ENV          محیط اجرا: dev یا prod (پیش‌فرض: dev)
    -a, --app APP          نام اپلیکیشن: etebar, payroll, ai-print, mizban, aatilis-panel (پیش‌فرض: etebar)
    -s, --skip-generate    از regenerate کردن Prisma client صرف‌نظر شود
    -n, --no-restart       کانتینر را restart نکند
    -h, --help             نمایش این راهنما

مثال‌ها:
    ./scripts/dev/fix-prisma-cache.sh                          # etebar در محیط dev
    ./scripts/dev/fix-prisma-cache.sh -e prod                  # etebar در محیط prod
    ./scripts/dev/fix-prisma-cache.sh -a payroll               # payroll در محیط dev
    ./scripts/dev/fix-prisma-cache.sh -e prod -a ai-print      # ai-print در محیط prod
    ./scripts/dev/fix-prisma-cache.sh -s                       # بدون regenerate
    ./scripts/dev/fix-prisma-cache.sh -n                       # بدون restart

HELP
}

# مقادیر پیش‌فرض
ENV="dev"
APP="etebar"
SKIP_GENERATE=false
NO_RESTART=false

# پردازش آرگومان‌ها
while [[ $# -gt 0 ]]; do
    case $1 in
        -e|--env)
            ENV="$2"
            shift 2
            ;;
        -a|--app)
            APP="$2"
            shift 2
            ;;
        -s|--skip-generate)
            SKIP_GENERATE=true
            shift
            ;;
        -n|--no-restart)
            NO_RESTART=true
            shift
            ;;
        -h|--help)
            show_help
            exit 0
            ;;
        *)
            log_error "آرگومان نامعتبر: $1"
            show_help
            exit 1
            ;;
    esac
done

# تعیین نام کانتینر
CONTAINER_NAME="atlas-${APP}-${ENV}"

log_info "شروع رفع مشکل Prisma cache برای ${APP} در محیط ${ENV}..."

# بررسی وجود کانتینر
if ! docker ps -a --format '{{.Names}}' | grep -q "^${CONTAINER_NAME}$"; then
    log_error "کانتینر ${CONTAINER_NAME} یافت نشد!"
    exit 1
fi

# پاک کردن cache
log_info "پاک کردن .next cache..."
docker exec "${CONTAINER_NAME}" sh -c "cd /app/apps/${APP} && rm -rf .next/dev .next/cache 2>/dev/null || true"
log_success "Cache پاک شد"

# Regenerate Prisma client
if [ "$SKIP_GENERATE" = false ]; then
    log_info "Regenerate کردن Prisma client..."
    docker exec "${CONTAINER_NAME}" sh -c "cd /app && pnpm --filter @atlas/database db:generate:${APP}"
    log_success "Prisma client regenerate شد"
fi

# Restart کانتینر
if [ "$NO_RESTART" = false ]; then
    log_info "Restart کردن کانتینر..."
    docker restart "${CONTAINER_NAME}"
    log_success "کانتینر ${CONTAINER_NAME} restart شد"
    log_info "منتظر بمانید تا سرور بالا بیاید (حدود 10 ثانیه)..."
    sleep 10
    log_success "✨ مشکل برطرف شد! اپلیکیشن آماده است."
else
    log_success "✨ Cache پاک شد. لطفاً کانتینر را به صورت دستی restart کنید."
fi
