# سازمان هوشمند

یک **SaaS سازمانی**، هم آنلاین و هم **on-premise** (برای سازمانی که زیرساخت دارد یا می‌خواهد داده‌اش داخل بماند). از **کارگاه شخصی دونفره تا سازمان بزرگ** — دامنهٔ اندازه، نه دامنهٔ مدل استقرار.

محصول، مسئولیت‌های واحدهای مختلف سازمان را حمل می‌کند: بازاریابی (پروپوزال، پیش‌فاکتور)، حقوقی (قرارداد)، مدیریت (سند استراتژیک، گزارش‌گیری)، مالی (حسابداری، حسابرسی)، فروش (فاکتور، گزارش پیشرفته، مدیریت بازار) و بقیه.

## معماری: پوسته‌ای که اپ‌ها را می‌بندد

یک ورود، یک tenant، یک سازمان. هر واحد یا به اپ موجود وصل می‌شود یا ماژول جدید است. **هیچ اپ موجودی دوباره نوشته نمی‌شود.**

**استراتژی ساخت: پهن و کم‌عمق**

- فاز ۱ **همهٔ** واحدها را دارد، هیچ‌کدام عمیق نیست.
- عمق‌دادن به یک واحد **فقط وقتی** انجام می‌شود که مشتری‌ای بابتش پول داده باشد.
- معماری باید **افزودن عمق را ارزان کند** — ماژول‌ها از روز اول با مرز تمیز، حتی وقتی هر کدام فقط چند صفحه‌اند.

## Stack فنی

| بخش | فناوری |
|---|---|
| فرانت‌اند | Next.js (React) + Tailwind CSS + Metronic |
| بک‌اند | NestJS (درگاه API) + Next.js route handlers |
| دیتابیس | PostgreSQL + Prisma ORM |
| احراز هویت | NextAuth.js |
| Layout | Metronic `demo1` (مرجع: `apps/vakil-yar`) |

## شروع سریع

### پیش‌نیازها
- Node.js ≥ ۲۰
- Docker و Docker Compose
- `pnpm` (package manager اپ‌های اطلس)

### نصب و راه‌اندازی

**۱. نصب dependencies روی هاست** (الزامی):
```bash
cd /home/saeed/projects/atlas-platform
pnpm install
```

**۲. ساخت دیتابیس:**
```bash
# تولید Prisma client
pnpm --filter @atlas/smart-org-db generate

# push schema
pnpm --filter @atlas/smart-org-db db:push:smart-org
```

**۳. راه‌اندازی سرویس:**
```bash
docker compose -f docker-compose.dev.yml up -d smart-org
```

**۴. دسترسی به اپ:**
```
http://localhost:3019
```

### متغیرهای محیط مهم

- **`SMART_ORG_NEXTAUTH_URL`** — باید در `.env.development` تعریف شود
- **`DATABASE_URL`** — اتصال دیتابیس smart_org
- **پورت** — ۳۰۱۹ (ثابت و رزرو شده)

### توسعه

```bash
# dev server
cd apps/smart-org
pnpm dev

# یا از ریشه:
pnpm --filter smart-org dev
```

---

**آخرین به‌روزرسانی:** ۱۴۰۵/۰۷/۰۱
