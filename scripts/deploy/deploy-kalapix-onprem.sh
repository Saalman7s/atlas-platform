#!/bin/bash
# این اسکریپت فقط build + انتقال ایمیج است؛ بکاپ/migrate/health/rollback پشتش
# scripts/deploy/deploy-app.sh است (CORE-M95 کارت ۰۶) — بعد از انتقال با
# `./scripts/deploy/deploy-app.sh kalapix --no-pull` ادامه بده.
# 🔴 هشدار — این اسکریپت روی میزبان تعاونی قدیم (پیش از ۱۴۰۵/۰۷/۰۵) اجرا می‌شود.
# کالاپیکس **اکنون** روی `forge` (VM 210) است. این اسکریپت را **اجرا نکن**.
# مراجع به docs/kalapix/tasks/dev/cards/41.md برای روش درستی deploy.
#
# دیپلوی KalaPix روی سرور on-premise تعاونی (تاوانیگاس).
# روی **لپ‌تاپ** اجرا می‌شود، نه روی سرور.
#
# alias دسترسی: پیش‌فرض tavonigas-remote (از هر شبکه‌ای، از راه تونل وایرگارد).
# در خودِ شبکهٔ تعاونی می‌توانی با SSH_HOST=tavonigas-local اجرا کنی. alias قدیمی
# `etebar-onprem` در ۱۴۰۵/۰۶/۲۲ حذف/تغییر نام داد و دیگر resolve نمی‌شود.
#
# ⚠️ ۱۴۰۵/۰۷/۰۵: `tavonigas-local`/`tavonigas-remote` دیگر به یک ماشین برمتال
# مستقل روی شبکه نمی‌روند. سرور تعاونی روی Proxmox (`pve1`، 192.168.100.10)
# بازچینش شد؛ هر دو alias حالا به LXC 201 `tavoni` (192.168.100.70) می‌روند —
# همان نودی که VM شخصی سعید (`forge`، 192.168.100.71) هم رویش است.
#
# 🔴 مهم‌تر: طبق docs/kalapix/deployment/ONPREM.md («مقصد کالاپیکس عوض شد»)
# کالاپیکس از همان تاریخ دیگر روی این LXC اجرا نمی‌شود — روی `forge` است. این
# اسکریپت هنوز پیش‌فرضش همین LXC تعاونی است (خط SSH_HOST/REMOTE_DIR پایین) و
# هنوز به‌روزرسانی نشده؛ قبل از اجرای واقعی این را با ONPREM.md تطبیق بده — این
# کارت فقط توصیف کامنت را درست کرد، منطق مقصد را عوض نکرد چون مسیر دقیق
# سورس/compose روی forge مستند نیست.
#
# چرا این اسکریپت جدا از deploy-bazaar-onprem.sh است: کالاپیکس سه سرویس دارد
# (داشبورد، API، worker) نه یکی، و ترتیب بالا آوردن مهم است — فقط `kalapix-api`
# مالک `migrate deploy` است و worker با SKIP_MIGRATIONS=true بالا می‌آید تا دو
# کانتینر روی یک دیتابیس رقابت نکنند.
#
# روایت کامل و تصمیم‌های امنیتی: docs/kalapix/deployment/ONPREM.md
#
# 🔴 دو چیزی که این اسکریپت عمداً انجام نمی‌دهد:
#   ۱. داشبورد را روی شبکهٔ محلی باز نمی‌کند (apps/kalapix احراز هویت ندارد)
#   ۲. ENABLE_KALAPIX_WATCHERS را روشن نمی‌کند (دو job زنده روی o2-market.ir)
#
# استفاده:
#   ./scripts/deploy/deploy-kalapix-onprem.sh             # build + انتقال + دیپلوی + تأیید
#   ./scripts/deploy/deploy-kalapix-onprem.sh --no-build  # ایمیج‌های محلی موجود
#   ./scripts/deploy/deploy-kalapix-onprem.sh --yes       # بدون پرسش

set -euo pipefail

PROJECT_DIR="${ATLAS_DIR:-$HOME/projects/atlas-platform}"
SSH_HOST="${SSH_HOST:-tavonigas-remote}"
REMOTE_DIR="/home/atlas/projects/atlas-platform"
SERVICES=(kalapix-api kalapix-worker kalapix)
IMAGES=(atlas/kalapix:local atlas/kalapix-api:local atlas/kalapix-worker:local)

