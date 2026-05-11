# AI Print Platform — Documentation Index

> 📍 شروع از اینجا — راهنمای سریع برای یافتن اطلاعات مورد نیاز

---

## 🎯 من کی هستم؟

### 👨‍💼 مدیر پروژه / تیم لید
**شما نیاز دارید:** خلاصه مشکلات و اولویت‌بندی

📄 **بخوانید:** [ISSUES_SUMMARY.md](./ISSUES_SUMMARY.md)
- ⏱️ زمان مطالعه: ۵ دقیقه
- 📊 محتوا: مشکلات بحرانی، plan اجرایی ۴ هفته‌ای، quick start

---

### 👨‍💻 توسعه‌دهنده Backend
**شما نیاز دارید:** جزئیات تکنیکال مشکلات backend

📄 **بخوانید:** [TASKS.md](./TASKS.md) — بخش ۱
- ⏱️ زمان مطالعه: ۱۰ دقیقه
- 🔧 محتوا: Tasks 1.1 تا 1.5 (Backend issues)
- 🎯 اولویت: بالا (شروع از Task 1.1)

**فایل‌های مرتبط:**
- `docker/prod/Dockerfile.api`
- `docker-compose.prod.yml`
- `services/ai-print-api/src/*`
- `services/ai-print-api/prisma/schema.prisma`

---

### 👨‍💻 توسعه‌دهنده Frontend
**شما نیاز دارید:** جزئیات تکنیکال مشکلات frontend

📄 **بخوانید:** [TASKS.md](./TASKS.md) — بخش ۲
- ⏱️ زمان مطالعه: ۱۰ دقیقه
- 🎨 محتوا: Tasks 2.1 تا 2.6 (Frontend issues)
- 🎯 اولویت: متوسط (بعد از حل مشکلات backend)

**فایل‌های مرتبط:**
- `apps/ai-print/app/*`
- `apps/ai-print/components/*`
- `apps/ai-print/lib/*`
- `docs/core/AGENT_TEMPLATE.md` (Metronic guidelines)

---

### 🚀 DevOps Engineer
**شما نیاز دارید:** راهنمای build و deploy

📄 **بخوانید:** [DEPLOYMENT.md](./DEPLOYMENT.md) + [TASKS.md](./TASKS.md) — بخش ۳
- ⏱️ زمان مطالعه: ۱۵ دقیقه
- 🐳 محتوا: Docker build, deployment scripts, troubleshooting
- 🎯 اولویت: بالا (Tasks 3.1, 3.2)

**فایل‌های مرتبط:**
- `scripts/build-and-push.sh`
- `scripts/deploy.sh`
- `docker-compose.prod.yml`
- `.env.production.example`

---

### 📝 Technical Writer / Documenter
**شما نیاز دارید:** ساختار کلی و نیازهای مستندسازی

📄 **بخوانید:** [README.md](./README.md) + [TASKS.md](./TASKS.md) — بخش ۴
- ⏱️ زمان مطالعه: ۲۰ دقیقه
- 📚 محتوا: Architecture, API endpoints, environment variables
- 🎯 اولویت: پایین (Tasks 4.1, 4.2, 4.3)

---

## 📂 ساختار مستندات

```
docs/ai-print-platform/
├── INDEX.md              ← شما اینجا هستید
├── README.md             ← Overview کامل پروژه
├── ISSUES_SUMMARY.md     ← خلاصه مشکلات و اولویت‌ها
├── TASKS.md              ← لیست کامل ۱۸ task
├── DEPLOYMENT.md         ← راهنمای deployment
└── migration/            ← مستندات migration قدیمی
```

---

## 🔍 جستجوی سریع

### "Backend API کار نمی‌کند"
→ [ISSUES_SUMMARY.md](./ISSUES_SUMMARY.md) — مشکل ۱
→ [TASKS.md](./TASKS.md) — Tasks 1.1, 1.2, 1.4

### "Frontend به API متصل نمی‌شود"
→ [ISSUES_SUMMARY.md](./ISSUES_SUMMARY.md) — مشکل ۴
→ [TASKS.md](./TASKS.md) — Task 2.1

### "UI ساده است و Metronic ندارد"
→ [ISSUES_SUMMARY.md](./ISSUES_SUMMARY.md) — مشکل ۵
→ [TASKS.md](./TASKS.md) — Tasks 2.2 تا 2.6

### "Database schema مشکل دارد"
**وضعیت:** ✅ حل شد
→ [ISSUES_SUMMARY.md](./ISSUES_SUMMARY.md) — مشکل ۲
→ [TASKS.md](./TASKS.md) — Task 1.3

