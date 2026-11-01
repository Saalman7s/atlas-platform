# Handoff — استقرار per-user: tech01 روی LXC 103 `dev`

**جانشین** `HANDOFF_TO_OFFICE_SERVER.md` (۰۷/۲۷) برای استقرار tech01.
تاریخ: ۱۴۰۵/۰۸/۱۰ · کارت: ۶۵ (SMO-M23) · مخاطب: «مدیر — سرور دفتر» (CORE)

---

## §۱. وضع موجود سنجیده — ۱۴۰۵/۰۸/۱۰

| چیز | نتیجه | فرمان |
|---|---|---|
| پنل | uid 999، `0.0.0.0:3019` | `ss -ltn \| grep 3019` |
| کنسول saeed | `User=saeed`، `127.0.0.1:4033` | `ss -ltn \| grep 4033` |
| **runner tech01** | `claude-runner-tech01.service` **active**، `User=tech01`، `cwd=/srv/claude/tech01/atlas-platform/services/claude-runner`، `172.17.0.1:4034` LISTEN | `systemctl show claude-runner-tech01 --property=User,WorkingDirectory` · `ss -ltn \| grep 4034` |
| پورت ۴۰۴۳ | LISTEN **نیست** — آزاد | `ss -ltn \| grep 4043` |
| خانه‌ها | saeed(1000)/tech01(1001)/sec01(1002) همه `0700` | `stat -c "%a %U" /home/{saeed,tech01,sec01}` |
| کلون tech01 | `/srv/claude/tech01/` مالک tech01، `0700` | `ls -ld /srv/claude/tech01/` |
| نگهبان پورت | `3019:1000,999,33` · `4033:1000,999` · `5432:1000,999` · `9230:9239:1001` — **۴۰۳۴/۴۰۴۳ ندارد** (4034 روی `172.17.0.1`، نه loopback) | `cat /etc/dev-localport-guard.conf` |
| پروفایل runner | **نسنجیده از uid 1000** — `/etc/atlas/claude-runner-tech01.env` (ناخوانا)؛ CORE-M42 تأیید کرده: bypass | — |

---

## §۲. معماری یک‌نگاهی

```
کاربر پنل (uid 999, 3019) ─ User.linuxUser ─▶ لینوکس
  لینوکس ─┬─ runner چت (مسیر ۱)  172.17.0.1:403x  User=<همان>
           └─ session-console      127.0.0.1:40xx   User=<همان>
```

| لینوکس (uid) | ایستگاه‌ها | runner | کنسول | `CLAUDE_CONFIG_DIR` |
|---|---|---|---|---|
| saeed (1000) | saeed, redman, zeynali | 4030/31/32 ✓ | 4033 ✓ | `/home/saeed/.claude{,-redman,-zeynali}` |
| **tech01 (1001)** | tech01 | 4034 ✓ bypass | **4043 — هنوز نه** | `/home/tech01/.claude-saeed` |

نگاشت‌ها در `SMART_ORG_STATION_LINUX_USERS`، `SMART_ORG_CONSOLE_INSTANCES`، `SMART_ORG_CONSOLE_INSTANCE_TOKENS`، و ستون `User.linuxUser`.

---

## §۲-الف. کارت‌های merge‌شده ۵۸–۶۹ (روی main)

| کارت | sha(ها) | چه آورده |
|---|---|---|
| ۵۸ | `d1d46707` `eeb4c8de` | `CLAUDE_RUNNER_PROFILE=bypass` در `profiles.js`؛ `route-one-instructions.md`؛ `BYPASS_PROFILE.md` |
| ۵۹ | `d45320e5` `94940bbf` | `SESSION_CONSOLE_INSTANCE` در `start.sh`؛ pidfile/logfile per-instance؛ بلوک tech01 در `.env.example` |
| ۶۰ | `ea0ed609` | ستون `User.linuxUser` در Prisma؛ migration `20261031072128_add_user_linux_user`؛ `GET/PATCH /api/staff-access` |
| ۶۱ | `08cd72d0` | `SMART_ORG_CONSOLE_INSTANCES` + `SMART_ORG_CONSOLE_INSTANCE_TOKENS` در `lib/console/instances.ts` |
| ۶۲ | `a9fb5627` | `assertInstanceInScope` در `gate.ts`؛ ConsoleScope per-request از DB |
| ۶۳ | `7d4cd0b9` | `SMART_ORG_STATION_LINUX_USERS` در `lib/smart-org/stations.ts`؛ linux-user gate در `requireRouteOneAccess` |
| ۶۴ | `11d2fbb9` `1035c81b` | ردیف‌های tech01 در `.env.example` ی درگاه + پنل؛ addendum ی `claude-runner/HANDOFF_TO_OFFICE_SERVER.md` |
| ۶۵ | `5d2e0481` | این سند |
| ۶۶ | `f1ca24bc` `992e2dcd` `d0bb4a42` `7adcc16d` | UI چندنمونه‌ای کنسول؛ `consoleInstance` در چت؛ badge نمونه در ریل |
| ۶۷ | `a9ea4aca` | `CLAUDE_RUNNER_STATION_TOKENS` در `services/ai-print-api` (توکن هر ایستگاه) |
| ۶۸ | `612f846d` `d5d87e93` | `normalizeLinuxUser` ⇒ `lib/staff-access/linux-user.ts`؛ check ۲۱/۲۱ |
| ۶۹ | `4aed1dcf` `63cd94c0` `412cb512` `bda13961` | ستون `ChatConversation.consoleInstance`؛ migration `20261101110131_add_chat_console_instance`؛ `assertInstanceInScope` در `console-bridge.ts` |

