# HANDOFF — kalapix / closeout phase

> Written by manager session **`KPX-M4`** on ۱۴۰۵/۰۷/۰۷ (2026-09-29).
> Previous handoff: `KPX-M3` — **rewritten**, do not go looking for it.
> Next session: **`KPX-M5`**.
> pack: [`PACK.md`](./PACK.md) · cards: [`cards/`](./cards/) · protocol:
> [`../../../core/ops/IMPLEMENTATION_MANAGEMENT.md`](../../../core/ops/IMPLEMENTATION_MANAGEMENT.md)

## Do this first

1. Session title: `مدیر — kalapix / KPX-M5`
2. `git log --oneline -5` and `git status --porcelain`. **Other sessions share this checkout** — at the
   time of writing, `scripts/ops/ledger.sh`, `docs/core/ops/ledger/sessions.jsonl.lock`,
   `apps/kalapix/app/candidates/page.tsx` and `packages/core/scraper/src/browser.ts` were other
   people's live work. Leave them alone.
3. **Card [۳۶](./cards/36.md) is Saeed's new priority** — the operator workflow for products with no
   image. Dispatch it first; it needs no production access.
4. **Check on card [۳۴](./cards/34.md), do not restart it blindly** — it is now running **detached on
   pve1**, see «Card ۳۴ is running by itself» below.
5. Then card [۳۵](./cards/35.md) — written, never executed, needs no server.

## What this session closed

**The phase's core claim is now proven, not assumed.** Cards ۵, ۹ and ۱۱ had been "done in practice,
never formally closed" for two sessions. An independent `impl-verify` pass (card ۳۱) measured all
three. The record is [`../../deployment/PROD_VERIFY_FORGE.md`](../../deployment/PROD_VERIFY_FORGE.md).

| card | what closed it | commit |
|---|---|---|
| ۲ | ROADMAP no longer claims the co-op server is the destination | `e7d25f53` |
| ۵ · ۹ · ۱۱ | independent verification, card ۳۱ | — (operational) |
| ۳۱ | the verification pass itself | — (operational) |
| ۳۲ | `PROD_VERIFY_FORGE.md` + the `ONPREM.md` user fix | `3ebe9fee` `ef05b146` `b7624a51` |
| ۳۳ | the data disk is now inside `vzdump` | — (operational) |

