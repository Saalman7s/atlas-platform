# فاز 6: Docker، Deployment و QA

## هدف
آماده‌سازی نهایی برای deployment و تست کامل سیستم.

## تسک 6.1: Dockerfile Production

### `services/ai-print-api/Dockerfile`:
```dockerfile
FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install --production
COPY . .
RUN npx prisma generate
EXPOSE 4010
CMD ["node", "dist/main.js"]
```

**کامیت:** `chore(ai-print-api): add production Dockerfile`

---

## تسک 6.2: Docker Compose Production

آپدیت `docker-compose.yml` با:
- Environment variables از `.env.production`
- Health checks
- Restart policies
- Volume mounts

**کامیت:** `chore(docker): update compose for production`

---

## تسک 6.3: تست Integration کامل

### چک‌لیست نهایی:
- [ ] Dashboard login کار می‌کند
- [ ] آپلود تصویر موفق
- [ ] ثبت سفارش و پردازش job
- [ ] Preview و Print-ready تولید می‌شوند
- [ ] WordPress plugin متصل است
- [ ] Health checks همه سرویس‌ها OK

**کامیت:** `test(ai-print): verify full integration`

---

## تسک 6.4: مستندات Deployment

### `docs/ai-print-platform/DEPLOYMENT.md`:
- دستورات build
- Environment variables
- دستورات migration
- نکات production

**کامیت:** `docs(ai-print): add deployment guide`

---

## خلاصه فاز 6
- Dockerfile production آماده
- Docker Compose تنظیم شد
- تست integration کامل
- مستندات deployment
