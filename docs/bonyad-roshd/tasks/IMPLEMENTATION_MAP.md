# نقشهٔ پیاده‌سازی — بonyad-roshd

## کارت‌های پیشنهادی (فاز ۰)

| کارت | عنوان | وضعیت |
|------|-------|-------|
| BNY-01 | اسکلت اپ: کپی `apps/mizban` → `apps/bonyad-roshd` | ✅ |
| BNY-02 | branding در `config/branding.ts` (الگوی payroll) | ✅ |
| BNY-03 | health route از `apps/etebar` | ✅ |
| BNY-04 | Prisma schema + `prisma.config.bonyad-roshd.ts` | ✅ |
| BNY-05 | `db:generate:bonyad-roshd` در `db:generate:all` | ✅ |
| BNY-06 | typecheck + build | ✅ (`pnpm typecheck`: 45/45؛ build بنیاد موفق) |
| BNY-07 | compose dev/prod + پورت | ✅ dev روی ۳۰۲۱؛ prod profile روی ۳۰۱۹ پشت reverse proxy |
| BNY-08 | PR اول (اسکلت + پلن) | ✅ شاخه push شده؛ PR را مالک مخزن باز می‌کند |

## پورت ماژول میزبان

| کارت | عنوان | وضعیت |
|------|-------|-------|
| HOST-01 | تعیین مرز و قرارداد پورت | ✅ طرح در `features/hosting-port.md` |
| HOST-02 | استخراج tenant scope و role mapping خالص | ✅ `apps/mizban/lib/tenant-scope.ts` مصرف‌کنندهٔ `@atlas/hosting/core` است |
| HOST-03 | افزودن `packages/features/hosting` و workspace glob | ✅ |
| HOST-04 | provider/switcher، gallery ساختگی و typecheck feature | ✅ |
| HOST-05 | schema بنیاد و migration عضویت‌ها در شاخهٔ مستقل هسته | ✅ schema/client آماده؛ migration روی DB توسعه اعمال و یک membership backfill تأیید شد |
| HOST-06 | اتصال adapterهای Mizban و Bonyad | ✅ scope خالص در Mizban مشترک؛ Bonyad tenant API، switcher و انتخاب امن سازمان وصل است |
| HOST-07 | API امن مدیریت عضویت و UI مدیریت کاربران سازمان | ✅ افزودن/تغییر نقش/غیرفعال‌سازی؛ محافظت از آخرین مدیر فعال |

## پوستهٔ موبایل (تعهد Q7)

| کارت | عنوان | وضعیت |
|------|-------|-------|
| MOB-01 | bottom-nav واکنش‌گرا با خانه/اعضای سازمان، حالت فعال و safe-area موبایل | ✅ |
| MOB-02 | انتقال مدیریت اعضا به مسیر مستقل `/dashboard/members` و دسترسی از ناوبری موبایل | ✅ |

## فاز بعدی

قابلیت‌های دامنه باید از سند مرجع بنیاد در مخزن عملیات استخراج شوند؛ این مخزن فقط پیوند و خلاصهٔ آن سند را دارد. تا قبل از استخراج نیازها، ماژول دامنه‌ای جدید حدس زده نمی‌شود.
```
