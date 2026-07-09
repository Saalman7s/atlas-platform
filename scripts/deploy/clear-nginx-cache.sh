#!/bin/bash
# Clear nginx proxy cache after deployment
# Usage: ./scripts/deploy/clear-nginx-cache.sh

set -e

CACHE_DIR="/www/server/nginx/proxy_cache_dir"

echo "🧹 Clearing nginx proxy cache..."

if [ -d "$CACHE_DIR" ]; then
    sudo rm -rf "${CACHE_DIR:?}"/*
    echo "✅ Cache cleared: $CACHE_DIR"
else
    echo "⚠️  Cache directory not found: $CACHE_DIR"
    exit 1
fi

echo "🔄 Reloading nginx..."
sudo /www/server/nginx/sbin/nginx -s reload || \
sudo systemctl reload nginx || \
sudo service nginx reload

echo "✅ Nginx reloaded successfully"
echo ""
echo "🧹 Clearing Next.js server cache..."
for service in etebar payroll ai-print; do
  if docker ps --format '{{.Names}}' | grep -q "atlas-${service}-prod"; then
    echo "  Clearing ${service}..."
    docker exec "atlas-${service}-prod" sh -c "find /app/apps/${service}/.next/server/app -name '*.html' -o -name '*.rsc' 2>/dev/null | xargs rm -f" 2>/dev/null || true
  fi
done
echo "✅ Next.js cache cleared"
echo ""
echo "📊 Cache status:"
ls -lh "$CACHE_DIR" 2>/dev/null || echo "Cache is empty"

echo ""
echo "🎉 Done! You can now test your deployment:"
echo "   curl -sI https://etebar.tavonigas.ir/login | grep 'HTTP\\|x-nextjs-cache'"
