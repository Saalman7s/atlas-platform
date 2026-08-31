#!/bin/bash
# نصب «بازار» روی یک ماشین تازه — خودبسنده، فقط Docker لازم دارد.
#
# چرا جدا از deploy-bazaar-onprem.sh: آن اسکریپت مخصوص سرور تعاونی است و فرض
# می‌کند پستگرس/شبکه/فایل compose از قبل آن‌جا هستند و etebar نباید قطع شود. این
# اسکریپت برای فروشگاهی است که هیچ‌کدام را ندارد: پستگرس خودش را می‌آورد، رمزها را
# می‌سازد، migration می‌زند، سازمان و کاربر ادمین را می‌سازد، و رمز را چاپ می‌کند.
#
# دو حالت اجرا:
#   ۱) روی همان ماشین مقصد، وقتی مخزن آن‌جاست:
#        ./scripts/deploy/install-bazaar.sh --build
#   ۲) ایمیج از لپ‌تاپ منتقل شده و فقط بالا آوردن لازم است:
#        ./scripts/deploy/install-bazaar.sh
#
# گزینه‌ها:
#   --build                 ایمیج را همین‌جا build کن (وگرنه ایمیج موجود استفاده می‌شود)
#   --env-file <path>       مسیر فایل env (پیش‌فرض: .env.bazaar)
#   --ip <ip>               IP این ماشین در شبکهٔ محلی — برای NEXTAUTH_URL
#   --port <port>           پورت اپ (پیش‌فرض: 3007)
#   --org-name <name>       نام فروشگاه
#   --org-slug <slug>       اسلاگ لاتین یکتا
#   --admin-email <email>   ایمیل ورود مدیر
#   --no-sponsor            ماژول طرح شرکت پشتیبان و نمایشگاه را خاموش کن
#   --yes                   بدون پرسش
#
# نمونهٔ فروشگاه لوازم‌التحریر (بدون طرح شرکت پشتیبان):
#   ./scripts/deploy/install-bazaar.sh --build --ip 192.168.1.20 \
#       --org-name "لوازم‌التحریر نمونه" --org-slug sample-stationery \
#       --admin-email admin@sample.local --no-sponsor

set -euo pipefail

PROJECT_DIR="${ATLAS_DIR:-$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)}"
COMPOSE_FILE="$PROJECT_DIR/docker-compose.bazaar-standalone.yml"
ENV_FILE="$PROJECT_DIR/.env.bazaar"
IMAGE="atlas/bazaar:local"

DO_BUILD=0
ASSUME_YES=0
LAN_IP=""
APP_PORT="3007"
ORG_NAME="آتیلیس"
ORG_SLUG="aatilis"
ADMIN_EMAIL="admin@bazaar.local"
FEATURE_SPONSOR="1"
FEATURE_EXHIBITION="1"

while [ $# -gt 0 ]; do
  case "$1" in
    --build)        DO_BUILD=1; shift ;;
    --env-file)     ENV_FILE="$2"; shift 2 ;;
    --ip)           LAN_IP="$2"; shift 2 ;;
    --port)         APP_PORT="$2"; shift 2 ;;
    --org-name)     ORG_NAME="$2"; shift 2 ;;
    --org-slug)     ORG_SLUG="$2"; shift 2 ;;
    --admin-email)  ADMIN_EMAIL="$2"; shift 2 ;;
    --no-sponsor)   FEATURE_SPONSOR="0"; FEATURE_EXHIBITION="0"; shift ;;
    --yes|-y)       ASSUME_YES=1; shift ;;
    -h|--help)      grep -E '^#( |$)' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
    *) echo "❌ گزینهٔ ناشناخته: $1"; exit 1 ;;
  esac
done

cd "$PROJECT_DIR"

echo "🏪 نصب بازار"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

# ── پیش‌نیازها ───────────────────────────────────────────────────────────────
command -v docker >/dev/null 2>&1 || { echo "❌ docker نصب نیست."; exit 1; }
docker compose version >/dev/null 2>&1 || { echo "❌ افزونهٔ docker compose در دسترس نیست."; exit 1; }

