# فاز 2: استخراج Shared Packages

## ⚠️ نکات مهم قبل از شروع (حاصل از فاز 1)

### وضعیت واقعی پروژه پس از فاز 1:
- **همه dependencies در `package.json` روت هستند** — نه در `apps/etebar/package.json`
- **`node_modules` فقط در روت** — mount می‌شود به container به صورت read-only
- **prisma نسخه `6.10.1`** (نه `^5.0.0` که در مستندات قدیمی بود)
- **react نسخه `19.x`** (نه `^18.2.0`)
- **`pnpm install` روی host** با registry: `https://mirror-npm.runflare.com`

### قانون طلایی dependencies در packages:
- **dependency جدید را فقط به `package.json` روت اضافه کن**
- `package.json` هر package در `packages/core/` فقط `name`، `version`، `scripts` داشته باشد — بدون `dependencies`
- از `workspace:*` برای ارجاع داخلی استفاده نکن — همه از `node_modules` روت می‌خونند

### مسیرهای واقعی فایل‌ها در etebar:
- schema: `apps/etebar/prisma/schema.prisma`
- migrations: `apps/etebar/prisma/migrations/`
- auth logic: `apps/etebar/lib/auth.ts`
- rbac: `apps/etebar/lib/rbac.ts`
- db client: `apps/etebar/lib/db.ts`
- current user: `apps/etebar/lib/current-user.ts`
- constants: `apps/etebar/lib/constants/`
- types: `apps/etebar/types/next-auth.d.ts`
- UI components: `apps/etebar/components/ui/`
- common components: `apps/etebar/components/common/`
- shared components: `apps/etebar/components/shared/`

### مهم — prisma در packages/database:
- `output` در generator نباید تغییر کند — prisma client باید به `node_modules/@prisma/client` در روت برود
- migration همچنان از طریق `etebar-app` container اجرا می‌شود (`docker/dev/entrypoint.sh`)
- بعد از انتقال schema، مسیر در entrypoint.sh باید آپدیت شود:
  ```
  --schema=./packages/core/database/prisma/schema.prisma
  ```

---

## هدف فاز
استخراج کدهای مشترک از etebar و ایجاد packages قابل استفاده مجدد برای هر دو app

## ترتیب اجرا
1. packages/database (اولویت اول - پایه همه چیز)
2. packages/types (وابسته به database)
3. packages/auth (وابسته به database و types)
4. packages/config (مستقل)
5. packages/ui (وابسته به همه)

---

## Package 1: database

### تسک 1.1: ایجاد ساختار packages/database

```bash
cd packages/core/database
mkdir -p prisma/migrations src
```

#### package.json:
```json
{
  "name": "@atlas/database",
  "version": "1.0.0",
  "main": "./src/index.ts",
  "types": "./src/index.ts",
  "scripts": {
    "db:generate": "prisma generate",
    "db:push": "prisma db push",
    "db:migrate": "prisma migrate dev",
    "db:studio": "prisma studio"
  }
}
```

#### کامیت:
```bash
git commit -m "feat(database): create database package structure"
```

---

### تسک 1.2: کپی و جداسازی Prisma schema

```bash
cp ../../apps/etebar/prisma/schema.prisma ./prisma/schema.prisma
cp -r ../../apps/etebar/prisma/migrations ./prisma/
```

#### نکته مهم در schema.prisma:
```prisma
generator client {
  provider = "prisma-client-js"
  // output را اضافه نکن — به node_modules/@prisma/client روت می‌رود
}
```

#### کامیت:
```bash
git commit -m "feat(database): add prisma schema and migrations"
```

---

### تسک 1.3: ایجاد src/index.ts

```typescript
// src/index.ts
import { PrismaClient } from '@prisma/client'

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
  })

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma

export * from '@prisma/client'
```

#### کامیت:
```bash
git commit -m "feat(database): add prisma client singleton export"
```

#### بعد از این تسک — آپدیت entrypoint.sh:
```bash
# در docker/dev/entrypoint.sh مسیر schema را تغییر بده:
node_modules/.bin/prisma migrate deploy --schema=./packages/core/database/prisma/schema.prisma
```

---

## Package 2: types

### تسک 2.1: ایجاد ساختار packages/types

#### package.json:
```json
{
  "name": "@atlas/types",
  "version": "1.0.0",
  "main": "./index.ts",
  "types": "./index.ts"
}
```

#### کامیت:
```bash
git commit -m "feat(types): create types package"
```

---

### تسک 2.2: استخراج type definitions

```bash
# کپی types موجود از etebar
cp ../../apps/etebar/types/next-auth.d.ts ./next-auth.d.ts
```

#### محتوای index.ts:
```typescript
// index.ts — type های مشترک بین etebar و payroll
export type { SessionUser } from './session'
export * from './next-auth'
```

