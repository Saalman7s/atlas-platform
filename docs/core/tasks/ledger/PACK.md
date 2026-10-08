# PACK — core / دفتر پختگی (ledger)

> spec: [`docs/core/ops/MATURITY_LEDGER.md`](../../ops/MATURITY_LEDGER.md) §۷ · پروتکل: [`docs/core/ops/IMPLEMENTATION_MANAGEMENT.md`](../../ops/IMPLEMENTATION_MANAGEMENT.md)
> مرجع کپی این فاز: [`scripts/ops/session-report.sh`](../../../../scripts/ops/session-report.sh) — شکل «bash wrapper دور python جاسازی‌شده، `--json`، و یک بلوک usage بالای فایل که می‌گوید ابزار **چرا** هست» از همان‌جا می‌آید.
> نشست: `CORE-M1` — مدیر — ledger / ساخت

تصمیم‌های این دفتر با سعید نهایی شده است. لایه‌ها، واحد ثبت و اینکه چه کسی می‌نویسد
**باز نمی‌شوند**؛ کارت‌ها فقط پیاده‌سازی‌اند.

## جدول مالکیت

| کارت | مسیرها | agent | وضعیت | کامیت |
|---|---|---|---|---|
| ۱ | `docs/core/ops/ledger/**` · `scripts/ops/ledger.sh` · یک ردیف در `scripts/README.md` | impl-build | ✅ | f3af50a6 (+ اصلاح c7819e7b) |
| ۲ | `modules.jsonl` · `taxonomy.txt` — سوییپ شاهد | impl-architect | ◐ فقط `core` و `bazaar`؛ ده اپ مانده → [کارت ۵](./cards/05.md) | |
| ۳ | `.claude/commands/impl-retro.md` · `IMPLEMENTATION_MANAGEMENT.md` · `MATURITY_LEDGER.md` · `docs/core/INDEX.md` | مدیر | ✅ | 43aaf118 |
| ۴ | `.claude/commands/impl-manager-chip.md` | مدیر | ✅ | daa5d2a2 |
| ۵ | `modules.jsonl` · `taxonomy.txt` — ده اپ باقی‌مانده | impl-architect | ✅ | f7748977 |
| [۶](./cards/06.md) | `scripts/ops/ledger.sh` — `best`/`show` باید `why` را نشان بدهند؛ `add` باید شاهد را راستی‌آزمایی کند | impl-build | ✅ | 058806d7 |
| [۷](./cards/07.md) | `modules.jsonl` — چهار ردیف هستهٔ L4 بدون تست، با خوانش نردبانی §۲ | impl-architect | ✅ | 34219cbe |
| [۸](./cards/08.md) | `ledger.sh` — راستی‌آزمایی شاهد چندتوکنی، به ازای هر token | impl-build | ✅ | 52f6ffca |
| [۹](./cards/09.md) | `ledger.sh` · `ledger/README.md` — `ATLAS_LEDGER_DIR` تا تست به دفتر زنده نرسد | impl-build | ✅ | ccb59bf9 |
| [۱۰](./cards/10.md) | `ledger.sh` · `impl-manager-chip.md` — `claim`/`open`/`close`: کد در شروع گرفته شود نه در پایان ثبت | impl-build | ✅ | c0a1f846 |
| [۱۱](./cards/11.md) | `ledger.sh` — `next-code` نباید کدی را بدهد که نشستی در حال اجرا دارد | impl-build | ✅ | f5805cb5 |
| [۱۲](./cards/12.md) | `ledger.sh` — `claim` هم همان بررسی را بزند؛ منطق مشترک، نه دو نسخه | impl-build | ✅ | eee176e5 |
| [۱۳](./cards/13.md) | `ledger.sh` — نشست «بسته ولی زنده» هم گزارش شود | impl-build | ✅ | fd1a5842 |
| [۱۴](./cards/14.md) | `ledger.sh` · `ledger/README.md` — `cost_usd` صفر نوشته نشود؛ `render` ستون `why` را کوتاه کند | impl-chore | ✅ | 0cd5cf20 |