# ── تشخیص IP شبکهٔ محلی ──────────────────────────────────────────────────────
# ⚠️ تلهٔ شمارهٔ ۱ در docs/bazaar/PROJECT_CONTEXT.md: اگر NEXTAUTH_URL روی localhost
# بماند، ورود از گوشی می‌شکند — NextAuth کاربر را به localhost خودِ گوشی می‌فرستد.
if [ -z "$LAN_IP" ]; then
  LAN_IP=$(ip -4 route get 1.1.1.1 2>/dev/null | awk '{print $7; exit}') || true
  [ -z "$LAN_IP" ] && LAN_IP=$(hostname -I 2>/dev/null | awk '{print $1}') || true
fi
if [ -z "$LAN_IP" ]; then
  echo "❌ IP شبکهٔ محلی پیدا نشد. با --ip <آدرس> صریحاً بدهید."
  exit 1
fi
case "$LAN_IP" in
  127.*|localhost)
    echo "❌ IP تشخیص‌داده‌شده «$LAN_IP» است. با localhost ورود از گوشی کار نمی‌کند."
    echo "   IP واقعی این ماشین در شبکهٔ فروشگاه را با --ip بدهید."
    exit 1 ;;
esac

NEXTAUTH_URL="http://${LAN_IP}:${APP_PORT}"

echo "  فروشگاه:        $ORG_NAME ($ORG_SLUG)"
echo "  آدرس دسترسی:    $NEXTAUTH_URL"
echo "  ایمیل مدیر:     $ADMIN_EMAIL"
echo "  طرح پشتیبان:    $([ "$FEATURE_SPONSOR" = "1" ] && echo روشن || echo خاموش)"
echo "  فایل env:       $ENV_FILE"
echo ""

if [ "$ASSUME_YES" -ne 1 ]; then
  read -r -p "ادامه؟ [y/N] " confirm
  [ "$confirm" = "y" ] || [ "$confirm" = "Y" ] || { echo "لغو شد."; exit 1; }
fi

# ── فایل env ────────────────────────────────────────────────────────────────
# رمزها فقط یک بار ساخته می‌شوند. اجرای دوبارهٔ اسکریپت نباید رمز پستگرس را عوض کند —
# دیتابیس موجود با رمز جدید بالا نمی‌آید و نصب می‌شکند.
if [ -f "$ENV_FILE" ]; then
  echo "ℹ️  فایل env موجود است، دست‌نخورده می‌ماند: $ENV_FILE"
else
  echo "🔐 ساخت رمزهای تصادفی..."
  POSTGRES_PASSWORD=$(openssl rand -hex 24)
  NEXTAUTH_SECRET=$(openssl rand -base64 42 | tr -d '\n')
  umask 077
  cat > "$ENV_FILE" <<EOF
# ساخته‌شده توسط scripts/deploy/install-bazaar.sh — $(date -Is)
# ⚠️ این فایل رمز دارد. کامیتش نکنید و بک‌آپش را جای امن نگه دارید.
POSTGRES_USER=bazaar
POSTGRES_PASSWORD=${POSTGRES_PASSWORD}
POSTGRES_DB=bazaar_db
POSTGRES_HOST_PORT=55432

BAZAAR_IMAGE=${IMAGE}
BAZAAR_PORT=${APP_PORT}
BAZAAR_NEXTAUTH_URL=${NEXTAUTH_URL}
NEXTAUTH_SECRET=${NEXTAUTH_SECRET}

BAZAAR_ORG_NAME=${ORG_NAME}
BAZAAR_ORG_SLUG=${ORG_SLUG}
BAZAAR_ADMIN_EMAIL=${ADMIN_EMAIL}
BAZAAR_ADMIN_NAME=مدیر
BAZAAR_FEATURE_SPONSOR=${FEATURE_SPONSOR}
BAZAAR_FEATURE_EXHIBITION=${FEATURE_EXHIBITION}
BAZAAR_SEED_CATEGORY=عمومی
BAZAAR_SEED_SUPPLIER=تأمین‌کنندهٔ عمومی

# فاز ۱۱ — تا وقتی کارتخوان واقعی تنظیم و تأیید نشده، صفر بماند
BAZAAR_CARD_READER_NETWORK=0
EOF
  echo "✅ ساخته شد: $ENV_FILE"
fi

