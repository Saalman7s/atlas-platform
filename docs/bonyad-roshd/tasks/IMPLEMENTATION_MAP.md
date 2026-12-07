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
| BNY-07 | compose dev/prod + پورت | 🟡 dev حاضر؛ prod compose در این مخزن ثبت نشده |
| BNY-08 | PR اول (اسکلت + پلن) | ✅ شاخه push شده؛ PR را مالک مخزن باز می‌کند |

## پورت ماژول میزبان

| کارت | عنوان | وضعیت |
|------|-------|-------|
| HOST-01 | تعیین مرز و قرارداد پورت | ✅ طرح در `features/hosting-port.md` |
| HOST-02 | استخراج tenant scope و role mapping خالص | ✅ `apps/mizban/lib/tenant-scope.ts` مصرف‌کنندهٔ `@atlas/hosting/core` است |
| HOST-03 | افزودن `packages/features/hosting` و workspace glob | ✅ |
| HOST-04 | provider/switcher، gallery ساختگی و typecheck feature | ✅ |
| HOST-05 | schema بنیاد و migration عضویت‌ها در شاخهٔ مستقل هسته | ✅ تأیید کاربر؛ schema معتبر و client تولید شده |
| HOST-06 | اتصال adapterهای Mizban و Bonyad | 🟡 scope در Mizban مشترک؛ Bonyad tenant API و switcher وصل است |
| HOST-07 | API امن مدیریت عضویت و UI مدیریت کاربران سازمان | ✅ افزودن/تغییر نقش/غیرفعال‌سازی؛ محافظت از آخرین مدیر فعال |

## فاز ۱ (پس از قفل Q1–Q7)

جزئیات در پلن بنیاد (بخش «فاز ۱») — باید توسط agent قوی استخراج شود.
```
