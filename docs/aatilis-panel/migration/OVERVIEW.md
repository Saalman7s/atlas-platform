# پلن یکپارچه‌سازی Aatilis Panel در Atlas Platform

> وضعیت این فایل: historical/reference. انتقال اصلی انجام شده و منبع فعال وضعیت فعلی [`../ROADMAP.md`](../ROADMAP.md) و [`../tasks/TASKS.md`](../tasks/TASKS.md) است. بخش‌های فازی پایین برای تاریخچه نگه داشته شده‌اند و نباید به‌عنوان task list فعال استفاده شوند.

## هدف کلی
انتقال پروژه `aatilis-panel` (واقع در `/home/saeed/projects/panel`) به داخل monorepo هسته `atlas-platform` به عنوان یک app جدید، با رعایت ساختار و قوانین هسته و حفظ کامل Metronic UI.

---

## وضعیت فعلی aatilis-panel

پروژه‌ای مستقل Next.js 16 با Metronic 9.3.4:

- **Frontend**: Next.js 16 (App Router) + React 19 + TypeScript 5.9
- **UI**: Metronic 9.3.4 (Demo1 Layout) + ReUI Components + Tailwind CSS 4
- **Database**: PostgreSQL + Prisma 7 در monorepo (`prisma.config.aatilis.ts`)
- **Auth**: NextAuth.js 4.24
- **State**: Zustand + TanStack Query
- **i18n**: react-i18next (فارسی/انگلیسی/عربی)
- **Features**:
  - مدیریت کاربران و اشتراک‌ها (4 پلن)
  - مدیریت سایت‌های وردپرس (نصب، فایل منیجر، دیتابیس)
  - مدیریت دامنه (ثبت از IranServer، WHOIS، مهاجرت)
  - مارکت‌پلیس (افزونه‌ها و پکیج‌های طراحی)
  - پرداخت (درگاه زیبال + Webhook ووکامرس)
  - پیامک (SMS.ir)
  - مانیتورینگ (CPU, RAM, Disk)
  - بکاپ اتوماتیک
  - SSL رایگان (Let's Encrypt)
  - LiteSpeed Cache مدیریت

---

## ساختار نهایی در Atlas Platform

\`\`\`
atlas-platform/
├── apps/
│   ├── etebar/                  ← موجود — port 3002
│   ├── payroll/                 ← موجود — port 3003
│   ├── ai-print/                ← موجود — port 3004
│   └── aatilis-panel/           ← جدید — port 3005
│       ├── app/                 # Next.js App Router
│       │   ├── (auth)/          # صفحات احراز هویت
│       │   ├── (protected)/     # Dashboard با Demo1Layout
│       │   ├── (public)/        # صفحات عمومی
│       │   └── api/             # API Routes
│       ├── components/          # کامپوننت‌های app-specific
│       ├── config/              # تنظیمات منو و تم
│       ├── hooks/               # Custom hooks
│       ├── layouts/             # Metronic layouts
│       ├── lib/                 # Utilities و API clients
│       ├── prisma/              # Schema ثانویه (برای studio)
│       ├── public/              # Static assets
│       ├── docker/              # Dockerfiles
│       ├── package.json
│       └── next.config.ts
│
├── packages/
│   ├── core/
│   │   ├── database/            ← موجود
│   │   │   └── prisma/
│   │   │       └── aatilis/     ← جدید — schema اصلی
│   │   │           ├── schema.prisma
│   │   │           └── migrations/
│   │   ├── auth/                ← موجود (NextAuth shared)
│   │   ├── types/               ← موجود
│   │   ├── config/              ← موجود
│   │   ├── ui/                  ← موجود (@atlas/ui)
│   │   ├── s3/                  ← موجود (@atlas/s3)
│   │   └── wp/                  ← موجود (@atlas/wp)
│   │
│   └── aatilis/                 ← جدید — shared packages
│       ├── aapanel/             # @aatilis/aapanel — aaPanel API client
│       ├── iranserver/          # @aatilis/iranserver — IranServer API
│       ├── zibal/               # @aatilis/zibal — Zibal payment
│       ├── woocommerce/         # @aatilis/woocommerce — WooCommerce webhook verification
│       └── monitoring/          # @aatilis/monitoring — System monitoring
│
├── vendor/
│   └── metronic/                ← موجود — قالب مرجع UI
│
└── docker-compose.dev.yml       ← سرویس‌های مشترک + aatilis-panel
\`\`\`

---

## فازهای مهاجرت

### Phase 1: Setup Infrastructure (2-3 ساعت)
- ایجاد ساختار app در `apps/aatilis-panel/`
- تنظیم package.json و dependencies
- ایجاد schema در `packages/core/database/prisma/aatilis/`
- اضافه کردن به pnpm workspace
- تنظیم docker-compose.dev.yml (دیتابیس جدید)
- تنظیم env variables

### Phase 2: Core Migration (4-5 ساعت)
- انتقال Prisma schema و migrations
- انتقال layouts و config
- انتقال auth pages و NextAuth config
- انتقال shared components
- انتقال utilities و hooks
- تست build و typecheck

### Phase 3: API Routes (3-4 ساعت)
- انتقال API routes به app/api/
- تنظیم API clients در packages/aatilis/
- تست API endpoints
- تنظیم webhooks

### Phase 4: Dashboard Pages (5-6 ساعت)
- انتقال dashboard pages
- انتقال account pages
- انتقال user-management pages
- انتقال site management pages
- انتقال domain management pages
- انتقال marketplace pages
- تست UI و navigation

### Phase 5: External Integrations (3-4 ساعت)
- تنظیم aaPanel integration
- تنظیم IranServer integration
- تنظیم Zibal payment
- تنظیم SMS.ir
- تست integrations

### Phase 6: Testing & Documentation (2-3 ساعت)
- تست کامل flow‌ها
- تنظیم seed data
- نوشتن مستندات
- تنظیم README.md
- تست production build

**زمان کل تخمینی: 19-25 ساعت**

---

**آماده شروع Phase 1؟**

---

## وضعیت فعلی

- ✅ **Phase 1**: تکمیل شد (Setup Infrastructure)
  - 1111 فایل مهاجرت یافت
  - 5 workspace package ایجاد شد
  - Docker service تنظیم شد

- ✅ **Phase 2**: تکمیل شد (Build & Configuration)
  - 18 model دیتابیس مهاجرت یافت
  - Configuration files به‌روز شد
  - Container بالا آمد و آماده است

- ✅ **Phase 3**: Auth/env/hydration انجام شد؛ Zibal، SMS.ir و WooCommerce webhook هم بعداً تکمیل شدند.
- 🔄 **Phase 4+**: بازبینی routeهای UI و productization هنوز باز است؛ جزئیات فعال در [`../tasks/TASKS.md`](../tasks/TASKS.md).

**سرور در حال اجرا**: http://localhost:3005  
**دیتابیس**: aatilis_db (18 tables)  
**Container**: atlas-aatilis-panel-dev (Ready in 934ms)