# ── build ───────────────────────────────────────────────────────────────────
if [ "$DO_BUILD" -eq 1 ]; then
  echo ""
  echo "📦 build ایمیج $IMAGE (طولانی است)..."
  docker build -f docker/prod/Dockerfile --build-arg APP_NAME=bazaar -t "$IMAGE" .
else
  if ! docker image inspect "$IMAGE" >/dev/null 2>&1; then
    echo "❌ ایمیج «$IMAGE» روی این ماشین نیست."
    echo "   یا با --build بسازیدش، یا از لپ‌تاپ منتقلش کنید:"
    echo "     docker save $IMAGE | gzip | ssh <کاربر>@${LAN_IP} 'gunzip | docker load'"
    exit 1
  fi
fi

# ── بالا آوردن ──────────────────────────────────────────────────────────────
echo ""
echo "🐳 بالا آوردن سرویس‌ها..."
docker compose -f "$COMPOSE_FILE" --env-file "$ENV_FILE" up -d --no-build

# entrypoint خودش migrate deploy و seed-prod را می‌زند؛ فقط باید منتظر بمانیم.
echo ""
echo "⏳ انتظار برای سلامت اپ (تا ۱۸۰ ثانیه)..."
for i in $(seq 1 60); do
  code=$(curl -s -o /dev/null -w '%{http_code}' --max-time 3 "http://127.0.0.1:${APP_PORT}/api/health" || echo 000)
  if [ "$code" = "200" ]; then
    echo "✅ اپ بالا آمد (تلاش $i)"
    break
  fi
  sleep 3
  if [ "$i" -eq 60 ]; then
    echo "❌ اپ در ۱۸۰ ثانیه سالم نشد. لاگ:"
    docker compose -f "$COMPOSE_FILE" --env-file "$ENV_FILE" logs --tail 60 bazaar
    exit 1
  fi
done

# ── تأیید واقعی ─────────────────────────────────────────────────────────────
echo ""
echo "🔍 تأیید..."
TABLES=$(docker exec bazaar-postgres psql -U "$(grep '^POSTGRES_USER=' "$ENV_FILE" | cut -d= -f2)" \
  -d "$(grep '^POSTGRES_DB=' "$ENV_FILE" | cut -d= -f2)" -tAc \
  "select count(*) from information_schema.tables where table_schema='public'")
echo "  جدول‌های ساخته‌شده: $TABLES"
if [ "$TABLES" -lt 20 ]; then
  echo "❌ تعداد جدول‌ها کمتر از انتظار است — migration کامل اجرا نشده."
  docker compose -f "$COMPOSE_FILE" --env-file "$ENV_FILE" logs --tail 60 bazaar
  exit 1
fi

LAN_CODE=$(curl -s -o /dev/null -w '%{http_code}' --max-time 5 "http://${LAN_IP}:${APP_PORT}/api/health" || echo 000)
echo "  سلامت از IP شبکهٔ محلی ($LAN_IP): $LAN_CODE"

echo ""
echo "🔑 رمز اولیهٔ مدیر (فقط یک بار در لاگ چاپ می‌شود):"
docker compose -f "$COMPOSE_FILE" --env-file "$ENV_FILE" logs bazaar 2>/dev/null \
  | grep -A6 'SuperAdmin اولیه ساخته شد' || echo "  (ادمین از قبل وجود داشت — رمز عوض نشد)"

echo ""
if [ "$LAN_CODE" = "200" ]; then
  echo "🎉 نصب کامل شد. آدرس: $NEXTAUTH_URL"
  echo ""
  echo "کارهای بعدی:"
  echo "  ۱. وارد شوید و از /profile رمز مدیر را عوض کنید."
  echo "  ۲. در /settings نام، تلفن و آدرس فروشگاه را برای چاپ روی فیش پر کنید."
  echo "  ۳. در /categories دسته‌ها را با درصد تخفیف‌شان بسازید."
  echo "  ۴. در /users برای هر صندوق‌دار یک کاربر با نقش «اپراتور» بسازید."
else
  echo "⚠️  اپ از localhost سالم است ولی از IP شبکهٔ محلی پاسخ ۲۰۰ نداد ($LAN_CODE)."
  echo "   فایروال ماشین را برای پورت $APP_PORT بررسی کنید — بدون این، صندوق‌های دیگر وصل نمی‌شوند."
  exit 1
fi
