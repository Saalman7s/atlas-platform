# AI Print — Production Deploy Checklist

> آخرین بروزرسانی: ۱۴۰۵/۰۴/۱۰ | تأیید شده در تست واقعی

---

## ۱. Build و Push Images

```bash
# از دایرکتوری root پروژه:
bash scripts/build-and-push.sh ai-print
bash scripts/build-and-push.sh ai-print-api
```

> ⚠️ نیاز به `.env.production` با مقدار `AIPRINT_PUBLIC_API_BASE_URL` برای build-arg

---

## ۲. Deploy روی سرور

```bash
# SSH به سرور
ssh -p 2488 193.151.145.132
cd ~/projects/atlas-platform

# Pull آخرین images
bash scripts/deploy.sh pull

# اجرای migrations
bash scripts/deploy.sh migrate

# Restart containers
bash scripts/deploy.sh up
```

یا یک‌جا:
```bash
bash scripts/deploy.sh all
```

---

## ۳. اولین بار (First-time setup)

### ۳.۱ تنظیم webhookUrl در DB
```bash
docker exec atlas-postgres-prod psql -U atlas -d aip_db -c \
  "UPDATE \"Tenant\" SET \"webhookUrl\"='https://YOUR-WP-DOMAIN/wp-json/aipp/v1/webhook' WHERE slug='default';"
```

> chaapica.ir: مقدار `https://chaapica.ir/wp-json/aipp/v1/webhook` ست شده است ✅

### ۳.۲ اجرای Seed (ایجاد کاربر admin)
```bash
# در دایرکتوری local پروژه:
node_modules/.pnpm/node_modules/.bin/esbuild packages/core/database/prisma/ai-print/seed.ts \
  --bundle --platform=node --target=node22 --format=cjs \
  --external:@prisma/ai-print-client \
  --outfile=/tmp/seed-ai-print-bundled.js

scp -P 2488 /tmp/seed-ai-print-bundled.js 193.151.145.132:/tmp/
ssh -p 2488 193.151.145.132 \
  "docker cp /tmp/seed-ai-print-bundled.js atlas-ai-print-api-prod:/app/seed.js && \
   docker exec atlas-ai-print-api-prod node /app/seed.js"
```

### ۳.۳ نصب WordPress Plugin
```bash
# آپلود plugin
scp -P 2488 /path/to/ai-print-wp.tar.gz 193.151.145.132:/tmp/
ssh -p 2488 193.151.145.132 \
  "sudo tar xzf /tmp/ai-print-wp.tar.gz -C /tmp && \
   sudo cp -r /tmp/ai-print-wp/. /www/wwwroot/chaapica.ir/wp-content/plugins/ai-print-platform/ && \
   sudo chown -R www:www /www/wwwroot/chaapica.ir/wp-content/plugins/ai-print-platform/"

# فعال‌سازی با wp-cli
cd /www/wwwroot/chaapica.ir
/www/server/php/83/bin/php /usr/local/bin/wp plugin activate ai-print-platform --allow-root
```

> ⚠️ نکته: برای wp-cli روی این سرور باید `/var/run/mysqld/mysqld.sock` → `/tmp/mysql.sock` symlink باشد.
> اگر وجود ندارد: `sudo mkdir -p /var/run/mysqld && sudo ln -sf /tmp/mysql.sock /var/run/mysqld/mysqld.sock`

### ۳.۴ تنظیم Plugin در WordPress Admin
در `chaapica.ir/wp-admin` → Settings → AI Print Platform:
- **API URL:** `http://127.0.0.1:4010`
- **API Token:** مقدار `AIPRINT_API_TOKEN` از `.env.production`
- **Webhook Secret:** مقدار `AIPRINT_WEBHOOK_SECRET` از `.env.production`

---

## ۴. Health Check

```bash
# API
curl -s http://127.0.0.1:4010/api/v1/health/live
# → {"ok":true,"service":"api","timestamp":"..."}

# Dashboard
curl -o /dev/null -w "%{http_code}" http://127.0.0.1:3014/
# → 307 (redirect به login)

# وضعیت containers
docker ps --format 'table {{.Names}}\t{{.Status}}' | grep ai-print
# → atlas-ai-print-api-prod   Up X hours (healthy)
# → atlas-ai-print-prod       Up X hours (healthy)
```

---

## ۵. Smoke Test (E2E)

```bash
API_BASE=https://api.ai.aatilis.ir TOKEN=YOUR-PROD-TOKEN \
  bash services/ai-print-api/scripts/smoke-e2e.sh
```

| مرحله | Endpoint | نتیجه مورد انتظار |
|-------|----------|-------------------|
| Health | `GET /api/v1/health/live` | `{"ok":true}` |
| Auth | `GET /api/v1/auth/test` | `{"success":true}` |
| Upload | `POST /api/v1/orders/upload` | `{"fileKey":"..."}` |
| Order | `POST /api/v1/orders` | `{"id":"...","status":"PENDING"}` |
| Process | poll status | `PREVIEW_READY` در کمتر از ۳ ثانیه |
| Release | `POST /api/v1/orders/:id/release` | `PRINT_READY` + TIFF URL |
| Webhook | WP callback | ذخیره در WP DB |

---

## ۶. Nginx Config

### `ai.aatilis.ir` (Dashboard — port 3014)
```nginx
server {
    listen 80;
    server_name ai.aatilis.ir;
    location / {
        proxy_pass http://127.0.0.1:3014;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 120s;
    }
}
```

### `api.ai.aatilis.ir` (API — port 4010)
```nginx
server {
    listen 80;
    server_name api.ai.aatilis.ir;
    client_max_body_size 50M;
    location / {
        proxy_pass http://127.0.0.1:4010;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 120s;
    }
}
```

---

## ۷. متغیرهای `.env.production` ضروری

```bash
# AI Print Dashboard
AIPRINT_NEXTAUTH_URL=https://ai.aatilis.ir
AIPRINT_PUBLIC_API_BASE_URL=https://api.ai.aatilis.ir
AI_PRINT_DATABASE_URL=postgresql://...
AIPRINT_DB_NAME=aip_db

# AI Print API
AIPRINT_API_TOKEN=<token قوی>
AIPRINT_WEBHOOK_SECRET=<secret قوی>
AIPRINT_DEFAULT_TENANT_NAME=Default Tenant
AIPRINT_DEFAULT_TENANT_SLUG=default
AIPRINT_MINIO_BUCKET=aip-assets
AIPRINT_AI_PROVIDER_MOCK=false

# AI Providers
OPENAI_API_KEY=...
OPENAI_MODEL=gpt-4o
GAPGPT_API_KEY=...
GEMINI_API_KEY=...
```