### "Scripts دیپلوی کار نمی‌کنند"
**وضعیت:** ✅ Migration اضافه شد
→ [ISSUES_SUMMARY.md](./ISSUES_SUMMARY.md) — مشکل ۳
→ [TASKS.md](./TASKS.md) — Tasks 3.1, 3.2

### "چطور build کنم؟"
→ [DEPLOYMENT.md](./DEPLOYMENT.md) — بخش ۲
→ [README.md](./README.md) — Quick Start

### "چطور deploy کنم؟"
→ [DEPLOYMENT.md](./DEPLOYMENT.md) — بخش ۲ و ۳
→ [TASKS.md](./TASKS.md) — بخش ۳

### "API endpoints چی هستند؟"
→ [README.md](./README.md) — بخش API Endpoints
→ [TASKS.md](./TASKS.md) — Task 4.3 (نیاز به مستندسازی کامل)

### "Environment variables چی هستند؟"
→ [README.md](./README.md) — بخش Environment Variables
→ `.env.production.example` (در root پروژه)

---

## 🚦 از کجا شروع کنم؟

### اگر تازه وارد شدید:
1. ✅ [README.md](./README.md) — ۱۰ دقیقه
2. ✅ [ISSUES_SUMMARY.md](./ISSUES_SUMMARY.md) — ۵ دقیقه
3. ✅ بخش مربوط به نقش خودتان در این INDEX

### اگر می‌خواهید کار کنید:
1. ✅ [ISSUES_SUMMARY.md](./ISSUES_SUMMARY.md) — Quick Start
2. ✅ [TASKS.md](./TASKS.md) — انتخاب یک task
3. ✅ شروع کار!

### اگر می‌خواهید deploy کنید:
1. ✅ [DEPLOYMENT.md](./DEPLOYMENT.md)
2. ✅ [TASKS.md](./TASKS.md) — بخش ۳
3. ✅ تست با `./scripts/build-and-push.sh`

---

## 📊 وضعیت مستندات

| سند | وضعیت | آخرین بروزرسانی |
|-----|-------|-----------------|
| INDEX.md | ✅ کامل | ۲۲ اردیبهشت ۱۴۰۴ |
| README.md | ✅ کامل | ۲۲ اردیبهشت ۱۴۰۴ |
| ISSUES_SUMMARY.md | ✅ کامل | ۲۲ اردیبهشت ۱۴۰۴ |
| TASKS.md | ✅ کامل | ۲۲ اردیبهشت ۱۴۰۴ |
| DEPLOYMENT.md | ⚠️ نیاز به بروزرسانی | ۶ فروردین ۱۴۰۴ |
| API.md | ❌ وجود ندارد | — |

---

## 🔗 لینک‌های خارجی

### مستندات پروژه
- [Etebar Implementation Map](../etebar/IMPLEMENTATION_MAP.md)
- [Metronic Guidelines](../core/AGENT_TEMPLATE.md)
- [Project Root README](../../README.md)

### مستندات تکنیکال
- [Next.js 16 Docs](https://nextjs.org/docs)
- [NestJS 11 Docs](https://docs.nestjs.com)
- [Prisma Docs](https://www.prisma.io/docs)
- [BullMQ Docs](https://docs.bullmq.io)

---

## 💡 نکات مهم

### قبل از شروع کار:
- ✅ خواندن `ISSUES_SUMMARY.md` (۵ دقیقه)
- ✅ بررسی implementation مشابه در etebar
- ✅ خواندن `docs/core/AGENT_TEMPLATE.md` (برای UI tasks)

### حین کار:
- ✅ تست محلی قبل از commit
- ✅ Typecheck: `cd apps/ai-print && npx tsc --noEmit`
- ✅ Build test: `pnpm build`

### بعد از کار:
- ✅ بروزرسانی checklist در TASKS.md
- ✅ Commit با conventional format
- ✅ تست deployment (اگر مربوط به backend/scripts است)

---

## 📞 پشتیبانی

**سوال دارید؟**
1. جستجو در این INDEX
2. خواندن سند مربوطه
3. بررسی implementation در etebar
4. مراجعه به مستندات تکنیکال

**مشکل پیدا کردید؟**
1. بررسی ISSUES_SUMMARY.md
2. اگر مشکل جدید است، اضافه کردن به TASKS.md
3. اولویت‌بندی و شروع کار

---

**آخرین بروزرسانی:** ۲۲ اردیبهشت ۱۴۰۴
**نسخه مستندات:** 1.0.0
