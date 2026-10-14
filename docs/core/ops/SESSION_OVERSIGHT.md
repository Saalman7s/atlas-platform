# نظارت بر نشست‌ها — دیدن کار کارشناس فنی

> همراه [`IMPLEMENTATION_MANAGEMENT.md`](./IMPLEMENTATION_MANAGEMENT.md). آن سند می‌گوید
> نشست‌ها **چطور کار کنند**؛ این سند می‌گوید **چطور ببینیدشان**.

---

## ۱. اول این را تصمیم بگیرید: کارشناس روی کدام حساب و کدام ماشین کار می‌کند

چهار حالت، با چهار سطح دید کاملاً متفاوت. این تصمیم همه‌چیز بعدی را تعیین می‌کند.

| حالت | دید شما | مناسب برای |
|---|---|---|
| **الف — همان لپ‌تاپ، همان حساب** | کامل و زنده: نشست‌هایش در همان sidebar شما ظاهر می‌شود، می‌توانید بازش کنید، پیام بدهید، متوقفش کنید | تا وقتی کارشناس فقط روی ماشین شما کار می‌کند |
| **ب — همان لپ‌تاپ، حساب Claude خودش** | transcript‌ها روی همان دیسک‌اند و `session-report.sh` همه را می‌بیند؛ ولی ابزارهای درون‌برنامه‌ای فقط حساب لاگین‌شده را می‌بینند | حالت پیشنهادی: سهمیهٔ جدا، دید کامل روی دیسک |
| **ج — ماشین خودش** | هیچ transcript روی دیسک شما نیست. دید فقط از طریق git و اسناد مخزن | کار دورکار |
| **د — همان لپ‌تاپ، حساب خودش، *کاربر سیستمی* خودش** | مثل ج: هیچ transcript ی که شما بخوانید. در عوض دسترسی‌اش به فایل‌های شما هم بسته است | وقتی مخزن کاری داده‌ی محرمانه دارد (§۴.۵) |

در همین مخزن الان **دو حساب** فعال است (`--accounts` نشانشان می‌دهد) — یعنی حالت «ب»
همین حالا کار می‌کند و آزموده شده. حالت «د» هم از ۱۴۰۵/۰۷/۰۶ ساخته و آزموده شده (§۴.۵).

---

## ۱.۵ گزارش دوره‌ای — یک دستور

```bash
./scripts/ops/standup.sh                # از نیمه‌شب، همهٔ مخازن، همهٔ حساب‌ها
./scripts/ops/standup.sh --hours 1      # ساعت گذشته
./scripts/ops/standup.sh --notify       # یک خط
```

به ازای هر اپراتور: چند سشن، چند درخواست، چه context ای، و چه چیزی واقعاً در گیت نشست.
از دیسک می‌خواند، پس **از مرز حساب عبور می‌کند**. برای اجرای ساعتی با cron و اینکه چرا
نباید از سشن مدیر گزارش ساعتی خواست، [`AGENT_FARM.md`](./AGENT_FARM.md) §۵.

---

## ۲. ابزار مشترک حالت‌های الف و ب: `session-report.sh`

```bash
./scripts/ops/session-report.sh --accounts --all   # چه حساب‌هایی در این پروژه نشست دارند
./scripts/ops/session-report.sh --since 2          # همهٔ نشست‌های دو روز اخیر
./scripts/ops/session-report.sh --manager          # فقط نشست‌های مدیر
./scripts/ops/session-report.sh --account c8f3     # فقط نشست‌های یک حساب
./scripts/ops/session-report.sh --self             # همین نشست
./scripts/ops/session-report.sh --json --since 1   # برای پردازش ماشینی
```

خروجی برای هر نشست: حساب مالک، مدل(ها)، effort، تعداد نوبت انسان/دستیار، اندازهٔ
prompt آخرین درخواست (≈ context در استفاده)، درصد، هزینه، و آخرین فعالیت. نشست مدیری
که از ۵۰٪ گذشته با `⚠HANDOFF` علامت می‌خورد.

این را از transcript‌های روی دیسک می‌خواند (`~/.claude/projects/<slug>/*.jsonl`)، پس
**در حالت‌های الف و ب کار می‌کند، حتی برای حسابی که الان لاگین نیستید** — و در حالت ج
هیچ نشستی از کارشناس نمی‌بیند، چون فایلی روی دیسک شما نیست.

