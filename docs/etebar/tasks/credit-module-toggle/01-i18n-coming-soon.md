## کارت ۰۱ — ترجمهٔ فارسی namespace ی `atlasUi.comingSoon`

`agent:` impl-chore · `commit:` `fix(etebar):`
`paths:`
- `apps/etebar/i18n/messages/fa.json`
- `apps/etebar/i18n/messages/en.json`

> ⛔ **پیش‌شرط واگذاری:** کارت ۰۶ ی بستهٔ `registration-v2` باید سبز شده باشد — همان کارت این دو
> فایل را عوض می‌کند (`PACK.md` §۵).

> ℹ️ **این کارت `omitClaudeMd` است** ⇒ قواعد لازمش همین‌جا نوشته شده‌اند: worktree
> `/home/tech01/projects/atlas-platform/.claude/worktrees/etb-m7` (شاخه `etebar/etb-m7`)، `git -C`
> به جای دیگر **نه**، push **نه**، فقط همین دو فایل کامیت شوند، کامیت با پیشوند بالا.

`copy:` ساختار کلید از خودِ `apps/etebar/i18n/messages/fa.json` (namespace ی `atlasUi` از قبل در
خط ~۱۰۲ هست و `dataGrid`/`loading` زیرش آمده). متن انگلیسی مرجع =
`defaultValue` های `packages/core/ui/components/common/coming-soon.tsx` (خطوط ۲۵، ۲۶، ۶۱، ۱۹۸، ۲۰۳).

`spec:` `docs/core/COMING_SOON.md` بخش «رشته‌ها و ترجمه» · `PACK.md` §۸ «وابستگی‌ها» بند اول

`must:`
- **مسئله‌ی سنجیده‌شده:** امروز `atlasUi` در `fa.json` هست ولی `atlasUi.comingSoon` **نیست**
  (در `en.json` هم نیست). `<ComingSoon>` با `i18next.t('atlasUi.comingSoon.label', { defaultValue:
  'Coming soon' })` کار می‌کند ⇒ بی این کارت، کاربر فارسی‌زبان «Coming soon» ی **انگلیسی** می‌بیند.
  کرش نمی‌دهد و typecheck هم نمی‌گیردش — پس تنها شاهد، همین کارت است.
- زیر `atlasUi` ی **موجود** (ساختار و ترتیب بقیهٔ کلیدها دست نخورد) پنج کلید اضافه شود:

  `fa.json`:
  ```json
  "comingSoon": {
    "label": "به‌زودی",
    "inPhase": "در فاز {{phase}}",
    "toastDescription": "این بخش هنوز فعال نشده است. آنچه می‌بینید داده‌ی نمونه است، نه داده‌ی واقعی شما.",
    "sampleData": "داده‌ی این صفحه نمونه است و در حساب شما ذخیره نمی‌شود.",
    "sampleDataInPhase": "داده‌ی این صفحه نمونه است و در حساب شما ذخیره نمی‌شود — در فاز {{phase}} واقعی می‌شود."
  }
  ```
  `en.json`: همان پنج کلید با عیناً `defaultValue` های `coming-soon.tsx` (برای `label` ⇒
  `"Coming soon"`، برای `inPhase` ⇒ `"In phase {{phase}}"`؛ سه تای دیگر را **از خود آن فایل
  بخوان و کپی کن**، از حافظه ننویس).
- 🔴 **`{{phase}}` عیناً با دو آکولاد بماند** — فرمت درون‌یابی i18next است؛ `{phase}` کار نمی‌کند.
- `toastDescription` **هیچ متغیری ندارد** (سنجیده: `coming-soon.tsx:56-64` — نام قابلیت در
  *عنوان* toast می‌رود، نه در description). متغیری به آن اضافه نکن.
- فقط `inPhase` و `sampleDataInPhase` متغیر دارند، و فقط `{{phase}}`.
- هیچ کلید دیگری اضافه/حذف/جابه‌جا نشود. هیچ فایل سورسی لمس نشود.
- دو فایل باید JSON ی معتبر بمانند و **کلیدهایشان یکی باشد** (هم‌تعداد، هم‌نام).

`test:` host
```bash
cd /home/tech01/projects/atlas-platform/.claude/worktrees/etb-m7
python3 -c "
import json
fa=json.load(open('apps/etebar/i18n/messages/fa.json'))['atlasUi']['comingSoon']
en=json.load(open('apps/etebar/i18n/messages/en.json'))['atlasUi']['comingSoon']
print(sorted(fa), sorted(en), sorted(fa)==sorted(en), len(fa))
print('phase-ok', '{{phase}}' in fa['inPhase'] and '{{phase}}' in en['inPhase'])
"
git -C /home/tech01/projects/atlas-platform/.claude/worktrees/etb-m7 status --short
```
`pass:` خروجی پایتون پنج کلید یکسان در هر دو فایل و `True` و `5` چاپ می‌کند، `phase-ok True`
است، و `git status --short` هیچ فایلی خارج از این دو مسیر نشان نمی‌دهد.
