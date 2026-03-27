# فاز 2: استخراج Shared Packages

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

#### دستورات:
```bash
cd core/packages/database

# ایجاد ساختار
mkdir -p prisma/schema
mkdir -p src

# ایجاد package.json
cat > package.json << 'EOF'
{
  "name": "@etebar/database",
  "version": "1.0.0",
  "private": true,
  "main": "./src/index.ts",
  "types": "./src/index.ts",
  "scripts": {
    "db:generate": "prisma generate",
    "db:push": "prisma db push",
    "db:migrate": "prisma migrate dev",
    "db:studio": "prisma studio"
  },
  "dependencies": {
    "@prisma/client": "^5.0.0"
  },
  "devDependencies": {
    "prisma": "^5.0.0"
  }
}
EOF

#### کامیت:
bash
git add .
git commit -m "feat(database): create database package structure"

#### گزارش:

✅ تسک انجام شد: ایجاد ساختار database package
📝 تغییرات: package.json و پوشه‌های اولیه
💾 کامیت: feat(database): create database package structure
⏭️ تسک بعدی: جداسازی Prisma schema

---

### تسک 1.2: کپی و جداسازی Prisma schema

#### دستورات:
bash
# کپی schema فعلی از etebar
cp ../../apps/etebar/prisma/schema.prisma ./prisma/schema.prisma

# کپی migrations (اگر وجود دارد)
cp -r ../../apps/etebar/prisma/migrations ./prisma/ 2>/dev/null || true

#### تغییرات در schema.prisma:
prisma
// prisma/schema.prisma
generator client {
  provider = "prisma-client-js"
  output   = "../node_modules/.prisma/client"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

// باقی models بدون تغییر

#### کامیت:
bash
git add .
git commit -m "feat(database): add prisma schema from etebar"

#### گزارش:

✅ تسک انجام شد: کپی Prisma schema
📝 تغییرات: schema.prisma و migrations منتقل شد
💾 کامیت: feat(database): add prisma schema from etebar
⏭️ تسک بعدی: ایجاد index.ts

---

### تسک 1.3: ایجاد src/index.ts برای database

#### محتوای فایل:
typescript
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

#### دستورات:
bash
cat > src/index.ts << 'EOF'
[محتوای بالا]
EOF

#### کامیت:
bash
git add src/index.ts
git commit -m "feat(database): add prisma client export"

#### گزارش:

✅ تسک انجام شد: ایجاد index.ts
📝 تغییرات: export prisma client با singleton pattern
💾 کامیت: feat(database): add prisma client export
⏭️ Package بعدی: types

---

## Package 2: types

### تسک 2.1: ایجاد ساختار packages/types

#### دستورات:
bash
cd ../types

# ایجاد package.json
cat > package.json << 'EOF'
{
  "name": "@etebar/types",
  "version": "1.0.0",
  "private": true,
  "main": "./index.ts",
  "types": "./index.ts",
  "dependencies": {
    "@etebar/database": "workspace:*"
  }
}
EOF

#### کامیت:
bash
git add package.json
git commit -m "feat(types): create types package"

#### گزارش:

✅ تسک انجام شد: ایجاد types package
📝 تغییرات: package.json با dependency به database
💾 کامیت: feat(types): create types package
⏭️ تسک بعدی: استخراج type definitions

---

### تسک 2.2: استخراج type definitions از etebar

#### فایل‌های مورد نیاز:
bash
# کپی types موجود از etebar
cp ../../apps/etebar/types/index.ts ./index.ts 2>/dev/null || touch index.ts

#### محتوای index.ts (حداقلی):
typescript
// index.ts
import { User, Organization, Role, Permission } from '@etebar/database'

export type UserWithRoles = User & {
  roles: (Role & {
    permissions: Permission[]
  })[]
}

export type SessionUser = {
  id: string
  name: string | null
  email: string | null
  organizationId: string
  roles: string[]
  permissions: string[]
}

export * from '@etebar/database'

#### کامیت:
bash
git add index.ts
git commit -m "feat(types): add shared type definitions"

#### گزارش:

✅ تسک انجام شد: استخراج types
📝 تغییرات: type definitions مشترک
💾 کامیت: feat(types): add shared type definitions
⏭️ Package بعدی: config

---

## Package 3: config

### تسک 3.1: ایجاد packages/config

#### دستورات:
bash
cd ../config

cat > package.json << 'EOF'
{
  "name": "@etebar/config",
  "version": "1.0.0",
  "private": true,
  "main": "./index.ts",
  "types": "./index.ts"
}
EOF

#### کامیت:
bash
git add package.json
git commit -m "feat(config): create config package"

---

### تسک 3.2: استخراج constants و configs

#### محتوای index.ts:
typescript
// index.ts
export const APP_NAME = 'Etebar Platform'
export const APP_VERSION = '1.0.0'

export const ITEMS_PER_PAGE = 10
export const MAX_FILE_SIZE = 5 * 1024 * 1024 // 5MB

export const DATE_FORMAT = 'YYYY/MM/DD'
export const DATETIME_FORMAT = 'YYYY/MM/DD HH:mm'

export const ROLES = {
  SUPER_ADMIN: 'SUPER_ADMIN',
  ADMIN: 'ADMIN',
  MANAGER: 'MANAGER',
  USER: 'USER',
} as const

export const PERMISSIONS = {
  // User Management
  USER_VIEW: 'user:view',
  USER_CREATE: 'user:create',
  USER_UPDATE: 'user:update',
  USER_DELETE: 'user:delete',
  // Credit Management
  CREDIT_VIEW: 'credit:view',
  CREDIT_CREATE: 'credit:create',
  CREDIT_UPDATE: 'credit:update',
  CREDIT_DELETE: 'credit:delete',
} as const

#### کامیت:
bash
git add index.ts
git commit -m "feat(config): add shared constants and configs"

#### گزارش:

✅ تسک انجام شد: استخراج configs
📝 تغییرات: constants و configs مشترک
💾 کامیت: feat(config): add shared constants and configs
⏭️ Package بعدی: auth

---

## Package 4: auth

### تسک 4.1: ایجاد packages/auth

#### دستورات:
bash
cd ../auth

cat > package.json << 'EOF'
{
  "name": "@etebar/auth",
  "version": "1.0.0",
  "private": true,
  "main": "./index.ts",
  "types": "./index.ts",
  "dependencies": {
    "@etebar/database": "workspace:*",
    "@etebar/types": "workspace:*",
    "@etebar/config": "workspace:*",
    "next-auth": "^4.24.0",
    "bcryptjs": "^2.4.3"
  },
  "devDependencies": {
    "@types/bcryptjs": "^2.4.6"
  }
}
EOF

#### کامیت:
bash
git add package.json
git commit -m "feat(auth): create auth package"

---

### تسک 4.2: کپی auth logic از etebar

#### دستورات:
bash
# کپی فایل‌های auth
mkdir -p lib
cp ../../apps/etebar/lib/auth.ts ./lib/ 2>/dev/null || true
cp ../../apps/etebar/lib/rbac.ts ./lib/ 2>/dev/null || true

#### محتوای index.ts:
typescript
// index.ts
export * from './lib/auth'
export * from './lib/rbac'

#### کامیت:
bash
git add .
git commit -m "feat(auth): add auth and rbac logic"

#### گزارش:

✅ تسک انجام شد: استخراج auth logic
📝 تغییرات: auth و RBAC به package منتقل شد
💾 کامیت: feat(auth): add auth and rbac logic
⏭️ Package بعدی: ui

---

## Package 5: ui

### تسک 5.1: ایجاد packages/ui

#### دستورات:
bash
cd ../ui

cat > package.json << 'EOF'
{
  "name": "@etebar/ui",
  "version": "1.0.0",
  "private": true,
  "main": "./index.ts",
  "types": "./index.ts",
  "dependencies": {
    "@etebar/types": "workspace:*",
    "@etebar/config": "workspace:*",
    "react": "^18.2.0",
    "react-dom": "^18.2.0"
  },
  "peerDependencies": {
    "react": "^18.2.0",
    "react-dom": "^18.2.0"
  }
}
EOF

#### کامیت:
bash
git add package.json
git commit -m "feat(ui): create ui package"

---

### تسک 5.2: کپی UI components از etebar

#### دستورات:
bash
# کپی کامپوننت‌های مشترک
mkdir -p components
cp -r ../../apps/etebar/components/ui ./components/ 2>/dev/null || mkdir -p components/ui
cp -r ../../apps/etebar/components/common ./components/ 2>/dev/null || mkdir -p components/common
cp ../../apps/etebar/components/auth/permission-gate.tsx ./components/ 2>/dev/null || true

#### محتوای index.ts:
typescript
// index.ts
export * from './components/ui'
export * from './components/common'
export { default as PermissionGate } from './components/permission-gate'

#### کامیت:
bash
git add .
git commit -m "feat(ui): add shared UI components"

#### گزارش:

✅ تسک انجام شد: استخراج UI components
📝 تغییرات: کامپوننت‌های مشترک به package منتقل شد
💾 کامیت: feat(ui): add shared UI components
⏭️ تسک بعدی: نصب dependencies

---

## تسک نهایی: نصب dependencies و تست

### دستورات:
bash
# بازگشت به root
cd ../../..

# نصب dependencies
pnpm install

# generate prisma client
cd core/packages/database
pnpm db:generate

### کامیت:
bash
cd ../../..
git add pnpm-lock.yaml
git commit -m "chore: install dependencies for shared packages"

### گزارش:

✅ تسک انجام شد: نصب dependencies
📝 تغییرات: تمام packages نصب و آماده استفاده
💾 کامیت: chore: install dependencies for shared packages
✨ فاز 2 تکمیل شد!

---

## خلاصه فاز 2

### Packages ایجاد شده:
1. ✅ @etebar/database - Prisma client و schema
2. ✅ @etebar/types - Type definitions
3. ✅ @etebar/config - Constants و configs
4. ✅ @etebar/auth - احراز هویت و RBAC
5. ✅ @etebar/ui - کامپوننت‌های مشترک

### کامیت‌های انجام شده:
- `feat(database): create database package structure`
- `feat(database): add prisma schema from etebar`
- `feat(database): add prisma client export`
- `feat(types): create types package`
- `feat(types): add shared type definitions`
- `feat(config): create config package`
- `feat(config): add shared constants and configs`
- `feat(auth): create auth package`
- `feat(auth): add auth and rbac logic`
- `feat(ui): create ui package`
- `feat(ui): add shared UI components`
- `chore: install dependencies for shared packages`