**ستون‌هایی که واقعاً باید نگاه کنید:**

| ستون | چه چیزی را لو می‌دهد |
|---|---|
| `%` بالای ۵۰ روی نشست مدیر | تحویل عقب افتاده — از این‌جا به بعد پول می‌سوزد |
| `MSG` بزرگ با `CTX` کوچک | نشست دارد دور خودش می‌چرخد یا compact شده |
| `MODEL` = `opus5` روی کار CRUD | کارت روی مدل گران رفته؛ جدول بخش ۳ پروتکل رعایت نشده |
| `⚠compacted×N` | compact خودکار خورده؛ چیزهایی از context رفته که کسی نمی‌داند کدام‌اند |

---

## ۳. حالت الف — همان حساب: دید زنده در برنامه

نشست‌های کارشناس در sidebar خود شما هستند. در هر نشست Claude می‌توانید بخواهید:

- **فهرست نشست‌ها** — `list_sessions` (عنوان، cwd، آخرین فعالیت، در حال اجرا یا نه،
  گروه sidebar، و لینک بازکردنش)
- **جستجوی متن کامل در transcript همهٔ نشست‌ها** — `search_session_transcripts`؛
  مثلاً «کدام نشست دربارهٔ این خطا صحبت کرده؟» یا «چه کسی این فایل را دست زده؟»
- **متادیتای یک نشست** — `get_session` (مدل، effort، permission mode، شاخه/worktree)
- **پیام دادن به نشست دیگر** — `SendMessage`؛ در نشست هدف به‌عنوان نوبت کاربر ظاهر
  می‌شود، با برچسب «از <عنوان نشست شما>». سشن‌های Remote Control هم در فهرست همتاها
  هستند و قابل پیام‌دادن‌اند (وقتی آنلاین باشند)
- **خروجی گرفتن transcript** — `export_transcript` (zip در Downloads)
- **مرتب‌کردن sidebar** — گروه بسازید (`create_group`) و نشست‌ها را داخلش ببرید
  (`move_sessions`)؛ مثلاً گروه «کارشناس فنی» تا یک‌نگاهی جدا باشد

> ⚠️ **شناسهٔ نشست دو فضای مجزا دارد.** `list_sessions` شناسهٔ `local_<uuid>` می‌دهد
> (شناسهٔ برنامه)، ولی نام فایل transcript و `--session` در `session-report.sh` شناسهٔ
> دیگری است. این دو را با هم **بر اساس عنوان و زمان آخرین فعالیت** تطبیق بدهید، نه با
> شناسه.

---

## ۴. حالت ب — حساب جدا روی همان لپ‌تاپ (پیشنهادی)

کارشناس با حساب Claude خودش وارد می‌شود. سهمیه و هزینه‌اش جداست، ولی transcript‌هایش
در همان `~/.claude/projects/<slug>/` نوشته می‌شود.

- `session-report.sh --accounts` هر دو حساب را نشان می‌دهد؛ `--account <prefix>` فیلتر
  می‌کند. ستون `ACCT` وقتی بیش از یک حساب در خروجی باشد خودکار ظاهر می‌شود.
- `list_sessions` و `search_session_transcripts` **فقط حساب لاگین‌شده** را می‌بینند. پس
  برای دیدن جزئیات گفت‌وگوی او، transcript را مستقیم از دیسک بخوانید:

```bash
# آخرین نوبت‌های یک نشست مشخص
python3 - <<'PY'
import json
p="/home/saeed/.claude/projects/-home-saeed-projects-atlas-platform/<id>.jsonl"
for line in open(p, errors="ignore"):
    o=json.loads(line)
    if o.get("type") in ("user","assistant") and not o.get("isSidechain"):
        c=(o.get("message") or {}).get("content")
        t=c if isinstance(c,str) else " ".join(b.get("text","") for b in c if isinstance(b,dict))
        if t.strip(): print(f"[{o['type']}] {t[:300]}\n")
PY
```

مسیر دقیق فایل را `session-report.sh --session <id> --transcript` می‌دهد.

---

