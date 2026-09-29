# A0 — Dead Code and Unused Dependencies

> Card [`03`](../tasks/A0/cards/03.md) of the A0 task pack. Snapshot is card 1's
> extract of `BASELINE = dcbf78c` (`docs/shaback/audit/A0-baseline.md`), read-only,
> `$SNAP` below is that snapshot's tree root.

## Method

```bash
docker start nexus
SNAP=$(grep -A2 '^## snapshot' docs/shaback/audit/A0-baseline.md | grep -oE '/[^ ]+' | head -1)
cd "$SNAP" && pnpm install --frozen-lockfile && pnpm dlx knip --reporter markdown
```

`$SNAP` is the tree root (`package.json`, `app/`, `scripts/i18n-guard.mjs` sit
directly inside it) — **not** `$SNAP/frontend`. That is card 1's own `test:` block
form, written when its `$SNAP` was one level up; `A0-baseline.md` says so
explicitly.

knip is not a `frontend/package.json` dependency, so it is pulled with `pnpm dlx`.

pending

## فایل‌های بی‌مصرف

pending

## dependencyهای بی‌مصرف

pending

## مشکوک

pending
