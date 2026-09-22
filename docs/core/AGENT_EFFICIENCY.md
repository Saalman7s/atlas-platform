# Agent Efficiency Guidelines — Token Optimization & Quality

> **Goal**: Deliver high-quality code changes with minimal token consumption. Read files strategically, patch precisely, verify thoroughly.
>
> **Read this alongside [`ops/TOKEN_ECONOMY.md`](./ops/TOKEN_ECONOMY.md).** Measured over
> 154 sessions of this repo, the command-level discipline below is already being
> followed — 93% of tool results come back under 1k tokens. The remaining cost is
> **session length**, not call size: 10 of 154 sessions hold 42% of all token weight.
> Two rules there beat everything on this page: close a manager session at 50% context,
> and delegate exploration instead of doing it in an expensive session.

---

## 1. File Reading Strategy

### Read Only What You Need
- **Use `head -N`** to preview file structure before reading full content
- **Use `grep -A/B N`** to extract specific sections (models, functions, imports)
- **Use `ls -la`** to understand directory structure before diving into files
- **Use `find` with filters** to locate files without reading them all

### Progressive Disclosure
```bash
# BAD: Read entire file immediately
cat apps/etebar/app/dashboard/personnel/[id]/page.tsx

# GOOD: Preview first, read selectively
head -30 apps/etebar/app/dashboard/personnel/[id]/page.tsx
# If you need more context:
head -80 apps/etebar/app/dashboard/personnel/[id]/page.tsx
# Or extract specific section:
grep -A 20 "export default" apps/etebar/app/dashboard/personnel/[id]/page.tsx
```

### Reference Files Efficiently
```bash
# BAD: Read full 1765-line template
cat docs/core/TEMPLATE.md

# GOOD: Read summary first
cat docs/core/AGENT_TEMPLATE.md  # 277 lines, quick reference

# BAD: Read entire Prisma schema
cat packages/core/database/prisma/etebar/schema.prisma

# GOOD: Extract only the model you need
grep -A 20 "model Personnel" packages/core/database/prisma/etebar/schema.prisma

# BETTER FIRST STEP: the names only — 28 models + 31 enums for ~320 tokens
grep -nE '^(model|enum) ' packages/core/database/prisma/etebar/schema.prisma
```

> **When you genuinely do need the whole schema** — a change to the data model across
> several entities, adding tenancy, reworking relations, a wide migration — reading it
> partially is worse than reading it whole: you decide wrongly and the fix costs more
> than the read. The schemas are 1.9k–20.4k tokens, so the read itself is not the
> expensive part; reading it *in the wrong session* is. Delegate it to
> `impl-architect`, whose context ends with the task pack, instead of pulling it into
> a long-lived manager session that re-sends it on every later turn. The full method,
> with the measured numbers, is in
> [`ops/TOKEN_ECONOMY.md`](./ops/TOKEN_ECONOMY.md) §۶.

---

## 2. Patching Strategy

### Use Shell Commands for New Files
```bash
# GOOD: Direct shell creation (no token overhead)
cat > path/to/new-file.tsx << 'EOF'
// file content here
EOF

# BAD: apply_patch for new files (verbose, error-prone)
```

### Use apply_patch for Edits Only
```
# GOOD: Surgical edits with apply_patch
*** Begin Patch
*** Update File: apps/etebar/app/dashboard/personnel/[id]/edit/page.tsx
@@ -11,4 +11,4 @@
-import { EditPersonalInfo } from '../_components/edit-personal-info';
+import { EditPersonalInfo } from '../components/edit-personal-info';
*** End Patch
```

### Batch Related Changes
```
# GOOD: Multiple imports in one patch
*** Begin Patch
*** Update File: apps/etebar/app/dashboard/personnel/[id]/edit/page.tsx
@@ -8,10 +8,10 @@
-import { EditPersonalInfo } from '../_components/edit-personal-info';
-import { EditContactInfo } from '../_components/edit-contact-info';
-import { EditWorkInfo } from '../_components/edit-work-info';
-import { EditBankInfo } from '../_components/edit-bank-info';
+import { EditPersonalInfo } from '../components/edit-personal-info';
+import { EditContactInfo } from '../components/edit-contact-info';
+import { EditWorkInfo } from '../components/edit-work-info';
+import { EditBankInfo } from '../components/edit-bank-info';
*** End Patch

# BAD: Four separate patches for the same file
```

---

## 3. Verification Strategy

### Targeted Typecheck
```bash
# GOOD: Filter output to relevant errors
cd apps/etebar && npx tsc --noEmit 2>&1 | grep -E "(personnel|error TS)" | head -20

# BAD: Full typecheck output (hundreds of lines)
cd apps/etebar && npx tsc --noEmit
```

### Incremental Verification
```bash
# GOOD: Check after each logical step
# Step 1: Create layout
cat > apps/etebar/app/dashboard/personnel/[id]/layout.tsx << 'EOF'
...
EOF

# Step 2: Verify imports exist
ls apps/etebar/app/dashboard/personnel/[id]/components/

# Step 3: Typecheck
cd apps/etebar && npx tsc --noEmit 2>&1 | grep personnel

# BAD: Create 10 files, then typecheck once (hard to debug)
```

---

## 4. API Exploration

### Check Existing Patterns First
```bash
# GOOD: Find similar API routes
ls apps/etebar/app/api/personnel/[id]/

# GOOD: Preview existing route structure
head -30 apps/etebar/app/api/personnel/[id]/route.ts

# BAD: Read full API file without checking structure first
```