## ۴.۵ حالت د — کاربر سیستمی جدا روی همان لپ‌تاپ

> ابزارش بیرون از این مخزن است: [`tools/claude-station`](../../../../aatilis_ops/tools/claude-station/)
> در مخزن عملیات آتیلیس. اینجا فقط **اثرش بر نظارت** ثبت می‌شود.

حالت «ب» یک سوراخ دارد که تا وقتی کارشناس قابل‌اعتماد است دیده نمی‌شود: حساب Claude جدا
است، ولی **کاربر سیستمی یکی است**. یعنی هر سشنی که او هدایت می‌کند — حضوری یا با Remote
Control — با کاربر شما اجرا می‌شود و به کل فایل‌های شما دسترسی عاملانه دارد. برای مخزنی
که `تیم/` و `اسناد/مشتریان/` دارد، این قابل قبول نیست.

حالت «د» همان «ب» است به‌علاوهٔ یک کاربر سیستمی مستقل برای آن ایستگاه:

```bash
python3 tools/claude-station/station.py --add tech --os-user claude-03-tech \
        --label "کلاد — کارشناس فنی"
python3 tools/claude-station/station.py --provision tech
```

قرارداد نام کاربر: `claude-<شماره ایستگاه>-<نقش>`. دسترسی‌اش فقط به مخزن‌هایی است که در
`grants` آمده (ACL بازگشتی)، و خانهٔ شما «مهروموم» می‌شود — بیت `others` از ورودی‌های
سطح‌اول برداشته می‌شود. آن بیت‌ها تا قبلش هم بی‌اثر بودند (خودِ خانه ۷۵۰ است)، ولی بدون
برداشتنشان اولین حق عبور همه را باز می‌کرد. برگشت‌پذیر است: `--unseal`.

### چه چیزی از نظارت را از دست می‌دهید

**این مهم‌ترین بند این بخش است.** `session-report.sh` و `standup.sh` از
`~/.claude/projects/` می‌خوانند — خانهٔ *شما*. در حالت «د» transcript‌های آن کارشناس در
خانهٔ کاربر خودش نوشته می‌شوند و خانه‌اش مد ۷۰۰ است. پس:

| ابزار | حالت ب | حالت د |
|---|---|---|
| `session-report.sh` | همهٔ حساب‌ها را می‌بیند | نشست‌های آن ایستگاه را **نمی‌بیند** |
| `standup.sh` | از مرز حساب عبور می‌کند | از مرز *کاربر سیستمی* عبور نمی‌کند |
| `station.py --status` | — | «از اینجا خوانده نمی‌شود» گزارش می‌دهد |
| `station.py --sync` | — | آن ایستگاه را رد می‌کند |

یعنی **حالت «د» از نظر دید، نه «ب» بلکه «ج» است** — با این تفاوت که کد روی ماشین شماست
و می‌توانید هر لحظه ایستگاهش را ببندید. نظارت باید از همان مسیری بیاید که در §۵ برای
حالت ج آمده: گیت، اسناد مخزن، و پروتکل مدیر.

اگر دید روی دیسک را هم می‌خواهید، باید صریح به آن پوشه دسترسی خواندن بدهید — که بخشی از
همان ایزولاسیونی را که برایش این حالت را انتخاب کردید پس می‌گیرد. تصمیمش با شماست؛
پیش‌فرض ابزار، ندادن است.

### دو چیزی که در عمل شکست

ثبت می‌شود چون هر بار از نو کشفشان گران است:

- **کاربر ایستگاه رمز ورود ندارد** (عمداً قفل است)، پس کی‌رینگ گنوم هرگز باز نمی‌شود و
  Electron پشت `gcr-prompter` بی‌صدا معلق می‌ماند — پنجره اصلاً بالا نمی‌آید و خطایی هم
  چاپ نمی‌شود. چاره: `--password-store=basic`.
- **گیت روی مخزنی که مالکش کاربر دیگری است اجرا نمی‌شود** («dubious ownership»). این
  بررسی امنیتی خود گیت است و با ACL حل نمی‌شود؛ `safe.directory` لازم است.

### Second station, day one — five more things that failed (`ORG-M2`, 2026-10-13)

