# Rollback point: pre-uzify-consolidation

Created 1405/07/18 (2026-10-10).

## Rollback anchor

```
BASE=3512b961cb9d6b36e891e20ccf29f407ef9d97df
```

Git tag (local, not pushed): `pre-uzify-consolidation`

Database dump: `~/backups/atlas/pre-uzify-consolidation/aatilis_db.dump` (116 KB, custom format)

## Baseline counts (before consolidation)

```
users=2
subscriptions=0
sites=5
users_no_subscription=1
N0=49
onboarding_uzify_files=29
```

## Rollback recipe

### Code rollback
```bash
# Option 1: revert all cards' commits (recommended if all still sit uncommitted)
git revert --no-commit pre-uzify-consolidation..HEAD

# Option 2: restore specific files (if partial rollback needed)
git checkout pre-uzify-consolidation -- apps/onboarding-uzify docker-compose.dev.yml docker-compose.prod.yml docker-compose.etebar-onprem.yml docker/docker-bake.hcl scripts/deploy .claude/launch.json package.json pnpm-lock.yaml
```

### Data rollback
```bash
# Only if card 07's backfill (basic subscriptions) was applied
pg_restore --clean -d aatilis_db ~/backups/atlas/pre-uzify-consolidation/aatilis_db.dump
```

## SEO baseline (pre-merge)

### Constants and metadata (from `apps/onboarding-uzify/app/layout.tsx`)

```typescript
const SITE_URL = 'https://uzify.ir';
const SITE_TITLE = 'یوزیفای - ساخت سایت با هوش مصنوعی';
const SITE_DESCRIPTION =
  'ساخت و میزبانی سایت با هوش مصنوعی — وردپرس، کدنویسی اختصاصی، یا انتقال سایت فعلی شما.';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    template: '%s | یوزیفای',
    default: SITE_TITLE,
  },
  description: SITE_DESCRIPTION,
  openGraph: {
    type: 'website',
    locale: 'fa_IR',
    url: SITE_URL,
    siteName: 'یوزیفای',
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
  twitter: {
    card: 'summary_large_image',
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
};
```

### HTML opening tag (from `apps/onboarding-uzify/app/layout.tsx`)

```html
<html lang="fa" dir="rtl" suppressHydrationWarning className={vazirmatn.variable}>
```

### `robots.ts` (from `apps/onboarding-uzify/app/robots.ts`)

```typescript
import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
    },
    sitemap: 'https://uzify.ir/sitemap.xml',
  };
}
```

### `sitemap.ts` (from `apps/onboarding-uzify/app/sitemap.ts`)

```typescript
import type { MetadataRoute } from 'next';

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: 'https://uzify.ir',
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 1,
    },
  ];
}
```

## aatilis.ir as a managed Site

Query result (schema `aatilis_db`):

```
 id                      | aaPanelSiteName | domain | subdomain | status
-----------+----------+----------+-----------+--------
 cms16j42y00010pnxot5ct2ea | aatilis.ir      |        | aatilis-ir | ACTIVE
```

**Manager note (AAT-M1) — `domain` is empty, and that is meaningful.** `SMO-M2` spotted this in the row above and it is a panel-side fact, not a showcase one. The schema describes the column as `// دامنه واقعی پس از migration (مثلاً "aatilis.ir")`, so in the panel's own vocabulary this site is **not** post-migration: the panel knows `aatilis.ir` as an aaPanel site but has registered no real domain for it. Two consequences, both ours:

1. Any panel logic that gates on `domain` (display, SSL issuance, the migration step) skips this row — which is how "the panel does not serve the root" and "the panel knows the root" are both true at once.
2. When the root actually moves, "should `domain` be filled in?" is a **decision, not a detail**. If it is filled, the `@unique` constraint means no other site can ever claim `aatilis.ir` — probably what we want, but it should be deliberate rather than a side effect.

**Note:** This is dev data only. It indicates that `aatilis.ir` is registered as a site in the dev database with the subdomain `aatilis-ir` and status `ACTIVE`. This is not a statement about production — check production separately before any changes to the `aatilis.ir` root. See PACK.md §2 about the unique constraint on `Site.domain` and `Site.aaPanelSiteName`.

## Saeed-run before any production step

Commands only — none of these are executed by this pack. See card 14 for the full production runbook.

### Production database dump

```bash
# From the prod aatilis-panel container (adjust host/port/credentials as needed)
docker exec <prod-container> pg_dump -U <prod-user> -d aatilis_db > ~/backups/atlas/pre-uzify-consolidation/aatilis_db_prod.dump
```

**Purpose:** Snapshot for a production rollback, if needed after card 14 deploys.

### Current onboarding-uzify image

```bash
docker image ls registry.aatilis.ir/atlas/onboarding-uzify
```

**Purpose:** Record the current image tag before deployment, to know what to restore if rollback is needed.

### aaPanel proxy targets (check today's routing)

Runnable commands (the previous version of this section was comments, which nobody can run — AAT-M1):

```bash
# ON THE PRODUCTION SERVER. Read the vhost proxy target for each host:
grep -rn 'proxy_pass' /www/server/panel/vhost/nginx/uzify.ir.conf \
                      /www/server/panel/vhost/nginx/panel.uzify.ir.conf 2>/dev/null
# OpenLiteSpeed instead of nginx:
grep -rn '3016\|3017' /usr/local/lsws/conf/vhosts/ 2>/dev/null

# Which backend is actually alive, asked from the server itself (loopback only):
curl -sS -o /dev/null -w 'the panel on 3016 -> %{http_code}\n' http://127.0.0.1:3016/api/health
curl -sS -o /dev/null -w 'uzify on 3017    -> %{http_code}\n' http://127.0.0.1:3017/api/health
```

Write the two answers down here before card 14 runs:

| host | proxied to port (today) | filled in by |
|---|---|---|
| `uzify.ir` | _unknown — 3016 or 3017, see below_ | |
| `panel.uzify.ir` | _expected 3016_ | |

⚠️ **Ask the origin, never the edge.** ArvanCloud fronts both hosts, so `curl https://uzify.ir/` from anywhere outside answers from the Arvan edge and tells you nothing about which container is behind it (pitfall ت۲۴). Only the loopback `curl` on the server settles it.

⚠️ **This is a genuinely open question, not a formality.** `docs/aatilis-panel/uzify/tasks/TASKS.md` (UZ-02) says the retarget of `uzify.ir` from 3016 to 3017 was **deliberately deferred** and its checkbox is still unticked, while UZ-04's status line says the app is live on `uzify.ir`. The two disagree and the repo cannot settle it. If `uzify.ir` is still on 3016 (the stopgap serving the panel), then the public marketing site was never actually live and the consolidation is simpler than the pack assumes.

**Purpose:** Verify that the proxy targets match the port assignments in the consolidation runbook before switching traffic. The consolidation moves `onboarding-uzify` from port 3017 to run within `aatilis-panel` on port 3005, but aaPanel's proxy rules must be updated in lockstep or users see broken routing.

**Important:** No card in this pack touches production infrastructure, DNS, or proxy rules. All changes in cards 01–13 are in the dev checkout on this machine. Card 14 documents the steps Saeed will run after reviewing the dev verification in card 09.
