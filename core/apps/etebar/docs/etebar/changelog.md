# Changelog

## 2026-03-23

### MVP Backend Reset
- دیتابیس پروژه از صفر و بر اساس `PROJECT_CONTEXT.md` بازطراحی شد.
- مدل‌های اصلی `Organization`, `Personnel`, `Supplier`, `Contract`, `CreditRequest`, `Introduction`, `Installment`, `PayrollExport`, `SupplierImport` اضافه یا اصلاح شدند.
- نوع قرارداد به `FACILITATION` و `ADVERTISING` اصلاح شد و فرمول کارمزد `fixedFee + variableRate% × sales` در گزارش سود و زیان اعمال شد.
- endpointهای اصلی بک‌اند برای `organizations`, `personnel`, `suppliers`, `contracts`, `credits`, `introductions`, `installments`, `payroll-export`, `supplier-import`, `profit-loss` بازنویسی شدند.
- ماژول‌های قدیمی و ناسازگار با MVP مثل `promotions` از مسیر بک‌اند حذف شدند.
- داده seed اولیه برای سازمان پایلوت، ادمین، چند پرسنل، تأمین‌کننده و قرارداد فعال اضافه شد.
- پروژه با `pnpm exec tsc --noEmit`, `pnpm prisma db seed` و `pnpm build` با موفقیت اعتبارسنجی شد.

### Release Notes
- لاگین seed:
  - email: `admin@etebar.local`
  - password: `123456`
- دیتابیس تستی فعلی با `DATABASE_URL=postgresql://etebar:etebar@localhost:5432/etebar` بالا آمده است.
- تنها هشدار باقی‌مانده در build مربوط به CSS قدیمی و deprecation مربوط به `middleware` در Next.js است.
