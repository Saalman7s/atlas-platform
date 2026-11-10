# Aatilis Panel — فهرست مستندات

## 📖 شروع سریع

- **تازه وارد شدید؟** → [`README.md`](./README.md)
- **چرا این پنل «Aatilis» و برندش «Uzify» است؟** → [`PRODUCT_STRATEGY.md`](./PRODUCT_STRATEGY.md)
- **آخرین وضعیت و کار بعدی؟** → [`ROADMAP.md`](./ROADMAP.md)
- **task جدید می‌خواهید؟** → [`tasks/TASKS.md`](./tasks/TASKS.md)
- **معماری سیستم؟** → [`architecture/OVERVIEW.md`](./architecture/OVERVIEW.md)
- **ماژول‌ها و وضعیت فیچرها؟** → [`features/MODULES.md`](./features/MODULES.md)
- **می‌خواهید deploy کنید؟** → [`deployment/CHECKLIST.md`](./deployment/CHECKLIST.md)
- **تاریخچه migration از پروژه قدیمی؟** → [`migration/OVERVIEW.md`](./migration/OVERVIEW.md)
- **پلن آوردن پروژه‌های وردپرسی به پنل؟** → [`plans/`](./plans/) — بومی‌سازی وردپرس و سایت‌ساز AI
- **کار با Prisma migrations؟** → [`../core/DATABASE_MIGRATIONS.md`](../core/DATABASE_MIGRATIONS.md)
- **استراتژی برند Uzify و اپ آنبوردینگ جدا؟** → [`PRODUCT_STRATEGY.md`](./PRODUCT_STRATEGY.md) و [`../onboarding-uzify/`](../onboarding-uzify/)

## 📁 ساختار مستندات

### 🎯 ریشه

| فایل | توضیح |
|------|-------|
| [`README.md`](./README.md) | معرفی، اجزا، dev setup، مسیرهای اصلی |
| [`PRODUCT_STRATEGY.md`](./PRODUCT_STRATEGY.md) | استراتژی محصول/برند: مرز بین پنل پایه (Aatilis) و برند بازار (Uzify) |
| [`ROADMAP.md`](./ROADMAP.md) | خلاصه‌ی وضعیت فعلی: تکمیل‌شده و کار بعدی |

### 🏗️ architecture/

| فایل | توضیح |
|------|-------|
| [`OVERVIEW.md`](./architecture/OVERVIEW.md) | معماری فعلی داخل Atlas Platform، دیتابیس، API، پکیج‌ها |

### 🚀 deployment/

| فایل | توضیح |
|------|-------|
| [`CHECKLIST.md`](./deployment/CHECKLIST.md) | چک‌لیست dev/prod، env، migration و healthcheck |

### 🎨 features/

| فایل | توضیح |
|------|-------|
| [`MODULES.md`](./features/MODULES.md) | نقشه ماژول‌های محصول و وضعیت واقعی هرکدام |
| [`SERVER_HARDENING.md`](./features/SERVER_HARDENING.md) | پلن: مدیریت سخت‌سازی/امنیت/sync سرور از داخل پنل (شامل سوییچ حالت قطعی اینترنت) — هنوز پیاده نشده |

### 🗺️ plans/

| فایل | توضیح |
|------|-------|
| [`WP_LOCALIZATION.md`](./plans/WP_LOCALIZATION.md) | پلن مهاجرت `/home/saeed/projects/wordpress` — بومی‌سازی هسته/افزونه + مخزن به‌روزرسانی ایران + لایسنس در مارکت‌پلیس |
| [`AI_SITE_BUILDER.md`](./plans/AI_SITE_BUILDER.md) | پلن مهاجرت `/home/saeed/projects/wp-builder` — کتابخانه‌ی قالب، applier، و لایه‌ی AI در `packages/aatilis/ai-site` |
| [`ORGANICJAVANEH_SITE.md`](./plans/ORGANICJAVANEH_SITE.md) | organicjavaneh.ir (بازارچه جوانه): سنجش سایت، درخت دسته‌ها، نگاشت، بکاپ، مسیر المنتور فقط با REST (AAT-M4) |

> هر دو سند 🔴 «تصمیم لازم» دارند (برند مخزن، و لایسنس محصولات تجاری) که قبل از فازهای پایانی باید حل شوند.

### 📋 tasks/

| فایل | توضیح |
|------|-------|
| [`TASKS.md`](./tasks/TASKS.md) | منبع فعال برای sessionهای بعدی |

### 📚 migration/

| فایل | توضیح |
|------|-------|
| [`OVERVIEW.md`](./migration/OVERVIEW.md) | نمای کلی انتقال از `/home/saeed/projects/panel`؛ از این به بعد historical است |
| [`PHASE_01_SUMMARY.md`](./migration/PHASE_01_SUMMARY.md) | فاز ۱: Setup Infrastructure |
| [`PHASE_02_SUMMARY.md`](./migration/PHASE_02_SUMMARY.md) | فاز ۲: Build & Configuration |
| [`PHASE_03_SUMMARY.md`](./migration/PHASE_03_SUMMARY.md) | فاز ۳: Auth + env + hydration + integrations audit |

> منبع فعال وضعیت پیاده‌سازی `ROADMAP.md` و `tasks/TASKS.md` است. فایل‌های `migration/` تاریخچه‌ی تصمیمات و فازهای انجام‌شده‌اند و ممکن است شامل وضعیت قدیمی همان لحظه باشند.

---

**آخرین به‌روزرسانی:** ۱۴۰۵/۰۶/۱۲
