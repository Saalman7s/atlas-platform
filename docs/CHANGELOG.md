# Changelog

All notable changes to the Atlas Platform project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added - Payroll Management System (2025-01-XX)

#### Database Schema
- Created `MonthlyPayroll` model with fields: month, year, workDays, status (draft/finalized/paid), contract relation
- Created `PayrollItem` model with 50+ fields covering:
  - Personnel data (firstName, lastName, nationalCode, personnelCode, etc.)
  - Wage components (basicWage, housingAllowance, childAllowance, etc.)
  - Benefits (overtime, bonus, commission, etc.)
  - Deductions (insurance, tax, loan, advance, etc.)
  - Gas card allowances (foodAllowance, transportAllowance, schoolAllowance)
  - Calculated totals (totalIncome, totalDeductions, netPay)
- Created `PayrollConfig` model for calculation constants
- Synced schemas in canonical location (`packages/core/database/prisma/payroll/`) and app-local copy (`apps/payroll/prisma/`)
- Generated Prisma client to `@prisma/payroll-client`

#### Excel Import System
- Implemented parser for "حقوق فروردین" sheet (62 columns):
  - Personnel identification fields
  - All wage and benefit components
  - All deduction types
  - Calculated totals
- Implemented parser for "گازکارت فروردین" sheet (29 columns):
  - Food allowance (بن کارت)
  - Transport allowance (گاز کارت)
  - School allowance
- Auto-detection of month/year from Excel header row
- Matching logic for gas card data by lastName
- Robust error handling for missing or malformed data

#### API Endpoints
- `POST /api/monthly-payroll/import` - Import Excel file with contract selection
- `GET /api/monthly-payroll` - List all monthly payrolls with filters (month, year, status, contract)
- `GET /api/monthly-payroll/[id]` - Get detailed payroll with all items
- `PATCH /api/monthly-payroll/[id]` - Update status (draft → finalized → paid)
- `DELETE /api/monthly-payroll/[id]` - Delete draft records (prevents deletion of finalized/paid)

#### UI Pages (Metronic-compliant)
- `/dashboard/monthly-payroll` - List page with:
  - Card layout showing month/year, status badges, contract info
  - Filters for month, year, status, contract
  - Import button opening sheet component
  - Status badges using correct Metronic variants (success/warning/info)
- `/dashboard/monthly-payroll/[id]` - Detail page with:
  - KPI cards showing total income, total deductions, net pay
  - Personnel table with all payroll items
  - Sortable columns
  - Status update actions
  - Delete action (draft only)
- Import sheet component with:
  - Drag-and-drop file upload
  - Contract selection dropdown
  - Progress indicator
  - Success/error toast notifications

#### UI Components
- Copied from etebar to payroll: badge, dialog, form, label, select, sheet, table, toast, dropdown-menu, alert, skeleton, progress, separator, scroll-area
- All components follow Metronic guidelines with proper source comments
- Updated menu with Calendar icon for "حقوق ماهانه"

#### Documentation
- Created `docs/payroll/NEXT_STEPS.md` with comprehensive continuation plan:
  - Setup instructions (database migration, environment variables)
  - Testing procedures
  - Feature roadmap (export, detailed view, edit, workflow, reporting)
  - Code examples for each planned feature
  - Troubleshooting guide
  - Metronic compliance checklist

### Technical Details
- All UI follows `docs/core/TEMPLATE.md` Metronic guidelines
- Source comments present in all copied files
- RTL support with proper Tailwind classes (ps-4, me-2)
- Persian date handling ready (infrastructure in place)
- TypeScript strict mode with zero errors
- Proper error handling and loading states
- Toast notifications using Metronic Alert component pattern

### Sample Data
- Excel file: `docs/payroll/فایل حقوق 140501 فروردین1405- 106355.xlsx`
- 161 personnel records
- Month: فروردین (1)
- Year: 1405
- 62 columns in main sheet, 29 columns in gas card sheet

---

## Notes

- This changelog follows the Conventional Commits format used in the project
- Each entry should include the scope (app/package name) and type (feat/fix/refactor/docs/chore)
- Breaking changes should be clearly marked with `BREAKING CHANGE:` prefix
