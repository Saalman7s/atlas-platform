# جعبه‌ابزار مدیریت — نصب‌شدنی در هر سه مخزن

> این سند کوتاه است و قرار نیست چهار سند پروتکل را تکرار کند — فقط می‌گوید جعبه‌ابزار
> چیست، چطور نصب می‌شود، و تصمیم دفتر پختگی چه بود. برای خودِ پروتکل:
> [`IMPLEMENTATION_MANAGEMENT.md`](./IMPLEMENTATION_MANAGEMENT.md) ·
> [`MATURITY_LEDGER.md`](./MATURITY_LEDGER.md) · [`TOKEN_ECONOMY.md`](./TOKEN_ECONOMY.md) ·
> [`SESSION_OVERSIGHT.md`](./SESSION_OVERSIGHT.md)

## چیست

نُه اسکریپت زیر `scripts/ops/` که یک نشست مدیر یا کارگر برای اجرای پروتکل به آن‌ها
نیاز دارد — دفتر پختگی، preflight، card-audit، گزارش توکن/نشست، standup، retro. تا
پیش از این کارت فقط در `atlas-platform` قابل اجرا بودند؛ نشستی که در `aatilis_ops`
یا `shaback` کار می‌کرد باید یا مسیر مطلق می‌داد یا اصلاً به آن‌ها دسترسی نداشت.

## نصب

از ریشهٔ `atlas-platform`:

```bash
./scripts/ops/install-ops.sh            # لینک نمادین (پیش‌فرض — یک منبع حقیقت)
./scripts/ops/install-ops.sh --copy     # کپی، اگر لینک نمادین دیده نمی‌شود
./scripts/ops/install-ops.sh --status   # چه چیزی لینک شده و به‌روز است یا نه
./scripts/ops/install-ops.sh --uninstall
```

همان الگوی `install-agents.sh` (که همین کار را برای نقش‌های agent حل کرده): یک نسخهٔ
کانونی این‌جا، لینک‌شده به سطح کاربر (`~/.claude/bin/`)، پس نشستی که در مخزن دیگری
اجرا می‌شود همان اسکریپت‌ها را می‌بیند — بدون کپی هیچ فایلی بین مخزن‌ها.

## تصمیم: دفتر پختگی کجا زندگی می‌کند

**دفتر همچنان فقط در `atlas-platform/docs/core/ops/ledger/` کانونی است.** مخزن‌های
دیگر با `ATLAS_LEDGER_DIR` به همان یک دفتر اشاره می‌کنند؛ نصب‌کننده این متغیر را در
`~/.claude/bin/ops-env.sh` می‌نویسد. یک `~/.claude/ledger/` جداگانه و بیرون از git
ساخته نمی‌شود — دلیلش همان استدلالی‌ست که `install-agents.sh` برای فهرست agent
زده: append-only، نسخه‌بندی‌شده در git، قابل بازبینی. خطری که این کارت برایش نوشته
شده دقیقاً همین بود: `ledger.sh` بدون `ATLAS_LEDGER_DIR` از هر مخزنی اجرا شود، یک
دفتر دوم و بی‌صدا زیر همان مخزن می‌سازد.

چون `scripts/ops/ledger.sh` خودش مسیر این کارت نیست، نصب‌کننده به‌جای لینک نمادین
ساده، یک wrapper کوچک برایش در `~/.claude/bin/ledger.sh` می‌نویسد که اول
`ops-env.sh` را source می‌کند و بعد `ledger.sh` واقعی را اجرا. بقیهٔ هشت اسکریپت
لینک نمادین معمولی‌اند.

## کدام اسکریپت چطور چندمخزنی است

| اسکریپت | وضعیت |
|---|---|
| `install-agents.sh` | از قبل حل‌شده — الگویی که این کارت کپی کرد |
| `standup.sh` | از قبل چندمخزنی — `REPOS_DEFAULT`/`ATLAS_STANDUP_REPOS` |
| `token-report.sh` · `session-report.sh` | از قبل چندمخزنی — `--project`/`ATLAS_PROJECT_DIR` |
| `pack-measure.sh` | همین کارت اصلاح کرد — `--calibrate` دیگر مسیر atlas را هارد‌کد نمی‌کند، همان قرارداد `--project`/`ATLAS_PROJECT_DIR` را می‌گیرد |
| `ledger.sh` | دست‌نخورده ماند؛ نصب‌کننده با wrapper بالا مسیر دفتر را تزریق می‌کند |
| `card-audit.sh` · `preflight.sh` | **بدون تغییر کد کار می‌کنند** — همان الگوی `cd "$(git rev-parse --show-toplevel)"` که هر دو از قبل داشتند کافی بود؛ فرضی دربارهٔ چیدمان `docs/` اطلس در کدشان نبود، فقط در کامنت راهنما |
| `retro.sh` | بدون وابستگی به مخزن — تغییری لازم نبود |

## در `aatilis_ops` و `shaback`

فقط جعبه‌ابزار را نصب کنید (بالا). دفتر پختگی همچنان همان یکی در `atlas-platform`
است — چیزی این‌جا ساخته یا کپی نمی‌شود.

## پرسش ساختاریافته (JSON) — به‌جای خواندن کامل فایل

طرح: `aatilis_ops/سازمان/EXC-بهره‌وری-و-تعالی/گزارش‌ها/1405-07-24-پرسش-ساختاریافته.md` §۱.
کش ندارند؛ هر بار مارک‌داون را از دیسک می‌خوانند و فقط بخش خواسته‌شده را JSON می‌دهند.

| ابزار | کار |
|---|---|
| `aatilis_ops/tools/org-query/kartabl.py` | «کار باز»/«پیام‌ها»/«دروازه‌ها»/«منتظر سعید» از کارتابل‌های `سازمان/<نقش>/` (مخزن aatilis_ops) |
| `scripts/ops/handoff.py` | تصمیم‌ها/کار باز/تله‌ها از یک HANDOFF یا گزارش تحویل، با مسیر یا کد نوبت (مثل `SMO-M14`) |
| `scripts/ops/rules.py` | «قاعده‌ی X کجاست؟» — جست‌وجوی کلیدواژه روی عنوان‌های `docs/core/ops/*.md`، `AGENT_ORG.md`، `AGENTS.md` و ردیف‌های `MANAGER_CARD.md` |
