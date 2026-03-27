# فاز 3: Refactor App اعتبار (Etebar)

## هدف فاز
تبدیل app etebar برای استفاده از shared packages و آماده‌سازی برای معماری multi-app

## پیش‌نیاز
✅ فاز 1 و 2 تکمیل شده باشد
✅ تمام packages در core/packages آماده باشد

---

## بخش 1: آپدیت package.json و dependencies

### تسک 1.1: آپدیت package.json در apps/etebar

#### دستورات:
```bash
cd core/apps/etebar

#### تغییرات در package.json:
باید dependencies زیر را اضافه کنی:

json
{
  "dependencies": {
    "@etebar/database": "workspace:*",
    "@etebar/types": "workspace:*",
    "@etebar/config": "workspace:*",
    "@etebar/auth": "workspace:*",
    "@etebar/ui": "workspace:*"
  }
}

#### دستور اجرا:
bash
# باز کردن package.json و اضافه کردن dependencies بالا
# سپس:
cd ../../..
pnpm install

#### کامیت:
bash
git add core/apps/etebar/package.json pnpm-lock.yaml
git commit -m "refactor(etebar): add workspace dependencies"

#### گزارش:

✅ تسک 1.1 انجام شد: آپدیت dependencies
📝 تغییرات: اضافه شدن 5 workspace package
💾 کامیت: refactor(etebar): add workspace dependencies
⏭️ تسک بعدی: حذف Prisma از etebar

---

### تسک 1.2: حذف Prisma از etebar (منتقل شده به database package)

#### دستورات:
bash
cd core/apps/etebar

# حذف پوشه prisma (اکنون در packages/database است)
rm -rf prisma

# حذف prisma dependencies از package.json
# باید این خطوط را حذف کنی:
# "@prisma/client": "^5.0.0"
# "prisma": "^5.0.0"

#### آپدیت package.json:
حذف این دو خط از dependencies و devDependencies

#### کامیت:
bash
git add .
git commit -m "refactor(etebar): remove prisma (moved to database package)"

#### گزارش:

✅ تسک 1.2 انجام شد: حذف Prisma
📝 تغییرات: prisma folder و dependencies حذف شد
💾 کامیت: refactor(etebar): remove prisma (moved to database package)
⏭️ بخش بعدی: Refactor imports

---

## بخش 2: Refactor Database Imports

### تسک 2.1: پیدا کردن تمام فایل‌هایی که از Prisma استفاده می‌کنند

#### دستورات:
bash
cd core/apps/etebar

# پیدا کردن فایل‌های با import از @prisma/client
grep -r "from '@prisma/client'" --include="*.ts" --include="*.tsx" . | cut -d: -f1 | sort -u > /tmp/prisma-files.txt

# پیدا کردن فایل‌های با import از lib/prisma یا lib/db
grep -r "from.*lib/prisma\|from.*lib/db" --include="*.ts" --include="*.tsx" . | cut -d: -f1 | sort -u >> /tmp/prisma-files.txt

cat /tmp/prisma-files.txt | sort -u

#### گزارش:

✅ تسک 2.1 انجام شد: شناسایی فایل‌ها
📝 لیست فایل‌ها در /tmp/prisma-files.txt
⏭️ تسک بعدی: تغییر imports

---

### تسک 2.2: تغییر imports در فایل‌های API routes

#### الگوی تغییر:
typescript
// قبل:
import { prisma } from '@/lib/prisma'
import { PrismaClient, User } from '@prisma/client'

// بعد:
import { prisma, User } from '@etebar/database'

#### فایل‌های هدف (مثال):
- `app/api/users/route.ts`
- `app/api/credits/route.ts`
- `app/api/contracts/route.ts`
- `app/api/installments/route.ts`
- تمام فایل‌های دیگر در `app/api/**/*.ts`

#### دستورات:
bash
# جایگزینی خودکار (با احتیاط!)
find app/api -name "*.ts" -type f -exec sed -i '' \
  "s|from '@prisma/client'|from '@etebar/database'|g" {} \;

find app/api -name "*.ts" -type f -exec sed -i '' \
  "s|from '@/lib/prisma'|from '@etebar/database'|g" {} \;

find app/api -name "*.ts" -type f -exec sed -i '' \
  "s|from '~/lib/prisma'|from '@etebar/database'|g" {} \;

#### کامیت:
bash
git add app/api
git commit -m "refactor(etebar): update database imports in API routes"

#### گزارش:

✅ تسک 2.2 انجام شد: تغییر imports در API routes
📝 تغییرات: تمام API routes به @etebar/database متصل شدند
💾 کامیت: refactor(etebar): update database imports in API routes
⏭️ تسک بعدی: تغییر imports در lib files

---

### تسک 2.3: تغییر imports در lib files

#### فایل‌های هدف:
- `lib/auth.ts` (اگر هنوز وجود دارد)
- `lib/rbac.ts` (اگر هنوز وجود دارد)
- سایر فایل‌های lib که از prisma استفاده می‌کنند

#### دستورات:
bash
find lib -name "*.ts" -type f -exec sed -i '' \
  "s|from '@prisma/client'|from '@etebar/database'|g" {} \;

find lib -name "*.ts" -type f -exec sed -i '' \
  "s|from '@/lib/prisma'|from '@etebar/database'|g" {} \;

#### کامیت:
bash
git add lib
git commit -m "refactor(etebar): update database imports in lib files"

#### گزارش:

✅ تسک 2.3 انجام شد: تغییر imports در lib
📝 تغییرات: lib files به @etebar/database متصل شدند
💾 کامیت: refactor(etebar): update database imports in lib files
⏭️ بخش بعدی: Refactor Auth

---

## بخش 3: Refactor Auth و RBAC

### تسک 3.1: حذف lib/auth.ts و lib/rbac.ts (منتقل شده به auth package)

#### دستورات:
bash
cd core/apps/etebar

# بررسی وجود فایل‌ها
ls -la lib/auth.ts lib/rbac.ts 2>/dev/null || echo "فایل‌ها وجود ندارند"

# حذف فایل‌ها (اگر وجود دارند)
rm -f lib/auth.ts lib/rbac.ts

#### کامیت:
bash
git add lib
git commit -m "refactor(etebar): remove auth files (moved to auth package)"

#### گزارش:

✅ تسک 3.1 انجام شد: حذف auth files
📝 تغییرات: auth.ts و rbac.ts حذف شدند
💾 کامیت: refactor(etebar): remove auth files (moved to auth package)
⏭️ تسک بعدی: تغییر auth imports

---

### تسک 3.2: تغییر auth imports در تمام فایل‌ها

#### الگوی تغییر:
typescript
// قبل:
import { getServerSession } from '@/lib/auth'
import { checkPermission } from '@/lib/rbac'

// بعد:
import { getServerSession, checkPermission } from '@etebar/auth'

#### دستورات:
bash
# جایگزینی در تمام فایل‌ها
find . -name "*.ts" -o -name "*.tsx" | xargs sed -i '' \
  "s|from '@/lib/auth'|from '@etebar/auth'|g"

find . -name "*.ts" -o -name "*.tsx" | xargs sed -i '' \
  "s|from '@/lib/rbac'|from '@etebar/auth'|g"

find . -name "*.ts" -o -name "*.tsx" | xargs sed -i '' \
  "s|from '~/lib/auth'|from '@etebar/auth'|g"

find . -name "*.ts" -o -name "*.tsx" | xargs sed -i '' \
  "s|from '~/lib/rbac'|from '@etebar/auth'|g"

#### کامیت:
bash
git add .
git commit -m "refactor(etebar): update auth imports to use auth package"

#### گزارش:

✅ تسک 3.2 انجام شد: تغییر auth imports
📝 تغییرات: تمام فایل‌ها به @etebar/auth متصل شدند
💾 کامیت: refactor(etebar): update auth imports to use auth package
⏭️ بخش بعدی: Refactor Types

---

## بخش 4: Refactor Types

### تسک 4.1: حذف types/index.ts (منتقل شده به types package)

#### دستورات:
bash
cd core/apps/etebar

# حذف پوشه types
rm -rf types

#### کامیت:
bash
git add .
git commit -m "refactor(etebar): remove types folder (moved to types package)"

#### گزارش:

✅ تسک 4.1 انجام شد: حذف types folder
📝 تغییرات: types folder حذف شد
💾 کامیت: refactor(etebar): remove types folder (moved to types package)
⏭️ تسک بعدی: تغییر type imports

---

### تسک 4.2: تغییر type imports

#### الگوی تغییر:
typescript
// قبل:
import type { UserWithRoles } from '@/types'
import type { User } from '@prisma/client'

// بعد:
import type { UserWithRoles, User } from '@etebar/types'

#### دستورات:
bash
find . -name "*.ts" -o -name "*.tsx" | xargs sed -i '' \
  "s|from '@/types'|from '@etebar/types'|g"

find . -name "*.ts" -o -name "*.tsx" | xargs sed -i '' \
  "s|from '~/types'|from '@etebar/types'|g"

#### کامیت:
bash
git add .
git commit -m "refactor(etebar): update type imports to use types package"

#### گزارش:

✅ تسک 4.2 انجام شد: تغییر type imports
📝 تغییرات: تمام type imports به @etebar/types متصل شدند
💾 کامیت: refactor(etebar): update type imports to use types package
⏭️ بخش بعدی: Refactor Config

---

## بخش 5: Refactor Config و Constants

### تسک 5.1: شناسایی فایل‌های config

#### دستورات:
bash
cd core/apps/etebar

# پیدا کردن فایل‌های constants یا config
find . -name "constants.ts" -o -name "config.ts" | grep -v node_modules

#### گزارش:

✅ تسک 5.1 انجام شد: شناسایی config files
📝 لیست فایل‌های config پیدا شد
⏭️ تسک بعدی: انتقال constants

---

### تسک 5.2: تغییر imports از constants

#### الگوی تغییر:
typescript
// قبل:
import { ROLES, PERMISSIONS } from '@/lib/constants'

// بعد:
import { ROLES, PERMISSIONS } from '@etebar/config'

#### دستورات:
bash
find . -name "*.ts" -o -name "*.tsx" | xargs sed -i '' \
  "s|from '@/lib/constants'|from '@etebar/config'|g"

find . -name "*.ts" -o -name "*.tsx" | xargs sed -i '' \
  "s|from '@/constants'|from '@etebar/config'|g"

# حذف فایل constants (اگر وجود دارد)
rm -f lib/constants.ts constants.ts

#### کامیت:
bash
git add .
git commit -m "refactor(etebar): update config imports and remove local constants"

#### گزارش:

✅ تسک 5.2 انجام شد: تغییر config imports
📝 تغییرات: constants به @etebar/config منتقل شد
💾 کامیت: refactor(etebar): update config imports and remove local constants
⏭️ بخش بعدی: Refactor UI Components

---

## بخش 6: Refactor UI Components

### تسک 6.1: شناسایی کامپوننت‌های مشترک که باید از ui package استفاده کنند

#### دستورات:
bash
cd core/apps/etebar

# لیست کامپوننت‌های ui و common
ls -la components/ui 2>/dev/null || echo "پوشه ui وجود ندارد"
ls -la components/common 2>/dev/null || echo "پوشه common وجود ندارد"

#### گزارش:

✅ تسک 6.1 انجام شد: شناسایی UI components
📝 لیست کامپوننت‌های موجود
⏭️ تسک بعدی: حذف کامپوننت‌های تکراری

---

### تسک 6.2: حذف کامپوننت‌های منتقل شده به ui package

#### دستورات:
bash
# حذف کامپوننت‌هایی که در ui package هستند
rm -rf components/ui 2>/dev/null || true
rm -rf components/common 2>/dev/null || true
rm -f components/auth/permission-gate.tsx 2>/dev/null || true

#### کامیت:
bash
git add components
git commit -m "refactor(etebar): remove UI components (moved to ui package)"

#### گزارش:

✅ تسک 6.2 انجام شد: حذف UI components
📝 تغییرات: کامپوننت‌های مشترک حذف شدند
💾 کامیت: refactor(etebar): remove UI components (moved to ui package)
⏭️ تسک بعدی: تغییر UI imports

---

### تسک 6.3: تغییر UI component imports

#### الگوی تغییر:
typescript
// قبل:
import { Button } from '@/components/ui/button'
import { PermissionGate } from '@/components/auth/permission-gate'

// بعد:
import { Button, PermissionGate } from '@etebar/ui'

#### دستورات:
bash
# تغییر imports کامپوننت‌های ui
find . -name "*.tsx" | xargs sed -i '' \
  "s|from '@/components/ui/|from '@etebar/ui' // |g"

find . -name "*.tsx" | xargs sed -i '' \
  "s|from '@/components/common/|from '@etebar/ui' // |g"

find . -name "*.tsx" | xargs sed -i '' \
  "s|from '@/components/auth/permission-gate'|from '@etebar/ui'|g"

**نکته مهم**: این sed commands ممکن است نیاز به تنظیم دستی داشته باشند. باید هر فایل را چک کنی.

#### کامیت:
bash
git add .
git commit -m "refactor(etebar): update UI component imports"

#### گزارش:

✅ تسک 6.3 انجام شد: تغییر UI imports
📝 تغییرات: imports به @etebar/ui تغییر کردند
💾 کامیت: refactor(etebar): update UI component imports
⚠️ توجه: ممکن است نیاز به تنظیم دستی imports باشد
⏭️ بخش بعدی: تست و بررسی

---

## بخش 7: تست و بررسی نهایی

### تسک 7.1: Build و Type Check

#### دستورات:
bash
cd core/apps/etebar

# Type check
pnpm tsc --noEmit

# Build
pnpm build

#### اگر خطا داشت:
1. خطاها را یادداشت کن
2. فایل‌های مشکل‌دار را شناسایی کن
3. imports را دستی تصحیح کن
4. دوباره build کن

#### گزارش:

✅/❌ تسک 7.1: Build check
📝 نتیجه: [موفق / خطاها]
⏭️ تسک بعدی: تست runtime

---

### تسک 7.2: تست Development Server

#### دستورات:
bash
# راه‌اندازی dev server (دستی توسط کاربر)
pnpm dev

#### چک‌لیست تست:
- [ ] صفحه لاگین باز می‌شود
- [ ] لاگین کار می‌کند
- [ ] Dashboard لود می‌شود
- [ ] لیست کاربران کار می‌کند
- [ ] لیست اعتبارات کار می‌کند
- [ ] هیچ خطای console وجود ندارد

#### گزارش:

✅ تسک 7.2 انجام شد: تست dev server
📝 نتیجه: [تمام تست‌ها موفق / مشکلات]
⏭️ تسک نهایی: کامیت نهایی

---

### تسک 7.3: کامیت نهایی فاز 3

#### دستورات:
bash
cd core

# اگر تغییرات دستی داشتی
git add apps/etebar
git commit -m "refactor(etebar): final fixes and adjustments"

#### گزارش نهایی:

✅ فاز 3 تکمیل شد!

📊 خلاصه تغییرات:
- ✅ Database imports → @etebar/database
- ✅ Auth imports → @etebar/auth
- ✅ Type imports → @etebar/types
- ✅ Config imports → @etebar/config
- ✅ UI imports → @etebar/ui
- ✅ Prisma folder حذف شد
- ✅ Local auth/types/constants حذف شدند
- ✅ Build موفق
- ✅ Dev server کار می‌کند

💾 کامیت‌های انجام شده: 11 کامیت
⏭️ آماده برای فاز 4: ایجاد App فیش حقوقی

---

## نکات مهم برای اجرا

1. **قبل از هر تسک**: وضعیت git را چک کن (`git status`)
2. **بعد از هر کامیت**: بررسی کن که فایل‌های درست commit شده‌اند
3. **اگر sed کار نکرد**: imports را دستی تغییر بده
4. **اگر build خطا داد**: ابتدا type errors را حل کن
5. **قبل از فاز 4**: مطمئن شو etebar کامل کار می‌کند