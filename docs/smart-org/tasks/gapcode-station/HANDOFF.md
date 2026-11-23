# تحویل SMO-M66 — ایستگاه saeed روی GapCode (۱۴۰۵/۰۸/۲۳)

سعید حساب saeed را از Claude Code به GapCode (`~/.gapcode`) آورد و خواست ایستگاه saeed سازمان هوشمند کامل با GapCode جایگزین شود. انجام و روی سرویس‌های زنده سنجیده شد؛ **هیچ چیز کامیت نشده** (سعید: «آخرش که همه چیز مرتب شد می‌گم کامیت کنی»).

## انجام‌شده
- **چت پنل** (`claude-runner@saeed`، 4030): `services/claude-runner/gapcode-backend.js` (تازه) + `server.js` با `CLAUDE_RUNNER_BACKEND=gapcode` ⇒ `gapcode exec --json` و ترجمه به stream-json. env: `~/.config/claude-runner/saeed.env` (پشتیبان `.bak-gapcode-*`). سنجیده: مستقیم، resume، ابزار shell، از داخل کانتینر ai-print-api. **از UI ی چت پنل سنجیده نشد.** پروفایل owner هنوز read-only (مثل قبل، `config.js`).
- **کنسول 4033**: `services/session-console/lib/gapcode.js` (تازه) + `lib/sessions.js`، `lib/stations.js`، `server.js`: دایرکتوری `gapcode:<home>` ⇒ فهرست/کانتکس/transcript/message/stop از daemon ی GapCode. `/etc/atlas/smart-org-session-console.env`: `saeed=gapcode:/home/saeed/.gapcode,saeed-claude=/home/saeed/.claude,…` (پشتیبان `.bak-smo-m66`). `/etc/atlas/smart-org-panel.env`: برچسب «ایستگاه سعید (GapCode)» (پشتیبان `.bak-smo-m66`). هر دو restart و سالم.
- **مصرف ۵ساعته/هفتگی**: `apps/smart-org/scripts/claude-usage-collector.py` — `saeed=gapcode:/home/saeed/.gapcode` ⇒ `account/rateLimits/read` از daemon. زیر systemd سنجیده.
- **ابزار سشن‌ها** (aatilis_ops، untracked): `tools/gapcode-sessions/{gc_rpc.py,gc_sessions.py,README.md}` — list/spawn/send/stop/archive/role/tail/usage، همه سنجیده.
- `~/.gapcode/AGENTS.md` ⇒ symlink به `~/.claude/CLAUDE.md`؛ یک سطر «ایستگاه saeed = GapCode» در `CLAUDE.md` (پشتیبان `backups/CLAUDE.md.bak-smo-m66`).
- دفتر: `SMO-M66` claim و close شد (`sessions.jsonl`).

## فایل‌های کامیت‌نشده
atlas: `services/claude-runner/{server.js,README.md,gapcode-backend.js}`، `services/session-console/{server.js,README.md,lib/gapcode.js,lib/sessions.js,lib/stations.js}`، `apps/smart-org/scripts/claude-usage-collector.py`، `docs/smart-org/tasks/gapcode-station/HANDOFF.md`، ردیف SMO-M66 در `docs/core/ops/ledger/sessions.jsonl`. aatilis_ops: `tools/gapcode-sessions/`.
کامیت فقط با «کامیت کن» ی سعید: `git add <مسیر>` تک‌تک (checkout مشترک است)، بعد `ledger.sh add-session --commits`.

## باز / منتظر سعید
1. چت پنل روی ایستگاه saeed دسترسی کامل بگیرد؟ (پیشنهاد: `CLAUDE_RUNNER_PROFILE=bypass` روی `~/projects` — ولی `profiles.js` bypass زیر `/home/saeed` را رد می‌کند و در `gapcode-backend.js` پروفایل owner هم read-only است؛ باید تصمیم و تغییر کوچک شود.)
2. failover استخر برای سقف GapCode نیست (`stream-json.ts` فقط متن سقف Claude را می‌شناسد) — متن خطای سقف GapCode را بسنج و به `detectQuotaExhaustion` اضافه کن.
3. فعل‌های successor/wake ی کنسول برای ردیف‌های gapcode پیاده نشده (فعلاً `gc_sessions.py spawn`).
4. فایل `/tmp/sc-test.env` توکن کنسول دارد — سعید پاکش کند (rm خودکار رد شد).
5. تست مرورگر پنل 3019 یک بار در پایان.
