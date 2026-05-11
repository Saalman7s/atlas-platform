# Prompt for AI Print Platform Implementation

> این prompt را در یک چت جدید استفاده کنید تا شروع به پیاده‌سازی کنید.

---

## 📋 Prompt برای شروع کار

```
من می‌خواهم روی پروژه Atlas Platform کار کنم، به طور خاص روی AI Print Platform که شامل یک frontend (Next.js) و یک backend API (NestJS) است.

این یک monorepo با pnpm workspace است. ساختار کلی:
- apps/ai-print/ — Next.js frontend
- services/ai-print-api/ — NestJS backend
- packages/core/ — shared packages
- docker/ — Dockerfiles
- scripts/ — build and deploy scripts

مشکلات اصلی:
1. Backend API در production کار نمی‌کند (container crash می‌کند)
2. Frontend به API متصل نمی‌شود
3. Scripts دیپلوی برای ai-print ناقص است
4. UI ساده است و از Metronic استفاده نمی‌کند (برخلاف etebar)

من یک مستندات کامل آماده کرده‌ام که باید بخوانی:

**مرحله 1: خواندن مستندات اصلی (الزامی)**
لطفاً این فایل‌ها را به ترتیب بخوان:

1. docs/ai-print-platform/INDEX.md
   - راهنمای ناوبری و شروع کار
   
2. docs/ai-print-platform/ISSUES_SUMMARY.md
   - خلاصه مشکلات و اولویت‌ها
   - Plan اجرایی 4 هفته‌ای
   
3. docs/ai-print-platform/TASKS.md
   - لیست کامل 18 task با جزئیات
   - من می‌خواهم از Task 1.1 شروع کنیم

**مرحله 2: خواندن فایل‌های تکنیکال مرتبط با Task 1.1**
برای Task 1.1 (تصحیح Dockerfile.api)، این فایل‌ها را بخوان:

4. docker/prod/Dockerfile.api
   - Dockerfile فعلی که مشکل دارد
   
5. docker/prod/Dockerfile
   - Dockerfile صحیح برای Next.js apps (برای مقایسه)
   
6. scripts/build-and-push.sh
   - Script build که باید تصحیح شود
   
7. docker-compose.prod.yml
   - تنظیمات production (خطوط مربوط به ai-print-api)

**مرحله 3: خواندن context اضافی**

8. README.md (root)
   - ساختار کلی پروژه
   
9. docs/core/AGENT_TEMPLATE.md
   - قوانین کلی برای کار با این پروژه

**بعد از خواندن:**
1. خلاصه‌ای از مشکلات Task 1.1 بده
2. راه‌حل پیشنهادی خودت را بگو
3. منتظر تایید من بمان
4. بعد از تایید، patch را اعمال کن و تست کن

**نکات مهم:**
- از patch کوچک استفاده کن (حداکثر 50 خط در هر patch)
- قبل از patch، توضیح بده چه تغییری می‌دهی
- بعد از هر patch، تست کن که کار می‌کند
- اگر فایلی بزرگ است، فقط بخش مورد نیاز را patch کن

آماده‌ای؟ لطفاً شروع کن با خواندن فایل‌های بالا.
```

---

## 🎯 Prompt برای Task‌های بعدی

بعد از اتمام Task 1.1، از این prompt استفاده کنید:

```
Task 1.1 تمام شد. حالا می‌خواهم Task 1.2 را شروع کنیم.

لطفاً:
1. بخش Task 1.2 را از docs/ai-print-platform/TASKS.md بخوان
2. فایل‌های مرتبط را که در Task 1.2 ذکر شده بخوان
3. خلاصه مشکل و راه‌حل را بگو
4. منتظر تایید من بمان
5. بعد از تایید، پیاده‌سازی کن

آماده‌ای؟
```

---

## 📝 Prompt برای Frontend Tasks (Week 2)

```
حالا می‌خواهیم روی frontend کار کنیم. Task 2.1 را شروع می‌کنیم.

قبل از شروع، این فایل‌ها را بخوان:

**Context اصلی:**
1. docs/ai-print-platform/TASKS.md — بخش 2 (Frontend Issues)
2. docs/core/AGENT_TEMPLATE.md — قوانین UI و Metronic
3. docs/etebar/IMPLEMENTATION_MAP.md — مرجع برای مقایسه

**فایل‌های فعلی ai-print:**
4. apps/ai-print/app/dashboard/page.tsx
5. apps/ai-print/components/layouts/app-shell.tsx
6. apps/ai-print/lib/aipp-client.ts
7. apps/ai-print/app/api/aipp/[...path]/route.ts

**فایل‌های مرجع از etebar (برای مقایسه):**
8. apps/etebar/app/dashboard/page.tsx
9. apps/etebar/components/common/container.tsx
10. apps/etebar/components/common/toolbar.tsx

بعد از خواندن، Task 2.1 را شروع کن.
```

---

## 🔧 Prompt برای Debugging

اگر مشکلی پیش آمد:

```
Task X را داریم پیاده‌سازی می‌کنیم اما با این خطا مواجه شدیم:

[خطا را اینجا بگذارید]

لطفاً:
1. logs مربوطه را بررسی کن
2. فایل‌های مرتبط را دوباره بخوان
3. علت احتمالی را بگو
4. راه‌حل پیشنهادی بده

فایل‌هایی که ممکن است مرتبط باشند:
- [لیست فایل‌ها]
```

---

## ✅ Checklist برای هر Task

قبل از شروع هر task، مطمئن شوید:

- [ ] TASKS.md را برای این task خوانده‌اید
- [ ] فایل‌های مرتبط را شناسایی کرده‌اید
- [ ] فایل‌های مرجع (از etebar) را بررسی کرده‌اید (برای UI tasks)
- [ ] راه‌حل را با AI مرور کرده‌اید
- [ ] تایید گرفته‌اید قبل از پیاده‌سازی

بعد از پیاده‌سازی:

- [ ] Build موفق است: `pnpm build`
- [ ] Typecheck موفق است: `npx tsc --noEmit`
- [ ] تست دستی انجام شده
- [ ] Checklist در TASKS.md بروز شده

---

## 🎓 نکات برای کار با AI

### ✅ خوب:
```
Task 1.1 را شروع کن. ابتدا این فایل‌ها را بخوان:
- docker/prod/Dockerfile.api
- docker/prod/Dockerfile
بعد راه‌حل را پیشنهاد بده.
```

### ❌ بد:
```
Dockerfile.api را درست کن.
```

### ✅ خوب:
```
در خط 15 فایل X این تغییر را بده:
- قبل: host.docker.internal:8081
- بعد: ${NPM_REGISTRY}
```

### ❌ بد:
```
فایل X را تغییر بده.
```

### ✅ خوب:
```
بعد از این patch، این دستور را اجرا کن تا تست کنیم:
./scripts/build-and-push.sh ai-print-api
```

### ❌ بد:
```
تست کن.
```

---

## 📞 اگر گیر کردید

1. به INDEX.md مراجعه کنید
2. بخش مربوطه در TASKS.md را دوباره بخوانید
3. Implementation مشابه در etebar را بررسی کنید
4. از prompt debugging بالا استفاده کنید

---

**آخرین بروزرسانی:** ۲۲ اردیبهشت ۱۴۰۴
