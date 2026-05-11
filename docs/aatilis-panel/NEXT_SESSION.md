# Aatilis Panel Migration - Phase 3 Continuation

## Context
پروژه Aatilis Panel از `/home/saeed/projects/panel` به Atlas Platform monorepo
منتقل شده است.

## Completed Phases
- ✅ **Phase 1**: Setup Infrastructure (1111 files migrated, 5 workspace
packages created)
- ✅ **Phase 2**: Build & Configuration (18 database models, Docker running on
port 3005)

## Current Status
- **App Location**: `apps/aatilis-panel/`
- **Database**: `aatilis_db` (18 tables created)
- **Prisma Client**: `@prisma/aatilis-client`
- **Docker Container**: `atlas-aatilis-panel-dev` (Running, Ready in 934ms)
- **URL**: http://localhost:3005 (redirects to /signin)
- **No errors in logs**

## Documentation
Read these files first:
1. `docs/aatilis-panel/migration/OVERVIEW.md` - کلیت پروژه
2. `docs/aatilis-panel/migration/PHASE_01_SUMMARY.md` - فاز ۱
3. `docs/aatilis-panel/migration/PHASE_02_SUMMARY.md` - فاز ۲
4. `docs/etebar/` - الگوی مرجع برای پیاده‌سازی
5. `docs/core/AGENT_TEMPLATE.md` - قوانین UI و Metronic

## Next Tasks (Phase 3)
1. **Authentication Setup**
    - پیکربندی NextAuth با `@atlas/auth`
    - ایجاد seed script برای admin user
    - تست login flow

2. **Environment Variables**
    - ایجاد `.env.example` کامل
    - مستندسازی متغیرها

3. **API Integration Testing**
    - تست `@aatilis/aapanel`, `@aatilis/iranserver`, `@aatilis/zibal`,
`@aatilis/sms`

4. **UI Verification**
    - تست routes و Metronic components

## Important Notes
- همیشه از etebar به عنوان الگو استفاده کن
- Metronic UI را حفظ کن (قوانین در `docs/core/AGENT_TEMPLATE.md`)
- Docker containers بالا هستند، دسترسی کامل داری
- تمام تغییرات را مستند کن در `docs/aatilis-panel/migration/
PHASE_03_SUMMARY.md`

## Commands
```bash
# View logs
docker logs -f atlas-aatilis-panel-dev

# Database
export AATILIS_DATABASE_URL="postgresql://atlas:atlas@localhost:5432/
aatilis_db"
pnpm --filter @atlas/database db:push:aatilis

# TypeScript check
cd apps/aatilis-panel && npx tsc --noEmit

شروع کن با Phase 3: Authentication Setup