Measured on station `redman` (host `dev`, unix user `tech04`) the day technician 04
took over bazaar. Written in English per `playbook/LANGUAGE.md`. Each one cost a
session a detour; provision them before the technician's first session, not after.

| What failed | Observed | Fix (owner: whoever provisions the station) |
|---|---|---|
| `git commit` | `Author identity unknown` — the station user has no `user.name`/`user.email` | Set it in the station user's git config. Until then every commit, and **every dispatch prompt**, carries `git -c user.name='Etebar Dev' -c user.email='dev@etebar.ir' commit …` |
| `docker ps` | `permission denied … docker.sock` — the station user is not in the `docker` group | Add the user to `docker`. Without it there is no dev container, no `nexus` (so host `pnpm` stalls — see `AGENTS.md`), no `psql`, and every card whose acceptance test is a live flow is blocked |
| `git ls-remote origin` | timed out after 15 s (`ssh://git@paayegah.ir:2223`) | Unresolved: key or network. A station that cannot push accumulates local-only commits on a shared-history `main` — check reachability on day one |
| `ledger.sh` self-collision guard | prints `could not determine the calling session's own id via session-report.sh --self` | Unresolved, not investigated. The guard of §۲-۰ is degraded here: `claim`/`close` still work, but a session is not protected from colliding with itself. Read `ledger.sh open` by eye before creating a manager |
| `mcp__scheduled-tasks__*` | present in the desktop app, **absent in a CLI session** on the same station | §۲-۶ of `IMPLEMENTATION_MANAGEMENT.md` only works from the desktop app. From the CLI the fallback is a `spawn_task` chip |
| §۲-۶ routine run (2026-10-13 and -14) | Both runs started, did one or two tool calls (the second set its title), then went silent; the app showed the session as *offline* / "turn in progress", so `run_scheduled_task` refused a re-run and `archive_session` refused until `stop_session` was called first. Neither run reached `ledger.sh claim`. Cause not investigated | On this station, do not rely on routines to start a manager. Have the technician start the session directly (new session, agent `impl-manager`) with a one-line prompt pointing at the routine's `SKILL.md` as the brief. A `spawn_task` chip is **not** a substitute here: it opens in a worktree branch, and this project works on `main` |

One thing that worked and is worth knowing: a predecessor manager that has handed off
but left its ledger row open (`BZR-M15` here) blocks `/impl-manager-chip`. Closing it
on purpose — `ledger.sh close --code <code> --note '…handed off, <sha>'` — then
starting the successor as an ad-hoc routine (§۲-۶) took two tool calls and no click.

---

## ۵. حالت ج — ماشین خودش: نظارت از طریق مخزن

هیچ transcript ندارید. در عوض پروتکل مدیر را به سطح نظارت تبدیل کنید — چون همان پروتکل
هرچه اهمیت دارد را در مخزن می‌نویسد، نه در transcript:

| چه چیزی را چک کنید | کجا |
|---|---|
| فاز کجاست، چه کارتی تمام شده | `docs/<app>/tasks/<phase>/PACK.md` — ستون وضعیت و کامیت |
| چه تصمیم‌هایی گرفته شده و چرا | `HANDOFF.md` همان پوشه، بخش «تصمیم‌های گرفته‌شده» |
| کار واقعاً چه بوده | `git log --oneline --since='2 days ago'` — **`--author` را فیلتر نکنید**، پایین |
| دامنهٔ هر کارت رعایت شده | `./scripts/ops/card-audit.sh --paths '…' --commit <hash>` |
| چیزی جا مانده | `git status --short` — کار کامیت‌نشده یا untracked |

🔴 **`--author` روی این ماشین بی‌فایده است.** همهٔ نشست‌ها با یک هویت گیت کامیت
می‌کنند (`Etebar Dev`)، پس فیلتر نویسنده کامیت‌های نشست‌های دیگر را هم برمی‌گرداند و
شبیه جواب درست به نظر می‌رسد. ۱۴۰۵/۰۷/۰۷ همین اتفاق افتاد: یک نشست با `--author` دنبال
کار خودش گشت و کار نشست دیگری را گرفت. **هویت کامیت را از فهرست فایل‌هایش تشخیص بدهید
(`git show --stat`)، یا از خود آن نشست بپرسید** (`ListAgents` + پیام) — نه از فیلد
نویسنده.