**فاز بسته شد ۱۴۰۵/۰۷/۱۶.** تحویل: [`HANDOFF.md`](./HANDOFF.md) — هر ۱۳ کارت لند و
بازبینی شده، هیچ کارتی در پرواز نیست. دفتر از ۴۰/۱۹ ردیف این نشست به **۷۷ ردیف ماژول و
۵۰ ردیف نشست** رسیده که بقیهٔ مدیرها نوشته‌اند. آن دو نقص ظاهری به درخواست سعید (۱۴۰۵/۰۷/۱۶، نشست
`CORE-M5`) کارت ۱۴ شدند و لند شدند؛ پیام بدهکار به مدیر زیرساخت (حالا `CORE-M4`) هم
فرستاده شد. **فاز بسته است؛ کارت ۱۵ وجود ندارد.**

**دفتر از ۱۴۰۵/۰۷/۰۳ زنده است.** تا ۱۴۰۵/۰۷/۰۸، سیزده ردیف نشست (`BZR-M1`…`BZR-M9`،
`KPX-M3`، `CORE-M1`) و نوزده ردیف ماژول از نشست‌های واقعی ثبت شده — یعنی `add-session`،
`next-code` و بخش ۵ `/impl-retro` در عمل کار می‌کنند. آنچه عقب است سمت **ماژول** است،
نه سمت نشست.

کارت ۱ و کارت‌های ۳/۴ هم‌پوشانی مسیر ندارند → موازی. کارت ۲ **بعد از** کارت ۱ می‌آید
(به اسکریپت و به `taxonomy.txt` نیاز دارد).

کارت‌های ۳ و ۴ را مدیر خودش انجام می‌دهد: مسیرهایشان `docs/**` و `.claude/**` است که در
§۱ پروتکل مالکیت خود مدیر است، و متنشان همان تصمیمی است که اگر در کارت نوشته شود کار
انجام شده است.

---

## کارت ۱ — ذخیره‌گاه دفتر و `ledger.sh`

**مالکیت:** `docs/core/ops/ledger/**` (پوشهٔ جدید) · `scripts/ops/ledger.sh` (فایل جدید) · یک ردیف در جدول `ops/` در `scripts/README.md`
**agent:** `impl-build` — Sonnet 5 / high

**کپی از:** [`scripts/ops/session-report.sh`](../../../../scripts/ops/session-report.sh) — شکل فایل را از آن بردار:
`#!/usr/bin/env bash` + بلوک کامنت usage + `set -euo pipefail` + `exec python3 - "$@" <<'PY'`.
بلوک usage باید **دلیل وجود ابزار** را بگوید نه فقط فلگ‌ها را (همان‌طور که در
`session-report.sh` نوشته شده «درصد context همان چیزی است که قاعدهٔ ۵۰٪ با آن سنجیده
می‌شود»). دلیل این یکی: `PROMPTS.md` §۵ می‌گوید گران‌ترین اشتباه ممکن انتخاب اپ مرجع غلط
برای کپی است؛ این اسکریپت آن سؤال را از حدس به یک کوئری تبدیل می‌کند.

### ۱-الف. `docs/core/ops/ledger/modules.jsonl`

یک شیء JSON در هر خط. **فقط-افزودنی.** هیچ خطی ویرایش نمی‌شود؛ وضعیت جاری هر
(app, module) = **آخرین** خط آن جفت در فایل.

| فیلد | اجباری | مقدار |
|---|---|---|
| `date` | ✔ | `YYYY-MM-DD` میلادی |
| `app` | ✔ | slug اپ همان‌طور که در `docs/<app>/` است، یا `core` برای ردیف هسته |
| `module` | ✔ | یک slug از `taxonomy.txt` |
| `layer` | ✔ | `L0`…`L5` |
| `core` | ✔ | `local` \| `candidate` \| `in-core` |
| `why` | ✔ | یک جمله، فارسی یا انگلیسی |
| `evidence` | ✔ | `commit:<sha>` \| `test:<دستور دقیق>` \| `doc:<path>` — **خالی مجاز نیست** |
| `session` | ✔ | کد نشست `<APP>-M<n>`، یا `-` |

فیلد نهم اضافه نکن. قاعدهٔ حاکم: فیلد کمتری که پر شود بهتر از فیلد بیشتری که بیات شود.

نمونه (دقیقاً همین شکل، بدون فاصلهٔ اضافه، یک خط):
```json
{"date":"2026-09-24","app":"etebar","module":"kyc-identity","layer":"L3","core":"local","why":"چهار فاز احراز هویت پیاده و بازبینی شد","evidence":"commit:847163f6","session":"-"}
```

