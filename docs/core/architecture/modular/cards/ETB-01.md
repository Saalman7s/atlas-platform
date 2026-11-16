## ETB-01 — حذف درخت سرگردان `apps/etebar/apps/`
`agent:` impl-chore · `commit:` `chore(etebar):` · موج ۰
`paths:` `apps/etebar/apps/**` (فقط حذف)
`spec:` `../PILOT_ETEBAR.md` §۳ موج ۰

سنجیده (۱۴۰۵/۰۸/۲۵): تنها فایل این درخت `apps/etebar/apps/etebar/app/api/new-feature/route.ts` است — یک تودرتویی تصادفی، خارج از `app/` ی واقعی، که Next آن را route نمی‌کند.

`must:`
- پیش از حذف: `git grep -n "new-feature" -- apps/etebar ':!apps/etebar/apps'` خالی باشد؛ اگر نبود، حذف نکن و در `outcome:` بنویس.
- `git rm -r apps/etebar/apps`. هیچ فایل دیگری.

`test:`
```bash
cd /home/saeed/projects/atlas-platform && test ! -e apps/etebar/apps && echo gone
cd apps/etebar && ../../node_modules/.bin/tsc --noEmit; echo "etebar=$?"
```
پاس = `gone` و `etebar=0`.

`outcome:` ≤۳ خط به انتهای همین فایل.