این پنج مورد در همهٔ حالت‌ها معتبرند. در حالت‌های الف و ب هم **گزارش را باور نکنید،
وضعیت git را چک کنید** — واقعاً رخ داده که نشستی نوشت کارش کامیت شده، بعد آن کامیت
revert شد، و کار تست‌شده‌اش untracked ماند بدون اینکه کسی بداند
([`PITFALLS.md`](../playbook/PITFALLS.md)).

---

## ۶. قرارداد عنوان نشست — چیزی که همهٔ این ابزارها به آن تکیه دارند

| نوع نشست | عنوان |
|---|---|
| مدیر یک فاز | `مدیر — <app> / فاز <N>` |
| ادامهٔ مدیر بعد از تحویل | `مدیر — <app> / فاز <N> (ادامه)` |
| کار مستقیم روی یک کارت | `<app>: <کارت>` |

`session-report.sh --manager` عنوان‌هایی را می‌گیرد که **با** `مدیر` یا `manager` شروع
می‌شوند، یا `مدیر پیاده` دارند. عنوان‌هایی مثل «مدیریت دسترسی کاربران» — که نشست فیچرند
نه نشست مدیر — عمداً بیرون می‌مانند. اگر قرارداد رعایت نشود، `--manager` نشست مدیر را
پیدا نمی‌کند و هشدار ۵۰٪ هم دیده نمی‌شود.

عنوان را کارشناس دستی می‌گذارد (`/title` یا از منوی نشست). اگر جا بیفتد، عنوان
خودکار AI جایش می‌نشیند و قرارداد می‌شکند — پس این را در روز اول بگویید.

---

## ۷. روز اول کارشناس فنی — چه چیزی تحویلش بدهید

۱. مخزن، و این ترتیب خواندن:
   [`AGENTS.md`](../../../AGENTS.md) →
   [`docs/core/INDEX.md`](../INDEX.md) →
   [`IMPLEMENTATION_MANAGEMENT.md`](./IMPLEMENTATION_MANAGEMENT.md) →
   [`playbook/PROMPTS.md`](../playbook/PROMPTS.md)
۲. حساب Claude خودش روی همین لپ‌تاپ (حالت ب).
۳. قرارداد عنوان نشست از بخش ۶ — مهم‌ترین عادتی که باید بگیرد.
۴. اینکه نشست مدیر را با agent `impl-manager` شروع کند، نه با یک نشست خالی.
۵. اینکه **روی `main` کار می‌کنیم و شاخهٔ فیچر نمی‌زنیم** — این checkout مشترک است و
   شاخهٔ فیچر کامیت اپ‌های دیگر را می‌بلعد.
۶. اینکه `git add -A` هرگز، و `git status` قبل از هر کامیت.

---

## ۸. آنچه این سند **نمی‌تواند** بدهد

- **دید زنده روی نشست حساب دیگر در برنامه.** ✅ تأیید شد: فهرست همتاهای یک نشست فقط
  حساب لاگین‌شده را دارد — ۳۴ سشن، و هیچ‌کدام از سشن‌های زندهٔ حساب دوم در آن نبود.
  transcript روی دیسک است و `session-report.sh` و `standup.sh` می‌خوانندش، ولی sidebar
  آن نشست را نشان نمی‌دهد و `SendMessage` به آن نمی‌رسد. **فهرست سشن، پیام، و
  scheduled task هر سه per-account اند؛ تنها لایهٔ مشترک، فایل‌سیستم است.** برای
  گفت‌وگوی هم‌زمان، حالت الف لازم است.
- **درصد context لحظه‌ای.** عدد از آخرین درخواست ثبت‌شده در فایل می‌آید؛ اگر نشست وسط
  یک نوبت باشد، چند هزار توکن عقب‌تر است. برای قاعدهٔ ۵۰٪ کافی است.
- **هزینه برای هر نشست.** ستون `COST` فقط وقتی پر است که آن نشست رکورد `cost-state`
  نوشته باشد؛ برای نشست در جریان معمولاً خالی است.

---

**آخرین به‌روزرسانی:** ۱۴۰۵/۰۶/۳۱