#### کامیت:
```bash
git commit -m "feat(types): add shared type definitions"
```

---

## Package 3: config

### تسک 3.1: ایجاد packages/config

#### package.json:
```json
{
  "name": "@atlas/config",
  "version": "1.0.0",
  "main": "./index.ts",
  "types": "./index.ts"
}
```

---

### تسک 3.2: استخراج constants

**ابتدا محتوای `apps/etebar/lib/constants/` را بررسی کن** و مقادیر واقعی را کپی کن.

#### ساختار پایه index.ts:
```typescript
// index.ts
export const ITEMS_PER_PAGE = 10
export const MAX_FILE_SIZE = 5 * 1024 * 1024 // 5MB
export const DATE_FORMAT = 'YYYY/MM/DD'

export const ROLES = {
  SUPER_ADMIN: 'SUPER_ADMIN',
  ADMIN: 'ADMIN',
  MANAGER: 'MANAGER',
  USER: 'USER',
} as const
```

#### کامیت:
```bash
git commit -m "feat(config): add shared constants and configs"
```

---

## Package 4: auth

### تسک 4.1: ایجاد packages/auth

#### package.json:
```json
{
  "name": "@atlas/auth",
  "version": "1.0.0",
  "main": "./index.ts",
  "types": "./index.ts"
}
```

---

### تسک 4.2: کپی auth logic

```bash
mkdir -p lib
cp ../../apps/etebar/lib/auth.ts ./lib/auth.ts
cp ../../apps/etebar/lib/rbac.ts ./lib/rbac.ts
cp ../../apps/etebar/lib/current-user.ts ./lib/current-user.ts
```

#### index.ts:
```typescript
export * from './lib/auth'
export * from './lib/rbac'
export * from './lib/current-user'
```

#### کامیت:
```bash
git commit -m "feat(auth): add auth and rbac logic"
```

---

## Package 5: ui

### تسک 5.1: ایجاد packages/ui

#### package.json:
```json
{
  "name": "@atlas/ui",
  "version": "1.0.0",
  "main": "./index.ts",
  "types": "./index.ts"
}
```

---

### تسک 5.2: کپی UI components مشترک

**فقط کامپوننت‌هایی که بین etebar و payroll مشترک هستند کپی شوند:**

```bash
mkdir -p components
cp -r ../../apps/etebar/components/ui ./components/ui
cp -r ../../apps/etebar/components/common ./components/common
cp -r ../../apps/etebar/components/shared ./components/shared 2>/dev/null || true
```

**کامپوننت‌های dashboard-specific را کپی نکن** — آن‌ها داخل `apps/etebar` می‌مانند.

#### index.ts:
```typescript
export * from './components/ui'
export * from './components/common'
```

#### کامیت:
```bash
git commit -m "feat(ui): add shared UI components"
```

---

## تسک نهایی: تست و verify

```bash
# از روت پروژه
cd /path/to/etebar

# generate prisma client (اگر schema جابجا شد)
# [منسوخ‌شده] از ۲۰۲۶-۰۷-۱۰ به بعد Prisma 7 است — `--schema` فقط با `url`دار بودن
# schema کار می‌کند و این مسیر پایه (`prisma/schema.prisma`, بدون per-app) ظاهراً
# دیگر استفاده نمی‌شود؛ برای اپ‌های واقعی از `--config prisma.config.<app>.ts`
# استفاده کن (به AGENTS.md → «Prisma 7 conventions» مراجعه کن).
node_modules/.bin/prisma generate --schema=packages/core/database/prisma/schema.prisma

# restart container
docker compose restart etebar-app

# بررسی لاگ
docker compose logs etebar-app --tail=20
```

#### کامیت:
```bash
git commit -m "chore(monorepo): verify shared packages setup"
```

---

## چک‌لیست فاز 2

- [x] packages/database ایجاد شد
- [x] schema به packages/database منتقل شد
- [x] migrations به packages/database منتقل شد
- [x] src/index.ts با prisma singleton ایجاد شد
- [x] entrypoint.sh با schema path جدید آپدیت شد
- [x] packages/types ایجاد شد
- [x] packages/config ایجاد شد
- [x] packages/auth ایجاد شد
- [x] packages/ui ایجاد شد
- [x] container بعد از تغییرات بالا آمد و migration اجرا شد

---

## خلاصه کامیت‌های فاز 2

- `feat(database): create database package structure`
- `feat(database): add prisma schema and migrations`
- `feat(database): add prisma client singleton export`
- `feat(types): create types package`
- `feat(types): add shared type definitions`
- `feat(config): create config package`
- `feat(config): add shared constants and configs`
- `feat(auth): create auth package`
- `feat(auth): add auth and rbac logic`
- `feat(ui): create ui package`
- `feat(ui): add shared UI components`
- `chore(monorepo): verify shared packages setup`
