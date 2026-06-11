# Turborepo Integration - Legacy Documentation

⚠️ **این سند مربوط به integration اولیه Turborepo است.**

برای pipeline جدید به `TURBOREPO_V2.md` مراجعه کنید.

---

## وضعیت فعلی

✅ Turborepo با موفقیت integrate شده و کار می‌کند.

### نتایج:
- Build time با cache: 86ms (FULL TURBO)
- Build time بدون cache: ~4.9s
- Dependency graph صحیح
- NestJS build مشکلش حل شد

---

## مشکلات حل‌شده

### 1. NestJS Build Issue
**مشکل:** `dist/` ساخته نمی‌شد
**علت:** `incremental: true` در tsconfig
**حل:** حذف incremental + اضافه clean script

### 2. TypeScript Deprecation
**مشکل:** `ignoreDeprecations: "6.0"` با TS 5.9.3 کار نمی‌کرد
**حل:** حذف این option

### 3. Package Exports
**مشکل:** Turborepo نمی‌تونست modules را resolve کنه
**حل:** اضافه `exports` field به package.json

---

## تنظیمات فعلی

### turbo.json
```json
{
  "tasks": {
    "build": {
      "dependsOn": ["^build"],
      "outputs": ["dist/**", ".next/**", "build/**"]
    }
  }
}
```

### Docker
- pnpm@10.33.0
- turbo.json mounted در dev
- Command ساده‌شده با Turborepo

---

## Migration به V2

برای استفاده از features جدید (Docker Bake, Selective Deploy):
1. بخوان `TURBOREPO_V2.md`
2. بخوان `TURBOREPO_SUMMARY.md`
3. دنبال کن Phase 1-4

---

## دستورات فعلی

```bash
# Build با Turborepo
pnpm turbo run build

# Build یک package
pnpm turbo run build --filter=@atlas/etebar

# Force rebuild
pnpm turbo run build --force

# Clean
cd services/ai-print-api && pnpm clean
```
