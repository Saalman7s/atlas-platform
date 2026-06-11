# مشکل Chunk Loading 404 در Etebar
# ✅ مشکل Chunk Loading 404 - حل شده

## شرح مشکل
وقتی صفحه `/login` در etebar (و سایر Next.js apps) باز می‌شد، chunk های JS و CSS قدیمی با خطای 404 fail می‌شدند:

```
GET https://etebar.tavonigas.ir/_next/static/chunks/80853bcd6a0e0c8d.js [404]
GET https://etebar.tavonigas.ir/_next/static/chunks/8524167932204364.css [404]
GET https://etebar.tavonigas.ir/_next/static/chunks/12908137c6339ea6.js [404]
GET https://etebar.tavonigas.ir/_next/static/chunks/b96e16965b095752.js [404]
```

## ریشه مشکل

مشکل از **سه لایه cache** بود:

### 1. Nginx Proxy Cache (اصلی‌ترین مشکل)
- مسیر: `/www/server/nginx/proxy_cache_dir/`
- تنظیمات global در `/www/server/nginx/conf/proxy.conf` با `proxy_cache cache_one` برای همه proxy requests
- **علی‌رغم header های `cache-control: no-store`**, nginx همچنان HTML ها را cache می‌کرد
- این باعث می‌شد مرورگرهای مختلف نسخه‌های متفاوت HTML را دریافت کنند

### 2. Next.js Server Cache
- مسیر: `.next/server/app/*.html` و `.next/server/app/*.rsc`
- Next.js صفحات pre-rendered را cache می‌کرد
- Header: `x-nextjs-cache: HIT` نشان‌دهنده استفاده از cache بود

### 3. Browser Cache
- مرورگرهای مختلف (Firefox, Chrome, Chromium) cache behavior متفاوتی داشتند
- بعضی با hard refresh پاک می‌شد، بعضی نمی‌شد

## چرا تشخیص سخت بود؟

1. **Container صحیح بود** - `curl http://localhost:3012/login` از داخل سرور HTML صحیح برمی‌گرداند
2. **Image registry صحیح بود** - Container از آخرین image استفاده می‌کرد
3. **BUILD_ID صحیح بود** - در container و HTML یکسان بود
4. **مشکل فقط از HTTPS بود** - `localhost:3012` درست، `https://etebar.tavonigas.ir` خراب
5. **رفتار inconsistent** - بعضی دستگاه‌ها کار می‌کردند، بعضی نه

این نشان می‌داد که **nginx proxy cache** در حال سرو نسخه‌های مختلف HTML است.

## راه حل نهایی

### گام 1: پاک کردن Nginx Proxy Cache
```bash
sudo rm -rf /www/server/nginx/proxy_cache_dir/*
sudo /www/server/nginx/sbin/nginx -s reload
```

### گام 2: Disable کردن Proxy Cache برای Next.js Apps

برای etebar.tavonigas.ir:
```bash
sudo bash -c 'cat > /www/server/panel/vhost/nginx/extension/etebar.tavonigas.ir/no_cache.conf << "EOF"
# Disable proxy cache to prevent serving stale Next.js builds
proxy_no_cache 1;
proxy_cache_bypass 1;
EOF'
```

برای pars-hoonam.ir (payroll):
```bash
sudo mkdir -p /www/server/panel/vhost/nginx/extension/pars-hoonam.ir
sudo bash -c 'cat > /www/server/panel/vhost/nginx/extension/pars-hoonam.ir/no_cache.conf << "EOF"
# Disable proxy cache to prevent serving stale Next.js builds
proxy_no_cache 1;
proxy_cache_bypass 1;
EOF'
```

### گام 3: تست و Reload
```bash
sudo nginx -t
sudo /www/server/nginx/sbin/nginx -s reload
```

### گام 4: پاک کردن Next.js Server Cache (اختیاری)
```bash
docker restart atlas-etebar-prod
docker restart atlas-payroll-prod
```

## تست و تأیید

```bash
# بررسی chunk ها در HTML
curl -s https://etebar.tavonigas.ir/login | grep -o 'static/chunks/[^"]*\.js' | head -5

# تست دانلود chunk ها
curl -sI https://etebar.tavonigas.ir/_next/static/chunks/d59f830a2b8e768c.js | grep HTTP
# باید: HTTP/2 200

# بررسی که chunk های قدیمی وجود ندارند
curl -s https://etebar.tavonigas.ir/login | grep -E '80853bcd|8524167|12908137|b96e1696'
# باید: خروجی خالی
```

## تغییرات در Repository

### فایل‌های آپدیت شده:
1. `scripts/deploy.sh` - اضافه شدن `clear_nginx_cache()` که nginx و Next.js cache را پاک می‌کند
2. `scripts/clear-nginx-cache.sh` - اسکریپت مستقل برای پاک کردن cache
3. `docs/etebar/chunks_404.md` - این فایل (از chunks_404_SOLVED.md ادغام شده)

### رفتار جدید deploy:
بعد از هر `./scripts/deploy.sh all`:
- nginx proxy cache پاک می‌شود
- Next.js server cache برای همه apps پاک می‌شود
- nginx reload می‌شود

## دستورالعمل برای کاربران

اگر مرورگر همچنان chunk های قدیمی (404) را نشان می‌دهد:

**Firefox:**
- Hard Refresh: `Ctrl + Shift + R`
- یا: `F12` → راست‌کلیک روی Refresh → `Empty Cache and Hard Reload`

**Chrome/Chromium:**
- Hard Refresh: `Ctrl + Shift + R`
- یا: `F12` → `Network` tab → Disable cache → Reload

**Mobile:**
- Settings → Clear cache for site

## یادگیری برای آینده

### علائم Nginx Proxy Cache:
- Process `nginx: cache manager process` در `ps aux`
- دایرکتری `/www/server/nginx/proxy_cache_dir/` با هزاران فایل
- تفاوت بین `curl localhost:PORT` و `curl https://domain`
- رفتار inconsistent بین مرورگرها

### راه حل قطعی:
برای Next.js apps که build artifacts دائماً تغییر می‌کنند:
- **همیشه** proxy cache را disable کنید با `proxy_no_cache 1`
- بعد از هر deploy، cache را پاک کنید

### چرا `cache-control: no-store` کافی نبود؟
nginx با تنظیمات global `proxy_cache cache_one`:
- **تمام** proxy requests را cache می‌کند
- حتی اگر upstream `cache-control: no-store` بفرستد
- تنها راه disable کردن: `proxy_no_cache 1` در vhost config

## وضعیت فعلی

✅ **مشکل به طور کامل حل شد**
✅ **nginx دیگر HTML ها را cache نمی‌کند**
✅ **همه chunk ها با HTTP 200 در دسترس هستند**
✅ **deploy های آینده به صورت خودکار cache را پاک می‌کنند**

---

**تاریخ حل:** 1405/03/22 (2026-06-11)
**زمان debug:** ~6 سشن
**راه حل:** Disable nginx proxy cache + auto cleanup
