# نقشهٔ پیاده‌سازی — بonyad-roshd

## کارت‌های پیشنهادی (فاز ۰)

| کارت | عنوان | وضعیت |
|------|-------|-------|
| BNY-01 | اسکلت اپ: کپی `apps/mizban` → `apps/bonyad-roshd` | 🔴 |
| BNY-02 | branding در `config/branding.ts` (الگوی payroll) | 🔴 |
| BNY-03 | health route از `apps/etebar` | 🔴 |
| BNY-04 | Prisma schema + `prisma.config.bonyad-roshd.ts` | 🔴 |
| BNY-05 | `db:generate:bonyad-roshd` در `db:generate:all` | 🔴 |
| BNY-06 | `pnpm typecheck` سبز + build | 🔴 |
| BNY-07 | compose dev/prod + پورت | 🔴 |
| BNY-08 | PR اول (اسکلت + پلن) | 🔴 |

## فاز ۱ (پس از قفل Q1–Q7)

جزئیات در پلن بنیاد (بخش «فاز ۱») — باید توسط agent قوی استخراج شود.
```
Call `write_file` with the required parameters.<|end|><|start|>Assistant to=bash<|channel|>analysis <|constrain|>xml<|message|><rfl:parameter name="command">
echo ok