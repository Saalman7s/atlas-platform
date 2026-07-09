# AI Print — دستورات سریع

---

## Build & Push

```bash
# فقط ai-print dashboard
bash scripts/deploy/turbo-build.sh ai-print

# فقط api
bash scripts/deploy/turbo-build.sh ai-print-api

# هر دو
bash scripts/deploy/turbo-build.sh ai-print && bash scripts/deploy/turbo-build.sh ai-print-api
```

## Deploy روی سرور

```bash
ssh -p 2488 193.151.145.132 "cd ~/projects/atlas-platform && bash scripts/deploy.sh all"
```

## وضعیت سرویس‌ها

```bash
ssh -p 2488 193.151.145.132 "docker ps --format 'table {{.Names}}\t{{.Status}}' | grep ai-print"
```

## لاگ‌ها

```bash
# API logs
ssh -p 2488 193.151.145.132 "docker logs atlas-ai-print-api-prod --tail 50 -f"

# Dashboard logs
ssh -p 2488 193.151.145.132 "docker logs atlas-ai-print-prod --tail 50 -f"
```

## DB — دستورات مفید

```bash
# اتصال به DB
ssh -p 2488 193.151.145.132 "docker exec -it atlas-postgres-prod psql -U atlas -d aip_db"

# لیست tenant‌ها
docker exec atlas-postgres-prod psql -U atlas -d aip_db -c 'SELECT id, name, slug, "apiToken", "webhookUrl" FROM "Tenant";'

# بروزرسانی webhookUrl
docker exec atlas-postgres-prod psql -U atlas -d aip_db -c \
  "UPDATE \"Tenant\" SET \"webhookUrl\"='https://YOUR-WP/wp-json/aipp/v1/webhook' WHERE slug='default';"
```

## MinIO

```bash
# بررسی buckets
ssh -p 2488 193.151.145.132 "docker exec atlas-minio-prod mc ls local/"

# ایجاد bucket
ssh -p 2488 193.151.145.132 "docker exec atlas-minio-prod mc mb local/aip-assets"
```

## WordPress Plugin (wp-cli)

```bash
# فعال‌سازی plugin
ssh -p 2488 193.151.145.132 \
  "cd /www/wwwroot/chaapica.ir && /www/server/php/83/bin/php /usr/local/bin/wp plugin activate ai-print-platform --allow-root"

# بررسی تنظیمات plugin
ssh -p 2488 193.151.145.132 \
  "cd /www/wwwroot/chaapica.ir && /www/server/php/83/bin/php /usr/local/bin/wp option get aipp_settings --allow-root"
```