DO_BUILD=1
ASSUME_YES=0
for arg in "$@"; do
  case "$arg" in
    --no-build) DO_BUILD=0 ;;
    --yes|-y)   ASSUME_YES=1 ;;
    -h|--help)  grep -E '^#( |$)' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
    *) echo "❌ گزینهٔ ناشناخته: $arg"; exit 1 ;;
  esac
done

cd "$PROJECT_DIR"

echo "🚀 دیپلوی KalaPix — $SSH_HOST"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

build_images() {
  echo ""
  echo "🧹 بررسی فضای دیسک (build ورکر با مرورگرها کش را بزرگ می‌کند)..."
  local avail
  avail=$(df -BG --output=avail / | tail -1 | tr -dc '0-9')
  echo "   فضای آزاد: ${avail}G"
  if [ "$avail" -lt 25 ]; then
    echo "   ⚠️ کمتر از ۲۵ گیگ آزاد است. کش build داکر پاک می‌شود (به ایمیج‌ها و volumeها دست نمی‌خورد):"
    docker builder prune -af >/dev/null
    echo "   فضای آزاد پس از پاک‌سازی: $(df -BG --output=avail / | tail -1 | tr -dc '0-9')G"
  fi

  # ایمیج پایهٔ Playwright از ایران اغلب رد می‌شود؛ جدا کشیدنش خطا را خواناتر می‌کند
  if ! docker image inspect mcr.microsoft.com/playwright:v1.49.0-noble >/dev/null 2>&1; then
    echo ""
    echo "📥 ایمیج پایهٔ Playwright محلی نیست — کشیدنش..."
    if ! docker pull mcr.microsoft.com/playwright:v1.49.0-noble; then
      echo "❌ ایمیج پایهٔ Playwright دریافت نشد (بدون DNS resolver مناسب از ایران دسترسی محدود است)."
      echo "   اگر DNS resolver (مثلاً 178.22.122.101 یا 185.51.200.1) تنظیم است دوباره تلاش کنید،"
      echo "   یا اینترنت پایدار شد، یا ایمیج را از جای دیگری بیاورید."
      exit 1
    fi
  fi

  echo ""
  echo "📦 build داشبورد..."
  docker build -f docker/prod/Dockerfile --build-arg APP_NAME=kalapix -t atlas/kalapix:local .

  echo ""
  echo "📦 build API..."
  docker build -f docker/prod/Dockerfile.api \
    --build-arg SERVICE_NAME=kalapix-api --build-arg PRISMA_APP=kalapix \
    --build-arg SERVICE_PORT=4020 --build-arg SERVICE_HEALTH_PATH=/health \
    -t atlas/kalapix-api:local .

  echo ""
  echo "📦 build worker..."
  docker build -f docker/prod/Dockerfile.kalapix-worker \
    --build-arg SERVICE_NAME=kalapix-worker --build-arg PRISMA_APP=kalapix \
    -t atlas/kalapix-worker:local .
}

