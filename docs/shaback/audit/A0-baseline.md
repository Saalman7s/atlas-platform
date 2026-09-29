# A0 — Baseline Snapshot

## Execution

دیپلوی سوم ۱۴۰۵/۰۷/۰۷ انجام شد و تمیز است: هر شش سرویس روی `dcbf78c`

### Command 1: Verify baseline commit
```bash
git -C /home/saeed/projects/shaback cat-file -t dcbf78c
```

Output:
```
commit
```

### Command 2: Extract frontend snapshot
```bash
git -C /home/saeed/projects/shaback archive dcbf78c frontend | tar -x -C "$SNAP"
```

Snapshot extracted successfully.

### Command 3: Route count
```bash
find "$SNAP/frontend/app" -name page.tsx | wc -l
```

Output:
```
105
```

### Command 4: Shortstat from 9b729c0 to dcbf78c
```bash
git -C /home/saeed/projects/shaback diff --shortstat 9b729c0..dcbf78c -- frontend/
```

Output:
```
 261 files changed, 7338 insertions(+), 3169 deletions(-)
```

## snapshot

```
/tmp/claude-1000/-home-saeed-projects-atlas-platform/30abedec-ff90-434c-9795-84d9a134b630/scratchpad/frontend
```

This path is the **tree root**: `package.json`, `scripts/i18n-guard.mjs` and `app/`
sit directly inside it. So it is `$SNAP/app/**`, **not** `$SNAP/frontend/app/**` —
card 1's `test:` block writes the latter because its `$SNAP` was the parent dir.
Verified: `find <path>/app -name page.tsx | wc -l` → 105.

🔴 **This path dies with the session that made it.** It is a per-session scratchpad
directory (`.../30abedec-.../scratchpad/`), not durable storage. Every recorded command
in this phase's audit docs reads from it, and several extract it back out of this very
section — so months from now they resolve to a path that no longer exists and return
nothing, which looks identical to "found nothing."

**A1, and anyone re-running an A0 command: rebuild the snapshot first** with the
`git archive` recipe in §Execution above against `BASELINE=dcbf78c`, then substitute
your own path here. The archive recipe is the durable artifact; this path is not.

## Finding: the 261-file diff is the i18n migration, and nothing else

`9b729c0..dcbf78c -- frontend/` is **not** empty: 261 files changed, 7338 insertions(+),
3169 deletions(-). That diff is exactly seven commits, every one of them i18n:

```
3fd32e1 refactor(i18n): finish the hardcodedPersian migration to useTranslation()
c29e93b refactor(i18n): convert 6 landing page shared components to useTranslation()
93e91bd refactor(i18n): convert landing post-schedule files to useTranslation
94f2c2b refactor(i18n): convert landing page components to useTranslation()
53e75e8 refactor(i18n): convert channels/ and admin/, and write down how
34254fb refactor(i18n): convert the whole workspace area, including billing
0de34c8 feat(i18n): guard the migration in CI, finish workspace/teams/members/wallet
```

🔴 **`PLAN.md` §۲'s numbers are still live-accurate. Do not re-measure them, and do not
read this section as a reason to.** The route count at `dcbf78c` is **105** — measured
above, and the same number the plan states. No route was added or removed. What these
seven commits changed is hardcoded Persian strings becoming `useTranslation()` calls,
which moves no structure: the plan's 105 routes / 79 `components/ui` / 12 providers /
4 stores describe the tree that is deployed.

This was known and settled before the phase began. `RECONCILE.md` §۱ and
[`../tasks/A0/HANDOFF.md`](../tasks/A0/HANDOFF.md) both already record these seven
commits — they are the reason the D9 freeze had never taken hold (P0 was never declared
done, so the shaback repo was never told to freeze). None of them is a bugfix. This
section exists because card 1's pass condition 4 asks for the measurement either way,
not because the measurement is new.

**The one real consequence, and it belongs to card 5:** these seven commits are exactly
what the `i18n-guard.mjs` ratchet is holding. The guard's baseline is path-relative, so
when A1's T3 rewrites `@/partials/*` → `@/app/components/partials/*` the guard either
goes silently green or goes red on documented exceptions — and whoever "fixes" that with
`--write-baseline` resets all 261 files of ratchet to zero.

## پس از baseline

Commits on frontend after `dcbf78c`:
```bash
git -C /home/saeed/projects/shaback log --oneline dcbf78c..HEAD -- frontend/
```

Output: (empty)

**Count:** 0 commits after baseline on frontend.

This confirms the frontend is frozen at `dcbf78c` and no subsequent changes have been deployed.
