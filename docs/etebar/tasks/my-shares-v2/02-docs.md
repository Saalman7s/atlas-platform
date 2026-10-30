## کارت ۰۲ — مستندات

`agent:` impl-chore (متن مشخص، فایل کم، بی تصمیم) · `commit:` `docs(etebar): my-shares-v2 — ` · `اجرا:` host

`paths:` `docs/etebar/tasks/IMPLEMENTATION_MAP.md` · `docs/etebar/CHANGELOG.md` (هر دو `ls` شدند)

`must:` (هر ردیف ≤ ۳ خط)
- ردیف «سهام من v2» در `IMPLEMENTATION_MAP.md`: دروازهٔ پرداخت = `getShareEligibility` + `PROFILE_NOT_CONFIRMED`؛ `POST /api/shares/confirm-profile`؛ ستون‌های `profileConfirmedAt/Hash`؛ `computeProfileHash` در `lib/personnel/profile-confirmation.ts`.
- `CHANGELOG.md`: یک بند تاریخ‌دار با قاعده: «داده‌ی واردشده از فایل/اکسل هرگز تأیید عضو نیست؛ هر ویرایش پروفایل تأیید را باطل می‌کند؛ کد ملی احرازشده فقط با مدیر عوض می‌شود؛ پرداخت فقط با پروفایل کامل + احراز کامل زحل + تأیید عضو».
- سه ⚠️ پیش‌فرض مدیر از `PACK.md` §۴ در همان بند، تا سعید ببیند.

`acceptance:` `grep -n "profileConfirmedAt" docs/etebar/tasks/IMPLEMENTATION_MAP.md docs/etebar/CHANGELOG.md` ⇒ هر دو فایل تطبیق دارند؛ `git diff --stat` فقط `docs/etebar/**`.