فایل را با همین یک خط نمونه **نساز** — کارت ۲ محتوا را می‌آورد. فایل را خالی (۰ بایت)
بساز، و نمونه را فقط در README بگذار.

### ۱-ب. `docs/core/ops/ledger/sessions.jsonl`

همان قاعده، فقط-افزودنی، خالی ساخته می‌شود.

| فیلد | اجباری | مقدار |
|---|---|---|
| `date` | ✔ | `YYYY-MM-DD` |
| `code` | ✔ | `<APP>-M<n>` — پیشوند از `apps.tsv` |
| `app` | ✔ | slug اپ |
| `title` | ✔ | عنوان نشست |
| `cards` | — | مثلاً `"1-4"` |
| `commits` | — | آرایهٔ sha کوتاه |
| `modules` | — | آرایهٔ `<app>/<module>` که لمس شد |
| `note` | — | یک جمله |
| `model`, `ctx_pct`, `cost_usd` | — | **خودکار**، وقتی `--session <id>` داده شود |

### ۱-پ. `docs/core/ops/ledger/taxonomy.txt`

واژگان کنترل‌شدهٔ اسم ماژول — یک slug در هر خط، مرتب الفبایی، خط با `#` کامنت است.
**بدون این فایل، `best <module>` کار نمی‌کند**: اگر یک اپ بنویسد `users` و دیگری
`user-management`، کوئری هیچ‌وقت آن دو را کنار هم نمی‌بیند. این همان درسی است که در
[`project_etebar_identity_verification_status`] هم گرفته شد — اسم‌های رجیستری مرجع‌اند.

با این ۲۴ slug شروع کن (بقیه را کارت ۲ با `--new-module` اضافه می‌کند):

```
accounting-ledger
api-keys
attendance
audit-log
auth
billing-invoicing
contracts-documents
customers-crm
dashboard-shell
database-migrations
docker-deploy
error-pages
excel-import
file-upload
i18n
inventory
kyc-identity
orders
orgs-tenancy
payments-gateway
pdf-generation
print-pipeline
product-catalog
reports-export
scheduler-jobs
scraping
search
settings
sms
users-permissions
wordpress-sync
```

### ۱-ت. `docs/core/ops/ledger/apps.tsv`

سه ستون با tab: `slug` ⇥ `CODE` ⇥ `توضیح یک‌کلمه‌ای`. `CODE` پیشوند کد نشست است.

```
aatilis-panel	AAT
ai-print-platform	AIP
bazaar	BZR
core	CORE
etebar	ETB
kalapix	KPX
mizban	MZB
onboarding-uzify	UZF
payroll	PAY
shaback	SHB
smart-org	SMO
vakil-yar	VKL
```

### ۱-ث. `docs/core/ops/ledger/README.md`

اسکیما را **صریح** بنویس — هر دو جدول فیلد بالا، معنی `evidence`، و اینکه فایل
فقط-افزودنی است و چرا (`MATURITY_LEDGER.md` §۶: چند مدیر موازی، تلهٔ ت۲). لایه‌ها را
تعریف **نکن** — آن‌ها در `MATURITY_LEDGER.md` §۲ هستند و تکرارشان یعنی دو منبع حقیقت
که واگرا می‌شوند؛ به آن لینک بده.

و یک بخش که **باید** باشد — «وقتی ردیفی بیات به نظر می‌رسد چه کن»:

> یک ردیف ادعای وضعیت **نیست**؛ اشاره‌گر به شاهدش است. اگر شاهد با آنچه در مخزن
> می‌بینی نمی‌خواند، ردیف را **ویرایش نکن** — یک ردیف تازه با شاهد تازه append کن.
> اگر در دو دقیقه نتوانستی تأییدش کنی، آن ردیف را «نامعلوم» حساب کن و مثل خانهٔ خالی
> با آن رفتار کن. ستون `AGE` در `render` برای همین هست.

### ۱-ج. `scripts/ops/ledger.sh`

هفت زیردستور. همهٔ زیردستورهای خواندنی `--json` می‌گیرند.