---

## §۳. چک‌لیست تحویل tech01 — دو گیت

### پیش از هر دو گیت — `git pull` کلون

runner از `/srv/claude/tech01/atlas-platform/services/claude-runner` اجرا می‌شود و باید کارت‌های ۵۸–۶۹ را داشته باشد.

```bash
# با کاربر tech01 (ssh server01 → pct exec → su - tech01):
git -C /srv/claude/tech01/atlas-platform pull
```

پذیرش: `git -C /srv/claude/tech01/atlas-platform log -1 --oneline` ⇒ `c258b303` یا جدیدتر.

---

### گیت ۱ — چت (مسیر ۱) روی ۴۰۳۴

env در `/etc/atlas/claude-runner-tech01.env` (تأیید پس از pull):
`CLAUDE_RUNNER_PROFILE=bypass` · `CLAUDE_RUNNER_CWD=/home/tech01/projects` · `CLAUDE_CONFIG_DIR=/home/tech01/.claude-saeed` · توکن مخصوص (≥۳۲ کاراکتر)

env درگاه: `CLAUDE_RUNNER_STATIONS` ← ردیف `tech01=http://host.docker.internal:4034` ·
`CLAUDE_RUNNER_STATION_TOKENS` ← ردیف `tech01=<همان توکن>`

env پنل: `SMART_ORG_STATION_LINUX_USERS=…,tech01=tech01` · `SMART_ORG_CLAUDE_STATIONS=…,tech01:ایستگاه tech01`

DB (**اول این، بعد env**): `User.linuxUser='tech01'` برای کاربر tech01 و `'saeed'` برای saeed — وگرنه چت saeed بسته می‌شود.

**پذیرش (بی مرورگر):**
```bash
journalctl -u claude-runner-tech01 -n 30 --no-pager | grep -E "profile=bypass|cwd=/home/tech01"
ps -o user= -p $(systemctl show claude-runner-tech01 --property=MainPID --value)  # ⇒ tech01
```
پذیرش مرورگری (یک تست پایانی `impl-tester` روی 3019 — تصمیم ۱۸): tech01 ⇒ ایستگاه `tech01` جواب می‌دهد؛ ایستگاه `saeed` **رد**. saeed ⇒ ایستگاه `tech01` **رد** (تصمیم ۲۰-پ).

---

### گیت ۲ — کنسول روی ۴۰۴۳

یونیت تازه `/etc/systemd/system/smart-org-session-console-tech01.service` با `User=tech01`، `WorkingDirectory=/home/saeed/projects/atlas-platform/services/session-console`، `EnvironmentFile=/etc/atlas/smart-org-session-console-tech01.env`.

env در `/etc/atlas/smart-org-session-console-tech01.env` (mode 0600):
`SESSION_CONSOLE_INSTANCE=tech01` · `SESSION_CONSOLE_PORT=4043` · `SESSION_CONSOLE_TOKEN=<مجزا، ≥۳۲>` ·
`SESSION_CONSOLE_STATIONS=tech01=/home/tech01/.claude-saeed,tech01-redman=/home/tech01/.claude`

env پنل: `SMART_ORG_CONSOLE_INSTANCES=saeed=http://127.0.0.1:4033,tech01=http://127.0.0.1:4043` ·
`SMART_ORG_CONSOLE_INSTANCE_TOKENS=saeed=<توکن-saeed>,tech01=<توکن-tech01>`

**پذیرش (بی مرورگر):**
```bash
curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:4043/sessions   # ⇒ 401
ps -o user= -p $(systemctl show smart-org-session-console-tech01 --property=MainPID --value)  # ⇒ tech01
```
پذیرش مرورگری (همان تست پایانی): tech01 ⇒ ایستگاه‌های `tech01`/`tech01-redman` دیده می‌شوند؛ سشن‌های saeed **نه**. saeed (OWNER) ⇒ همه‌ی نمونه‌ها با badge.

---

### گام عملیاتی — grant ی `CONSOLE_APPROVE_SUCCESSOR` برای tech01 = گام عملیاتی

`CONSOLE_APPROVE_SUCCESSOR = 'console.successor.approve'` (`apps/smart-org/lib/console/auth/capabilities.ts:5`)
کارت ۶۲ auto-grant نمی‌کند. اگر tech01 باید جانشین بسازد این permission را از UI ی roles پنل یا `/api/console/roles` به tech01 بده (فقط OWNER می‌تواند).

---

## §۴. مرز امنیتی

bypass = **بی تأیید انسانی در حلقه** (تصمیم ۱۹). مرز uid + مود 0700 + نگهبان پورت + egress guard است — **نه** فهرست ابزار یا cwd.

نسنجیده از uid 1000: `172.17.0.1:4030-4032` از uid 1001 (CORE §۱-۴) · `/etc/atlas/*.env` و پورت‌های dev DB/Redis از uid 1001 (CORE §۱-۳).

---

## §۵. کار ما نیست

ساخت یونیت‌ها و `/etc/atlas/*.env` · ساخت `/home/tech01/projects` (CORE §۱-۲) · ورود حساب CLI (CORE §۱-۱، تعاملی) · کاربر sec01 (خارج از این فاز، پورت‌های ۴۰۳۵/۴۰۴۵ رزرو) · Production

---

## §۶. درخواست‌های CORE

ببین: [`CORE-REQ-PERUSER.md`](../../../tasks/chat/CORE-REQ-PERUSER.md) — منبع یگانه.
§۳ آزاد است پس از merge ی کارت ۶۹ (`c258b303` روی main).