Measured on ۱۴۰۵/۰۷/۰۷: **۶** migrations applied / **۰** failed · **۲۳** tables · health **۲۰۰**/**۲۰۰**
· **۵۷٬۱۵۸** `images` rows · a real object **۲۰۰**, **۵۲٬۰۵۵** bytes via `kalapics.ir` · `/data/minio`
**۲۴G** · worker `running`, ۰ restarts, ۵ BullMQ queues.

## Where card ۳۴ actually got to — read before restarting it

The worker died on a **weekly rate limit**, mid-copy. It left real state on disk. **Do not assume a
second copy exists, and do not assume the directory is empty either.**

| | |
|---|---|
| destination, found | `/mnt/backup-ext` on **pve1** — `/dev/sdc1`, exfat, **۲۸۳G free** of 932G |
| route, found | a **direct pve1 → forge LAN path** works, bypassing the slow tunnel entirely |
| what it wrote | `/mnt/backup-ext/kalapix-offsite-copy-20260929/` |
| `dumps/` | 🔴 **empty** — no `pg_dump` was copied at all |
| `minio-kalapix-images/` | 🔴 **۴۷٬۵۱۱** entries against **۷۶٬۶۱۵** expected objects — **partial** |

So the copy is roughly two-thirds of the objects and none of the dumps. Decide whether to resume into
that directory or start a clean one; either is defensible, but **say which you did**.

⚠️ `du -sh` and recursive `ls` on that exfat directory **time out** — they killed two of my probes at
90s and 120s. A plain `ls -la` of one level returns fine. Budget for that, or count from the source
side instead.

## Card ۳۴ is running by itself — check it, do not restart it

`KPX-M4` left it running **detached on pve1** so it does not depend on any session:

| | |
|---|---|
| script | `/root/kalapix-offsite.sh` on pve1 |
| launched | `setsid nohup`, parent PID 1 — surviving disconnects by design |
| log | `/mnt/backup-ext/kalapix-offsite-copy-20260929/copy.log` |
| stdout | `/root/kalapix-offsite.out` |

```bash
ssh tavonigas-pve-remote 'LC_ALL=C tail -20 /mnt/backup-ext/kalapix-offsite-copy-20260929/copy.log'
ssh tavonigas-pve-remote 'LC_ALL=C ps -ef | grep -E "kalapix-offsite|rsync" | grep -v grep'
```

It copies `forge:/data/minio/kalapix-images` and `forge:/data/kalapix/backup/dumps` over the direct
pve1→forge LAN path, then verifies itself: it counts `xl.meta` at the destination against **۷۶٬۶۱۵**
(the source count, confirmed on forge) and runs `pg_restore --list` on the **copied** dump expecting
**۲۳** `TABLE DATA` entries. The log ends with `RESULT objects: PASS` or `MISMATCH`, then `=== DONE ===`.

**It is safe to re-run** — `rsync -rt --partial`, no `--delete`, read-only at the source. It uses
`--no-perms --no-owner --no-group` because the destination is exfat and `-a` would error on every file.

🔴 **Do not declare the backup gap closed until that log says `PASS` and `DONE`.** If it says
`MISMATCH`, the short-by number is in the log — re-run the script, do not hand-copy.

⚠️ `du -sh` and recursive `ls` on that exfat directory **hang**. One of `KPX-M4`'s probes was still
running 90 minutes later and had to be killed because it was competing with the copy for I/O. Read the
log instead of measuring the directory.

## The backup gap — half closed, and the half that is left is the important half

`CORE-M2` found that kalapix production data had **no backup at all**: `scsi1` (the 150G disk holding
`/data`) carried `backup=0`, so the nightly `vzdump` reported success every night while copying only
the 48G root disk. The image bucket, the production postgres volume, **and the `pg_dump` output
directory itself** all sat on the excluded disk.

**Card ۳۳ fixed that half and it is verified** — I checked on `pve1` myself, not from the report:

```
INFO: include disk 'scsi0' 'local-zfs:vm-210-disk-0' 48G
INFO: include disk 'scsi1' 'shakhsi-data:vm-210-disk-1' 150G
INFO: transferred 198.00 GiB in 814 seconds (249.1 MiB/s)
INFO: archive file size: 54.51GB
```

`198.00 GiB` against a `48.00 GiB` baseline. Note `transferred` is **allocation** size (48+150) and is
the measure of **coverage**; `archive file size` is the measure of **space**. They get confused
constantly — do not read 54.5GB as the data volume.

**The half that is left is card ۳۴**, and it matters more: everything still lives on one machine. VM
210 dying still loses the lot.

### Two follow-ups this session deliberately did not turn into cards

- **Tomorrow morning, look at the 03:30 archive.** My manual `vzdump` ran without `--compress zstd`
  (the card's `test:` line omitted it), so it produced an uncompressed **54.5GB** `.vma`. The nightly
  job has `compress zstd` in `/etc/pve/jobs.cfg` — untouched — so tonight's should come back
  compressed. **That compressed number, not 54.5GB, is what any `keep-daily=7` judgement must be based
  on.** ۵۵۷G was free, so this is a look, not an emergency.
- 🔴 **A backup test can delete a real backup.** My manual run's retention (`keep-daily=7`) pruned
  *this morning's* 03:30 archive as a side effect, because same calendar day. No coverage was lost —
  the pruned one was `scsi0`-only and today's is more complete, and 2026-09-28's is still there — but
  the shape of the risk is the point. Before any manual `vzdump` on a storage that has a scheduled
  job: pass `--prune-backups keep-all=1`, use another storage, or read `jobs.cfg` first and know which
  archive dies. Recorded by `CORE-M2` as a ت۲۳ continuation (`6fb55ba9`).

## Traps this session paid for

- 🔴 **The postgres user on `forge` is `kalapix`, not `atlas`.** `ONPREM.md:467` said `atlas` and was
  wrong; `psql -U atlas` fails with `role "atlas" does not exist`. Fixed in `b7624a51`, but it cost
  card ۳۱ its first attempt. **I wrote that error into the card myself by trusting the doc** — the
  worker caught it.
- **`curl` is not installed in the `kalapix-app` image** (it is in `kalapix-api`). Use `node -e`.
- **The images route is `/api/v1/images`**; `/images` returns `404`.
- **`docker` on `forge` needs `sudo`** — without it you get a permission error that reads like a dead
  daemon.
- **`card-audit.sh` cannot check meaning.** Card ۳۲'s commit was structurally perfect — correct scope,
  three files, all under `docs/kalapix/` — and the document inside it said MinIO holds **۲۰۰ objects**
  (that was the HTTP status code) and that `scsi1` «is backed up, **but** `backup=0`». Both found by
  reading the diff, neither findable by any structural check. This is ت۲۰ and it is still true.
- **The correction prompt must say «به مقادیر فنی دست نزن» explicitly** — and when some values *do*
  change, enumerate exactly which. That worked: one pass, five defects fixed, every verified number
  intact.

## Date — settled this session, do not reopen

`۱۴۰۵/۰۷/۰۷ ≡ 2026-09-29`. A `۱۴۰۵/۰۷/۱۳` was circulating in core docs; it is **six days in the
future**, propagated from a bazaar doc (`a65acde5`). `CORE-M2` corrected eleven files (`3eea3c4a`,
`287ac365`) and recorded it as **ت۳۱**, whose rule is: **always write the Gregorian equivalent in
parentheses** — `۱۴۰۵/۰۷/۰۷ (2026-09-29)`. That is the only thing that makes the next error findable.
Keeping Jalali dates out of filenames (hence `PROD_VERIFY_FORGE.md`) was recorded there as correct.

One known-unfixed instance: «`BZR-M5`، ۱۴۰۵/۰۷/۰۸» in `IMPLEMENTATION_MANAGEMENT.md` — nobody knows
that session's real date.

## Still open, and who owns it

| item | owner | note |
|---|---|---|
| card ۳۶ — operator image workflow | **you** | 🔴 **Saeed's new priority.** Needs no production access |
| card ۳۴ — the second copy | **running by itself** | check the log; only re-run if it says `MISMATCH` |
| card ۳۵ — kalapix ledger rows | **you** | `ledger.sh best kalapix` still answers nothing; 58 rows exist for other apps, kalapix has none. Needs no server |
| phase ۶ and ۷ acceptance tests | **Saeed** | live fetch of 50 barcodes is an irreversible third-party action; phase ۶ needs a raw V07 image dataset nobody has located |
| retention after the first compressed nightly | you, tomorrow | see above |
| the laptop's 24G dev MinIO volume | **`CORE-M2`, then Saeed** | 🔴 it is currently the only real second copy. **Do not delete or prune it under any circumstances**, and deleting it after card ۳۴ lands is still Saeed's call, not a card's |
| `scsi1` backup coverage | ✅ done | card ۳۳ |

## Two things that are no longer true

- **kalapix is no longer an always-on dev service.** Saeed removed it on ۱۴۰۵/۰۷/۰۸ (2026-09-29);
  repo `AGENTS.md` now says so. `dev_stack.py` still refuses to stop it — that tool lives in
  `aatilis_ops`, a different repo, so it is stale, not authoritative.
- **`PACK.md`'s acceptance tests for cards ۵/۹/۱۱ are obsolete** — they target the old co-op stack
  (`tavonigas-local`, `atlas-postgres-prod`, `127.0.0.1:9010`). `cards/31.md` has the current ones.
  The old card-۲ text inside `PACK.md` is marked ⛔ منسوخ for the same reason.

## Format note

Cards now follow the `CORE-M1` convention: **one file per card**, in `cards/NN.md`, written in
**English**, measured 3–8.8× cheaper than making a worker read a whole pack. `PACK.md` is still the old
single-file format and is being migrated only as pieces of it are touched. Dispatch with:

> Read and execute `docs/kalapix/tasks/closeout/cards/34.md`. The shared header is `../PACK.md`.
