# فاز 1: Setup Monorepo و ساختار پایه

## هدف فاز
ایجاد ساختار monorepo با pnpm workspace و انتقال پروژه فعلی به apps/etebar

## پیش‌نیازها
- pnpm نصب باشد
- Git repository فعلی
- پروژه etebar موجود

---

## تسک 1: بررسی ساختار فعلی پروژه

### دستورات:
```bash
# بررسی ساختار فعلی
ls -la
pwd

# بررسی package.json فعلی
cat package.json

# بررسی git status
git status

### چک‌لیست:
- [ ] مسیر فعلی پروژه مشخص شد
- [ ] فایل‌های اصلی شناسایی شدند
- [ ] وضعیت git بررسی شد

### گزارش:

✅ تسک انجام شد: بررسی ساختار فعلی
📝 ساختار: [توضیح مختصر]
⏭️ تسک بعدی: ایجاد ساختار core

---

## تسک 2: ایجاد ساختار پوشه‌های core

### دستورات:
bash
# ایجاد ساختار اصلی
mkdir -p core/apps
mkdir -p core/packages/ui
mkdir -p core/packages/database
mkdir -p core/packages/auth
mkdir -p core/packages/config
mkdir -p core/packages/types
mkdir -p core/metronic

### چک‌لیست:
- [ ] پوشه core ایجاد شد
- [ ] پوشه apps ایجاد شد
- [ ] پوشه‌های packages ایجاد شدند

### کامیت:
bash
git add core/
git commit -m "chore: create monorepo folder structure"

### گزارش:

✅ تسک انجام شد: ایجاد ساختار پوشه‌ها
📝 تغییرات: ساختار core با 7 پوشه اصلی
💾 کامیت: chore: create monorepo folder structure
⏭️ تسک بعدی: ایجاد pnpm-workspace.yaml

---

## تسک 3: ایجاد pnpm-workspace.yaml

### محتوای فایل:
yaml
packages:
  - 'apps/*'
  - 'packages/*'

### دستورات:
bash
# ایجاد فایل در root پروژه (خارج از core)
cat > pnpm-workspace.yaml << 'EOF'
packages:
  - 'core/apps/*'
  - 'core/packages/*'
EOF

### چک‌لیست:
- [ ] فایل pnpm-workspace.yaml ایجاد شد
- [ ] مسیرهای صحیح تنظیم شدند

### کامیت:
bash
git add pnpm-workspace.yaml
git commit -m "chore: setup pnpm workspace configuration"

### گزارش:

✅ تسک انجام شد: تنظیم pnpm workspace
📝 تغییرات: فایل pnpm-workspace.yaml با 2 مسیر
💾 کامیت: chore: setup pnpm workspace configuration
⏭️ تسک بعدی: ایجاد package.json ریشه

---

## تسک 4: ایجاد package.json ریشه monorepo

### محتوای فایل:
json
{
  "name": "etebar-platform",
  "version": "1.0.0",
  "private": true,
  "description": "Multi-app platform for Etebar and Payroll systems",
  "scripts": {
    "dev:etebar": "pnpm --filter etebar dev",
    "dev:payroll": "pnpm --filter payroll dev",
    "build:etebar": "pnpm --filter etebar build",
    "build:payroll": "pnpm --filter payroll build",
    "build:all": "pnpm -r build",
    "lint": "pnpm -r lint",
    "clean": "pnpm -r clean"
  },
  "engines": {
    "node": ">=18.0.0",
    "pnpm": ">=8.0.0"
  }
}

### دستورات:
bash
# ایجاد فایل در root
cat > package.json << 'EOF'
[محتوای بالا]
EOF

### چک‌لیست:
- [ ] package.json ریشه ایجاد شد
- [ ] اسکریپت‌های dev و build تنظیم شدند

### کامیت:
bash
git add package.json
git commit -m "chore: add root package.json for monorepo"

### گزارش:

✅ تسک انجام شد: ایجاد package.json ریشه
📝 تغییرات: اسکریپت‌های dev و build برای هر دو app
💾 کامیت: chore: add root package.json for monorepo
⏭️ تسک بعدی: انتقال پروژه به apps/etebar

---

## تسک 5: انتقال پروژه فعلی به core/apps/etebar

### دستورات:
bash
# کپی تمام فایل‌های پروژه به apps/etebar (به جز node_modules و .next)
rsync -av --progress \
  --exclude 'node_modules' \
  --exclude '.next' \
  --exclude 'core' \
  --exclude '.git' \
  --exclude 'pnpm-workspace.yaml' \
  ./ core/apps/etebar/

# بررسی انتقال
ls -la core/apps/etebar/

### چک‌لیست:
- [ ] تمام فایل‌های پروژه کپی شدند
- [ ] node_modules و .next کپی نشدند
- [ ] ساختار app در apps/etebar صحیح است

### کامیت:
bash
git add core/apps/etebar/
git commit -m "feat: move existing project to apps/etebar"

### گزارش:

✅ تسک انجام شد: انتقال پروژه به apps/etebar
📝 تغییرات: کل پروژه etebar به monorepo منتقل شد
💾 کامیت: feat: move existing project to apps/etebar
⏭️ تسک بعدی: تنظیم package.json برای etebar

---

## تسک 6: تنظیم package.json برای apps/etebar

### دستورات:
bash
# ویرایش package.json در apps/etebar
cd core/apps/etebar

### تغییرات لازم در package.json:
json
{
  "name": "etebar",
  "version": "1.0.0",
  "private": true,
  ...
}

### چک‌لیست:
- [ ] نام package به "etebar" تغییر کرد
- [ ] فیلد private: true تنظیم شد
- [ ] scripts موجود حفظ شدند

### کامیت:
bash
git add core/apps/etebar/package.json
git commit -m "chore: update etebar package.json for monorepo"

### گزارش:

✅ تسک انجام شد: تنظیم package.json برای etebar
📝 تغییرات: نام و تنظیمات package به‌روز شد
💾 کامیت: chore: update etebar package.json for monorepo
⏭️ تسک بعدی: نصب dependencies

---

## تسک 7: نصب dependencies و تست

### دستورات:
bash
# بازگشت به root
cd ../../..

# نصب dependencies
pnpm install

# تست اجرای etebar
pnpm dev:etebar

### چک‌لیست:
- [ ] pnpm install بدون خطا اجرا شد
- [ ] node_modules در root و apps/etebar ایجاد شد
- [ ] dev server اجرا می‌شود

### نکته:
اگر dev server اجرا شد، با Ctrl+C متوقفش کن.

### کامیت:
bash
git add pnpm-lock.yaml
git commit -m "chore: install dependencies for monorepo"

### گزارش:

✅ تسک انجام شد: نصب dependencies و تست
📝 تغییرات: dependencies نصب شد، etebar اجرا می‌شود
💾 کامیت: chore: install dependencies for monorepo
⏭️ تسک بعدی: ایجاد .gitignore مناسب

---

## تسک 8: به‌روزرسانی .gitignore

### محتوای اضافه به .gitignore:

# Monorepo
node_modules/
.next/
.turbo/
dist/
build/

# Packages
core/packages/*/dist
core/packages/*/node_modules

# Apps
core/apps/*/node_modules
core/apps/*/.next
core/apps/*/dist

# Logs
*.log
pnpm-debug.log*

### دستورات:
bash
# اضافه کردن به .gitignore موجود
cat >> .gitignore << 'EOF'
[محتوای بالا]
EOF

### کامیت:
bash
git add .gitignore
git commit -m "chore: update gitignore for monorepo structure"

### گزارش:

✅ تسک انجام شد: به‌روزرسانی .gitignore
📝 تغییرات: قوانین ignore برای monorepo اضافه شد
💾 کامیت: chore: update gitignore for monorepo structure
⏭️ تسک بعدی: ایجاد README

---

## تسک 9: ایجاد README.md برای monorepo

### محتوای فایل:
markdown
# Etebar Platform - Multi-App Monorepo

پلتفرم یکپارچه شامل:
- **Etebar**: سامانه کسر از حقوق
- **Payroll**: سامانه فیش حقوقی

## ساختار پروژه
core/
├── apps/
│   ├── etebar/      # سامانه کسر از حقوق
│   └── payroll/     # سامانه فیش حقوقی (در حال توسعه)
└── packages/        # ماژول‌های مشترک (در حال توسعه)


## دستورات

### Development
```bash
pnpm dev:etebar    # اجرای app اعتبار
pnpm dev:payroll   # اجرای app فیش حقوقی
```

### Build
```bash
pnpm build:etebar  # بیلد app اعتبار
pnpm build:all     # بیلد همه apps
```

## نیازمندی‌ها
- Node.js >= 18
- pnpm >= 8

### دستورات:
bash
cat > README.md << 'EOF'
[محتوای بالا]
EOF

### کامیت:
bash
git add README.md
git commit -m "docs: add monorepo README"

### گزارش:

✅ تسک انجام شد: ایجاد README
📝 تغییرات: مستندات اولیه monorepo
💾 کامیت: docs: add monorepo README
✨ فاز 1 تکمیل شد!

---

## خلاصه فاز 1

### تغییرات انجام شده:
1. ✅ ساختار monorepo ایجاد شد
2. ✅ pnpm workspace تنظیم شد
3. ✅ پروژه etebar به apps/ منتقل شد
4. ✅ package.json ریشه و etebar تنظیم شدند
5. ✅ dependencies نصب و تست شدند
6. ✅ .gitignore و README به‌روز شدند

### کامیت‌های انجام شده:
- `chore: create monorepo folder structure`
- `chore: setup pnpm workspace configuration`
- `chore: add root package.json for monorepo`
- `feat: move existing project to apps/etebar`
- `chore: update etebar package.json for monorepo`
- `chore: install dependencies for monorepo`
- `chore: update gitignore for monorepo structure`
- `docs: add monorepo README`