### Extract Schema Fields Efficiently
```bash
# GOOD: Get only the model you need
grep -A 25 "model Installment" packages/core/database/prisma/etebar/schema.prisma | head -30

# BAD: Read entire 2000+ line schema file
```

---

## 5. Component Discovery

### Use Directory Listing
```bash
# GOOD: See what components exist
ls vendor/metronic/metronic-tailwind-react-demos/app/\(protected\)/user-management/users/\[id\]/

# GOOD: Preview component structure
head -50 vendor/metronic/.../layout.tsx

# BAD: Read full Metronic component files without previewing
```

---

## 6. Multi-File Operations

### Plan Before Executing
```bash
# GOOD: List files to create, then create them
# Plan:
# 1. layout.tsx (client component with tabs)
# 2. components/personnel-context.tsx (context provider)
# 3. page.tsx (default tab)
# 4. credits/page.tsx (credits tab)
# 5. API routes: [id]/credits/route.ts, [id]/introductions/route.ts

# Execute in order, verify incrementally

# BAD: Create all files blindly, then debug
```

### Reuse Patterns
```bash
# GOOD: Copy similar API route structure
head -30 apps/etebar/app/api/personnel/[id]/credits/route.ts
# Now create introductions/route.ts with same pattern

# BAD: Re-read documentation for each similar file
```

---

## 7. Token Budget Awareness

### Estimate Before Reading
- **Small file** (< 100 lines): ~500 tokens, safe to read
- **Medium file** (100-500 lines): ~2000 tokens, preview first
- **Large file** (500+ lines): ~5000+ tokens, extract sections only
- **Documentation** (1000+ lines): read summary version first

### Prioritize High-Value Reads
1. **AGENTS.md** (always read first) — project-specific rules
2. **AGENT_TEMPLATE.md** (50 lines) — UI quick reference
3. **IMPLEMENTATION_MAP.md** (200 lines) — what's already done
4. **Specific model in schema** (grep -A 20) — only what you need
5. **TEMPLATE.md** (1765 lines) — only if AGENT_TEMPLATE.md insufficient

---

## 8. Quality Checklist (Fast)

After completing work, verify with minimal token cost:

```bash
# 1. Typecheck (filtered)
cd apps/etebar && npx tsc --noEmit 2>&1 | grep -E "(your-feature|error TS)" | head -20

# 2. File structure
ls -la apps/etebar/app/dashboard/your-feature/

# 3. Imports exist
grep "^import" apps/etebar/app/dashboard/your-feature/page.tsx | head -10

# 4. API routes exist
ls apps/etebar/app/api/your-feature/
```

**Do NOT:**
- Re-read files after patching (trust the patch tool)
- Run full typecheck without filtering
- Read documentation twice
- Create files with apply_patch (use shell)

---

## 9. Common Patterns (Copy-Paste Ready)

### Create New Page with API
```bash
# 1. Check existing structure
ls apps/etebar/app/dashboard/similar-feature/
head -30 apps/etebar/app/dashboard/similar-feature/page.tsx

# 2. Create new page (shell, not patch)
cat > apps/etebar/app/dashboard/new-feature/page.tsx << 'EOF'
'use client';
// Source: vendor/metronic/...
import { useQuery } from '@tanstack/react-query';
// ... rest of component
EOF

# 3. Create API route
mkdir -p apps/etebar/app/api/new-feature
cat > apps/etebar/app/api/new-feature/route.ts << 'EOF'
import { NextRequest, NextResponse } from 'next/server';
// ... rest of API
EOF

# 4. Verify
cd apps/etebar && npx tsc --noEmit 2>&1 | grep new-feature
```

### Update Imports in Existing File
```bash
# 1. Preview current imports
head -15 apps/etebar/app/dashboard/feature/page.tsx

# 2. Patch (batch all import changes)
# Use apply_patch tool with proper syntax

# 3. Verify (no need to re-read file)
cd apps/etebar && npx tsc --noEmit 2>&1 | grep feature
```

---

## 10. Anti-Patterns (Avoid)

### Reading files after writing them
```bash
# BAD
cat > file.tsx << 'EOF'
...
EOF
cat file.tsx  # Wasteful! You just wrote it
```

### Full file reads for small changes
```bash
# BAD
cat apps/etebar/app/dashboard/personnel/[id]/page.tsx  # 200 lines
# Just to change one import

# GOOD
head -15 apps/etebar/app/dashboard/personnel/[id]/page.tsx
# See the import, patch it
```

### Unfiltered typecheck
```bash
# BAD
cd apps/etebar && npx tsc --noEmit  # 500+ lines of output

# GOOD
cd apps/etebar && npx tsc --noEmit 2>&1 | grep personnel | head -20
```

### Re-reading documentation
```bash
# BAD
cat docs/core/TEMPLATE.md  # 1765 lines, already read once

# GOOD
# Reference from memory or re-read only specific section:
grep -A 10 "Button variants" docs/core/TEMPLATE.md
```

---

## Summary: Token-Efficient Workflow

1. **Plan** — List files to create/edit (no tokens)
2. **Preview** — `head -N`, `ls`, `grep` (minimal tokens)
3. **Read selectively** — Only what you need (targeted tokens)
4. **Execute** — Shell for new files, patch for edits (efficient)
5. **Verify** — Filtered typecheck (minimal tokens)
6. **Never re-read** — Trust your tools (zero waste)

**Target**: 30-50% token reduction vs. naive approach, zero quality loss.

---

**Example: This personnel refactor**
- Naive approach: ~60K tokens (read all files, full typechecks, re-reads)
- Efficient approach: ~45K tokens (strategic reads, filtered checks, no re-reads)
- **Savings: 25%** with same quality output