# ⚠️ درس پنج دور شکست‌خوردهٔ ۱۴۰۵/۰۶/۰۹: هر چرخهٔ «build → انتقال ۱ گیگ → کرش» حدود
# ۴۵ دقیقه است، و پنج بار پشت سر هم با یک وابستگی گم‌شدهٔ جدید شکست خورد
# (@atlas/s3، @nestjs/common، @prisma/client-runtime-utils، zod، @atlas/images).
# همهٔ آن‌ها را می‌شد در ۳۰ ثانیه و پیش از انتقال گرفت. حالا می‌گیریم.
smoke_test_worker() {
  echo ""
  echo "🧪 تست محلی ایمیج ورکر پیش از انتقال..."
  if ! docker run --rm --entrypoint sh atlas/kalapix-worker:local -c 'cd /app && node -e "
    const pkgs = [\"@atlas/images\",\"@atlas/crypto\",\"@atlas/scraper\",\"@atlas/s3\",
                  \"@atlas/excel-import\",\"@atlas/persian-text\",\"@atlas/woocommerce\",
                  \"@atlas/jobs\",\"@prisma/kalapix-client\",\"@nestjs/common\",\"zod\",
                  \"@prisma/client-runtime-utils\"];
    let bad=0;
    for (const p of pkgs) { try { require(p) } catch(e) { bad++; console.log(\"❌\", p, e.code||e.name) } }
    if (bad) process.exit(1); else console.log(\"همهٔ ماژول‌ها بار شدند\")
  "'; then
    echo "❌ ایمیج ورکر ماژول‌هایش را بار نمی‌کند — انتقال انجام نشد."
    echo "   package.json سرویس یا پکیج core مربوطه را درست کنید و دوباره build بزنید."
    exit 1
  fi
  echo "✅ تست محلی ورکر پاس شد"
}

transfer_images() {
  for img in "${IMAGES[@]}"; do
    echo ""
    echo "📤 انتقال $img ..."
    docker save "$img" | gzip | ssh "$SSH_HOST" 'gunzip | docker load'

    local remote_id local_id
    remote_id=$(ssh "$SSH_HOST" "docker images -q $img")
    local_id=$(docker images -q "$img")
    if [ -z "$remote_id" ] || [ "$remote_id" != "$local_id" ]; then
      echo "❌ تأیید انتقال شکست خورد ($img: local=$local_id remote=$remote_id)"
      exit 1
    fi
    echo "✅ روی سرور تأیید شد: $img ($remote_id)"
  done
}

capture_baseline() {
  # زمان شروع سرویس‌های زندهٔ موجود، تا بعداً ثابت کنیم ری‌استارت نشده‌اند
  ETEBAR_BASELINE=$(ssh "$SSH_HOST" 'docker inspect atlas-etebar-prod --format "{{.State.StartedAt}}"' 2>/dev/null || echo "")
  BAZAAR_BASELINE=$(ssh "$SSH_HOST" 'docker inspect atlas-bazaar-prod --format "{{.State.StartedAt}}"' 2>/dev/null || echo "")
}

preflight() {
  echo ""
  echo "🔍 پیش‌نیازهای سمت سرور..."
  local missing=0

  if ! ssh "$SSH_HOST" "grep -q '^KALAPIX_DATABASE_URL=' $REMOTE_DIR/.env.production"; then
    echo "   ❌ KALAPIX_DATABASE_URL در .env.production سرور نیست"
    missing=1
  else
    echo "   ✅ متغیرهای KALAPIX_* موجودند"
  fi

  if ssh "$SSH_HOST" "docker exec atlas-postgres-prod psql -U atlas -d postgres -tAc \"SELECT 1 FROM pg_database WHERE datname='kalapix_db'\"" | grep -q 1; then
    echo "   ✅ دیتابیس kalapix_db موجود است"
  else
    echo "   ❌ دیتابیس kalapix_db وجود ندارد. بسازیدش:"
    echo "      ssh $SSH_HOST 'docker exec atlas-postgres-prod psql -U atlas -d postgres -c \"CREATE DATABASE kalapix_db;\"'"
    missing=1
  fi

  # 🔴 محافظ: watcher باید خاموش باشد مگر تصمیم صریح و جدا
  local watchers
  watchers=$(ssh "$SSH_HOST" "grep '^ENABLE_KALAPIX_WATCHERS=' $REMOTE_DIR/.env.production || echo 'ENABLE_KALAPIX_WATCHERS=<missing>'")
  echo "   ℹ️  $watchers"
  if echo "$watchers" | grep -q 'true'; then
    echo "   ⚠️  watcherها روشن‌اند — این دیپلوی دو job زنده روی o2-market.ir را فعال نگه می‌دارد."
    echo "      اگر عمدی نیست، همین حالا متوقف شوید."
  fi

  [ "$missing" -eq 0 ] || { echo "❌ پیش‌نیازها کامل نیست."; exit 1; }
}

sync_files() {
  local ts
  ts=$(date +%Y%m%d_%H%M%S)

  echo ""
  echo "💾 بک‌آپ docker-compose.prod.yml و docker/ روی سرور (برچسب: kalapix-deploy-$ts)..."
  ssh "$SSH_HOST" "cd $REMOTE_DIR && \
    cp docker-compose.prod.yml docker-compose.prod.yml.bak-kalapix-deploy-${ts} && \
    tar -czf docker.dir.bak-kalapix-deploy-${ts}.tar.gz docker/"

  echo "📁 کپی docker-compose.etebar-onprem.yml → docker-compose.prod.yml ..."
  scp docker-compose.etebar-onprem.yml "$SSH_HOST:$REMOTE_DIR/docker-compose.prod.yml"

  echo "📁 همگام‌سازی docker/ ..."
  rsync -az --delete docker/ "$SSH_HOST:$REMOTE_DIR/docker/"
}

bring_up() {
  echo ""
  echo "🐳 بالا آوردن ${SERVICES[*]} (scope شده — etebar و bazaar دست‌نخورده)..."
  # ⚠️ بدون --remove-orphans و همیشه با نام سرویس
  ssh "$SSH_HOST" "cd $REMOTE_DIR && \
    docker compose -f docker-compose.prod.yml --env-file .env.production \
    up -d --no-build ${SERVICES[*]}"
}

verify() {
  echo ""
  echo "🔍 تأیید..."

  echo "— لاگ API (migration باید اجرا شده باشد) —"
  ssh "$SSH_HOST" "docker logs atlas-kalapix-api-prod --tail 25" || true

  echo ""
  echo "— جدول‌های kalapix_db —"
  local tables
  tables=$(ssh "$SSH_HOST" "docker exec atlas-postgres-prod psql -U atlas -d kalapix_db -tAc \"select count(*) from information_schema.tables where table_schema='public'\"" || echo 0)
  echo "  تعداد جدول: $tables"

  echo ""
  local api_code dash_code
  api_code=$(ssh "$SSH_HOST" "curl -s -o /dev/null -w '%{http_code}' --max-time 5 http://127.0.0.1:4020/health" || echo 000)
  dash_code=$(ssh "$SSH_HOST" "curl -s -o /dev/null -w '%{http_code}' --max-time 5 http://127.0.0.1:3018/api/health" || echo 000)
  echo "— سلامت API: $api_code —"
  echo "— سلامت داشبورد: $dash_code —"

  echo ""
  echo "— worker —"
  ssh "$SSH_HOST" "docker logs atlas-kalapix-worker-prod --tail 15" || true

  echo ""
  echo "— سرویس‌های موجود دست‌نخورده‌اند؟ —"
  local etebar_now bazaar_now untouched=1
  etebar_now=$(ssh "$SSH_HOST" 'docker inspect atlas-etebar-prod --format "{{.State.StartedAt}}"' 2>/dev/null || echo "")
  bazaar_now=$(ssh "$SSH_HOST" 'docker inspect atlas-bazaar-prod --format "{{.State.StartedAt}}"' 2>/dev/null || echo "")
  if [ "$etebar_now" = "$ETEBAR_BASELINE" ]; then
    echo "  ✅ atlas-etebar-prod ری‌استارت نشده"
  else
    echo "  ⚠️  atlas-etebar-prod عوض شد! before=$ETEBAR_BASELINE after=$etebar_now"; untouched=0
  fi
  if [ "$bazaar_now" = "$BAZAAR_BASELINE" ]; then
    echo "  ✅ atlas-bazaar-prod ری‌استارت نشده"
  else
    echo "  ⚠️  atlas-bazaar-prod عوض شد! before=$BAZAAR_BASELINE after=$bazaar_now"; untouched=0
  fi

  echo ""
  if [ "$api_code" = "200" ] && [ "$dash_code" = "200" ] && [ "$tables" -gt 10 ] && [ "$untouched" -eq 1 ]; then
    echo "🎉 دیپلوی تأیید شد."
    echo ""
    echo "دسترسی به داشبورد (بدون auth است، پس فقط از راه تونل):"
    echo "  ssh -L 3018:127.0.0.1:3018 $SSH_HOST"
    echo "  سپس: http://localhost:3018"
  else
    echo "❌ چیزی طبق انتظار پیش نرفت — خروجی بالا را بخوانید. «انجام شد» گزارش نکنید."
    exit 1
  fi
}

[ "$DO_BUILD" -eq 1 ] && build_images
smoke_test_worker
preflight
transfer_images
capture_baseline

echo ""
echo "⚠️  در شرف تغییر سرور پروداکشن: بک‌آپ + رونویسی docker-compose.prod.yml و docker/،"
echo "    سپس بالا آوردن ${SERVICES[*]}. سرویس‌های موجود scope نمی‌شوند."
if [ "$ASSUME_YES" -ne 1 ]; then
  read -r -p "ادامه؟ [y/N] " confirm
  [ "$confirm" = "y" ] || [ "$confirm" = "Y" ] || { echo "لغو شد."; exit 1; }
fi

sync_files
bring_up
verify