```
ledger.sh add --app <app> --module <slug> --layer L<n> --core <local|candidate|in-core>
              --why '<یک جمله>' --evidence '<commit:sha|test:cmd|doc:path>'
              [--session <CODE>] [--date YYYY-MM-DD] [--new-module]
ledger.sh add-session --code <CODE> --app <app> --title '<t>'
              [--cards '1-4'] [--commits a,b] [--modules app/mod,...] [--note '...']
              [--session <claude-session-id>]
ledger.sh show <app>              وضعیت جاری هر ماژول آن اپ
ledger.sh best <module>           کدام اپ آن را در بالاترین لایه دارد — جواب «مرجع کپی»
ledger.sh core-candidates         هر چیزی که L4 است و هنوز local
ledger.sh render [--app <app>]    جدول مارک‌داون برای خواندن انسان
ledger.sh next-code <app>         یکی جلوتر از بالاترین کد آن اپ در sessions.jsonl
```

قواعد رفتاری — این‌ها تست پذیرش‌اند، نه سلیقه:

1. **`add` بدون `--evidence` باید با خطا رد شود** (exit ۱، پیام روشن). ثبت بی‌شاهد از
   خانهٔ خالی بدتر است و بعداً به آن اعتماد می‌شود.
2. **`add` با `--module` ای که در `taxonomy.txt` نیست رد می‌شود**، مگر `--new-module`
   داده شود — که آن وقت slug را هم به `taxonomy.txt` (مرتب) اضافه می‌کند.
3. `--layer` فقط `L0`…`L5`؛ `--core` فقط سه مقدار؛ `--app` باید در `apps.tsv` باشد.
4. `add` هرگز خطی را بازنویسی نمی‌کند — فقط `>>`.
5. **`best <module>`:** اگر ردیف `app:"core"` با `core:"in-core"` وجود دارد، جواب
   `in-core` است و پیام باید صریح بگوید **کپی نکن، مصرف کن**. وگرنه اپ با بالاترین
   `layer` (تساوی → ردیف تازه‌تر) و بعد بقیهٔ اپ‌ها در یک خط `also:`. اگر هیچ ردیفی
   نیست، `unknown` با این جملهٔ صریح که دفتر جواب ندارد و باید خودت نگاه کنی —
   **هیچ‌وقت یک اپ را حدسی پیشنهاد نده**.
6. `best` در هر سه حالت **exit 0** می‌دهد (صدازننده با `set -e` نشکند). تفکیک ماشینی
   از `--json` می‌آید: `{"answer":"in-core"|"app"|"unknown", ...}`.
7. `show`/`render` وضعیت جاری را می‌دهند (آخرین ردیف هر جفت)، نه تاریخچه را.
   `render` ستون `AGE` دارد (روز از `date`) تا ردیف بیات **دیده شود**.
8. `render` خروجی‌اش را روی stdout می‌دهد — فایلی را overwrite نمی‌کند.
9. `next-code <app>`: `KPX-M3` اگر بالاترین موجود `KPX-M2` باشد؛ `KPX-M1` اگر هیچ
   نشستی ثبت نشده باشد. پیشوند از `apps.tsv`، نه از حدس.
10. `add-session --session <id>` اگر داده شد، `model`/`ctx_pct`/`cost_usd` را از
    `./scripts/ops/session-report.sh --session <id> --json` پر کند. اگر آن فراخوان به
    هر دلیلی شکست خورد، **کل دستور نشکند** — آن سه فیلد را بیندازد و ادامه بدهد.
11. همهٔ مسیرها نسبت به ریشهٔ مخزن (`git rev-parse --show-toplevel`)، تا از هر
    زیرپوشه‌ای قابل اجرا باشد.
12. یک خط JSON خراب در فایل، کل اسکریپت را نشکند: ردش کن و در stderr یک هشدار بده.

**مهم:** `docs/core/ops/ledger/` مسیر دادهٔ مخزن است، نه مستند خواندنی‌ای که در
`docs/core/INDEX.md` ردیف بگیرد — ردیف INDEX کار کارت ۳ است، تو آن فایل را دست نزن.
فایل‌های `.jsonl` باید **بدون newline اضافه در انتها** نباشند: هر رکورد یک خط با `\n`.

**تست پذیرش** — روی هاست، از ریشهٔ مخزن، دقیقاً همین ترتیب:

```bash
./scripts/ops/ledger.sh add --app etebar --module kyc-identity --layer L3 --core local \
  --why 'تست' --evidence 'commit:847163f6'            # باید موفق شود
./scripts/ops/ledger.sh add --app etebar --module kyc-identity --layer L3 --core local \
  --why 'تست'                                          # باید با خطا رد شود (شاهد ندارد)
./scripts/ops/ledger.sh add --app etebar --module chizi-ke-nist --layer L1 --core local \
  --why 'تست' --evidence 'doc:x.md'                    # باید رد شود (خارج از taxonomy)
./scripts/ops/ledger.sh add --app core --module error-pages --layer L4 --core in-core \
  --why 'تست' --evidence 'doc:docs/core/ERROR_PAGES.md'
./scripts/ops/ledger.sh best error-pages                # باید in-core بدهد + «کپی نکن»
./scripts/ops/ledger.sh best kyc-identity               # باید etebar L3 بدهد
./scripts/ops/ledger.sh best hichi                      # باید unknown بدهد، exit 0
./scripts/ops/ledger.sh show etebar
./scripts/ops/ledger.sh core-candidates
./scripts/ops/ledger.sh render
./scripts/ops/ledger.sh next-code kalapix               # باید KPX-M1 بدهد
./scripts/ops/ledger.sh best error-pages --json | python3 -m json.tool
```

**قبولی:** هر یازده دستور همان رفتار بالا را بدهد. بعد از تست، **هر چهار خط آزمایشی را
از `modules.jsonl` پاک کن** (فایل باید ۰ بایت کامیت شود) و `chizi-ke-nist` را هم از
`taxonomy.txt` بیرون بیاور اگر جایی نشست.

**دامنهٔ کامیت:** فقط مسیرهای بالا. پیشوند `feat(ops):`
**وضعیت:** ⬜
**انحراف گزارش‌شده:**

---

## کارت ۲ — پر کردن وضعیت امروز از روی ROADMAP ها

**مالکیت:** `docs/core/ops/ledger/modules.jsonl` (فقط append) · `docs/core/ops/ledger/taxonomy.txt` (فقط append)
**agent:** `impl-architect` — Opus 5 / high
**پیش‌نیاز:** کارت ۱ کامیت شده باشد.

دوازده فایل `docs/<app>/ROADMAP.md` را بخوان (aatilis-panel، ai-print-platform، bazaar،
core، etebar، kalapix، mizban، onboarding-uzify، payroll، shaback، smart-org، vakil-yar)
و برای هر (اپ، ماژول) که **شاهد دارد** یک ردیف با `ledger.sh add` ثبت کن.

**قاعدهٔ سخت — شاهد یا هیچ.** این کارت با «چند ردیف نوشتی» سنجیده نمی‌شود. یک لایهٔ
حدسی از خانهٔ خالی **بدتر** است، چون بعداً به آن اعتماد می‌شود و یک نشست را به سراغ اپ
مرجع غلط می‌فرستد. انتظار این است که خانه‌های زیادی خالی بمانند؛ خروجی درستِ یک پاس اول
همین است.

شاهد قابل قبول فقط یکی از این سه:
- `commit:<sha>` — sha ای که **واقعاً** با `git log --oneline -1 <sha>` وجود دارد و
  موضوعش همان ماژول است. sha را از `git log -- <path>` دربیاور، نه از متن ROADMAP
  مگر آنجا نوشته شده باشد.
- `test:<دستور>` — یک تست پذیرش تکرارپذیر که در مخزن هست.
- `doc:<path>` — یک سند که آن ماژول را توصیف می‌کند و **وجود دارد**.

تیک خوردن یک ردیف در ROADMAP به‌تنهایی شاهد **نیست** مگر بتوانی آن را به یکی از سه تای
بالا وصل کنی. در شک، ننویس.

راهنمای لایه: `MATURITY_LEDGER.md` §۲. مخصوصاً:
- `L3` («پخته») **تست پذیرش تکرارپذیر** می‌خواهد — بدون آن حداکثر `L2` است.
- `L4` («مرجع») یعنی عمومی نسبت به آنچه متغیر است؛ صِرف خوب‌بودن L4 نیست.
- `L5` جانشین L4 نیست، محور جداست — اگر شاهد بازبینی امنیتی/بار نداری، نزن.
- ماژولی که در `packages/core/**` است: یک ردیف با `--app core --core in-core` بزن و
  برای اپ‌ها ردیف جدا **نزن** (§۲ صریح می‌گوید وگرنه شش ردیف واگرا می‌شوند).
  `error-pages` قطعاً یکی از این‌هاست — `docs/core/ERROR_PAGES.md`.
