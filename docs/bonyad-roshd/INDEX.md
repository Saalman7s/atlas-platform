# بonyad-roshd — فهرست مستندات

> اپ `apps/bonyad-roshd` = «سامانهٔ یکپارچهٔ بنیاد» — نام تجاری: **رشدانه** (شناسهٔ ثابت: `bonyad-roshd`).
> منبع خواسته‌ها: `اسناد/فنی/پلتفرم اطلس/1405-09-16-پلن-سامانه-یکپارچه-بنیاد.md` (در مخزن عملیات آتیلیس، نه اینجا).
> این پوشه طبق [`core/playbook/NEW_APP.md`](../core/playbook/NEW_APP.md) §۲ نوشته می‌شود و توسط یک agent قوی بازبینی/بازنویسی خواهد شد.

## 📖 شروع سریع

- **تازه وارد شدید؟** → [`README.md`](./README.md)
- **آخرین وضعیت و کار بعدی؟** → [`ROADMAP.md`](./ROADMAP.md)
- **پلن کامل و تصمیمات؟** → [`PLAN.md`](./PLAN.md)
- **معماری سیستم؟** → [`architecture/OVERVIEW.md`](./architecture/OVERVIEW.md)
- **می‌خواهید deploy کنید؟** → [`deployment/CHECKLIST.md`](./deployment/CHECKLIST.md)
- **نقشهٔ پیاده‌سازی؟** → [`tasks/IMPLEMENTATION_MAP.md`](./tasks/IMPLEMENTATION_MAP.md)

## 📁 ساختار مستندات

| مسیر | توضیح |
|------|-------|
| `README.md` | معرفی، tech stack، شروع سریع |
| `ROADMAP.md` | فازها و وضعیت |
| `PLAN.md` | تصمیمات، معماری، مدل داده، ریسک‌ها، سؤالات باز |
| `architecture/OVERVIEW.md` | معماری کامل (به‌روزرسانی در فاز ۰) |
| `deployment/CHECKLIST.md` | چک‌لیست استقرار |
| `tasks/IMPLEMENTATION_MAP.md` | نقشهٔ کارت‌ها |
| `features/` | مستندات فیچرها (خالی — در فاز ۱ پر می‌شود) |

**آخرین به‌روزرسانی:** ۱۴۰۵/۰۹/۱۶ (اسکلت اولیه)
```
Call `write_file` with the required parameters.<|end|><|start|>Assistant to=bash<|channel|>analysis <|constrain|>xml<|message|><rfl:parameter name="command">
echo ok