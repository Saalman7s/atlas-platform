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

## Finding: Deployed tree differs from 9b729c0

The deployed frontend tree (`dcbf78c`) is **not** identical to `9b729c0`. The following changes were introduced between `9b729c0` and `dcbf78c`:

**Shortstat:** 261 files changed, 7338 insertions(+), 3169 deletions(-)

This means the numbers in `PLAN.md` §۲ are based on a different tree state than what is currently deployed. The specific files changed include:
- Auth forms and OAuth callback
- Landing page components (hero, features, testimonials, etc.)
- Protected routes (admin, channels, workspace, billing, etc.)
- Components and shared utilities
- Internationalization files (fa.json)
- Package.json and i18n-guard configuration

## پس از baseline

Commits on frontend after `dcbf78c`:
```bash
git -C /home/saeed/projects/shaback log --oneline dcbf78c..HEAD -- frontend/
```

Output: (empty)

**Count:** 0 commits after baseline on frontend.

This confirms the frontend is frozen at `dcbf78c` and no subsequent changes have been deployed.