- `--session -` برای همهٔ ردیف‌های این پاس (نشستِ منشأشان این کارت است، نه یک فاز).
- `--date 2026-09-24`.

اسم ماژولی که در `taxonomy.txt` نیست ولی واقعاً یک ماژول است: با `--new-module` اضافه‌اش
کن، ولی **اول بگرد** که هم‌معنایش آنجا نباشد — دو slug برای یک چیز، کل `best` را بی‌اثر
می‌کند.

**تست پذیرش:** روی هاست:
```bash
./scripts/ops/ledger.sh render
./scripts/ops/ledger.sh core-candidates
python3 -c "import json;[json.loads(l) for l in open('docs/core/ops/ledger/modules.jsonl')]"
```
هر خط باید JSON معتبر باشد، و برای هر ردیفی که `evidence` اش `commit:` است،
`git cat-file -e <sha>` باید موفق شود. این را خودت قبل از گزارش اجرا کن.

**گزارش:** در گزارشت بنویس **چه چیزهایی را ننوشتی و چرا** — آن فهرست از فهرست ردیف‌های
نوشته‌شده مهم‌تر است، چون نشان می‌دهد فیلتر شاهد واقعاً کار کرده.

**دامنهٔ کامیت:** فقط دو فایل بالا. پیشوند `docs(ops):`
**وضعیت:** ⬜
**انحراف گزارش‌شده:**

---

## کارت ۳ — لایه‌ها در چرخهٔ مدیر و در retro

**مالکیت:** `.claude/commands/impl-retro.md` · `docs/core/ops/IMPLEMENTATION_MANAGEMENT.md` · `docs/core/ops/MATURITY_LEDGER.md` · `docs/core/INDEX.md`
**مجری:** مدیر

۱. `impl-retro.md`: یک بخش «لایه‌ها» که ثبت لایه را **جزئی از بستن فاز** می‌کند نه یک
   آیین جدا، و یک ردیف در جدول مسیریابی §۳.
۲. `IMPLEMENTATION_MANAGEMENT.md` §۲: یک قدم **برجسته** به چرخهٔ مدیر — پیش از نوشتن
   کارت، `ledger.sh best <module>`. این همان جایی است که دفتر هزینه‌اش را برمی‌گرداند.
   و `ledger.sh` یک ردیف در جدول §۸ بگیرد.
۳. `MATURITY_LEDGER.md`: هدر «ساخته نشده» و جدول §۷ به‌روز شود؛ سند دیگر مشخصاتِ
   نساخته نیست.
۴. `docs/core/INDEX.md`: ردیف ۵۱ به وضعیت واقعی اصلاح شود.

**تست پذیرش:** `grep -n 'ledger.sh best' docs/core/ops/IMPLEMENTATION_MANAGEMENT.md .claude/commands/impl-retro.md` هر دو فایل را بدهد.
**دامنهٔ کامیت:** `docs(ops):`
**وضعیت:** ⬜

---

## کارت ۴ — `/impl-manager-chip <app>`

**مالکیت:** `.claude/commands/impl-manager-chip.md`
**مجری:** مدیر

دستوری که `docs/<app>/INDEX.md` و `docs/<app>/ROADMAP.md` را می‌خواند، درمی‌آورد اپ
واقعاً کجا ایستاده، و یک chip مدیر با کد نشست `<APP>-M<n>` می‌سازد —
`n` از `ledger.sh next-code <app>`.

**چرا دستور است و نه نُه chip ایستاده:** chip ای که شروع‌نشده می‌ماند به وضعیتی ارجاع
می‌دهد که جابه‌جا می‌شود. همین باعث شد یک chip در ۱۴۰۵/۰۷/۰۱ (2026-09-22) پس گرفته شود.
دستور، premise را در لحظهٔ اجرا می‌سازد.

**تست پذیرش:** `ls .claude/commands/impl-manager-chip.md` و اینکه بدنه‌اش
`ledger.sh next-code` را صدا بزند.
**دامنهٔ کامیت:** `feat(ops):`
**وضعیت:** ⬜
