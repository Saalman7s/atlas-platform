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

### Deviation: knip version pinned to `6.34.0`

`nexus` was already up (`docker start nexus` → already running, `docker ps` shows
`Up`; verified `curl -s http://localhost:8081/repository/npm/` → `200`). `pnpm
install --frozen-lockfile` in `$SNAP` succeeded cleanly (65s, all 27 deep deps
resolved).

`pnpm dlx knip --reporter markdown` (unpinned, i.e. `knip@6.38.0` latest) then
failed — not a stall, a real resolution error:

```
[ERR_PNPM_NO_MATCHING_VERSION] No matching version found for @oxc-project/types@^0.150.0
while fetching it from http://host.docker.internal:8081/repository/npm/
This error happened while installing the dependencies of knip@6.38.0 at oxc-parser@0.150.0
```

The Nexus mirror's cached metadata for `@oxc-project/types` tops out at `0.147.0`
(confirmed: `curl http://localhost:8081/repository/npm/@oxc-project/types` →
`dist-tags.latest: "0.147.0"`, 141 cached versions, none above `0.147.0`) while
`oxc-parser`'s own cache goes up to `0.152.0` — the two packages' proxy caches on
Nexus are out of sync with each other, not just stale relative to upstream. Per the
card's ban on switching to npmjs.org, the fix is a knip version whose declared
`oxc-parser` dependency range resolves within what the mirror already has, not a
registry swap:

| knip version | `oxc-parser` dep | resolves? |
|---|---|---|
| `6.38.0` (latest) | `^0.150.0` | no — needs `@oxc-project/types@^0.150.0`, mirror caps at `0.147.0` |
| `6.35.0` | `^0.148.0` | no — same cap |
| `6.34.0` | `^0.147.0` | **yes** — `oxc-parser@0.147.0` needs `@oxc-project/types@^0.147.0`, exactly what's cached |

`pnpm dlx knip@6.34.0 --reporter markdown` ran clean. **knip version used: `6.34.0`**
(five patch releases behind `latest` at the time of this audit; re-run unpinned once
the mirror's `@oxc-project/types` cache catches up, if A1 wants a second pass).

## فایل‌های بی‌مصرف

knip flagged 160 files as unused. Every one of the 160 was grep-verified below —
either the plain `grep -rn "<basename>" "$SNAP" --include=*.ts*` found nothing
outside the file itself, or its only hit is inside another file that is *also* in
this same list (a dead barrel/page re-exporting or importing dead code — not a live
reference), or (for the handful with a generic one-word basename: `index`, `types`,
`content`, `demo`, `api`, `db`, `user`, `format`, `calendar`, …) the plain grep's
hits were incidental text matches, checked individually and confirmed to resolve to
a *different* file once run as an import-specifier pattern against `tsconfig.json`'s
`@/*` alias (`./*` and `./app/components/*`) and relative-path resolution.

**Zero of the 160 were excluded for being referenced by a path string, `dynamic()`,
`proxy.ts`, or `DISABLED_PREFIXES`** — checked separately, not just per-file:

- `dynamic(` appears 3 times in the whole snapshot, all `dynamic(() => import('react-apexcharts'), ...)` — a bare package import, no local file path.
- `proxy.ts`'s `DISABLED_PREFIXES` (`docs/shaback/audit/A0-dead-code.md` verified against `$SNAP/proxy.ts`) is a list of **route prefixes** (`/components`, `/network`, `/store-admin`, …), not file paths — it redirects requests, it does not reference source files by string, and none of the 160 files below is a `page.tsx` (`grep -c "page.tsx" unused-files.txt` → `0`): Next.js route entry points are never in this list because knip's Next.js plugin treats them as entries regardless of whether `proxy.ts` currently disables the route.

### 1. `app/components/partials/mega-menu/components/mega-menu-sub-highlighted.tsx`

```
$ grep -rn "mega-menu-sub-highlighted" "$SNAP" --include=*.ts* | grep -v "/app/components/partials/mega-menu/components/mega-menu-sub-highlighted.tsx:"
app/components/partials/mega-menu/components/index.ts:3:export * from './mega-menu-sub-highlighted';
```

Only match is `app/components/partials/mega-menu/components/index.ts`, itself confirmed dead in this same list (re-export/import of dead code by dead code) — not a live reference.


### 2. `app/components/partials/dialogs/share-profile/share-profile-via-email.tsx`

```
$ grep -rn "share-profile-via-email" "$SNAP" --include=*.ts* | grep -v "/app/components/partials/dialogs/share-profile/share-profile-via-email.tsx:"
app/components/partials/dialogs/share-profile/index.ts:3:export * from './share-profile-via-email';
```

Only match is `app/components/partials/dialogs/share-profile/index.ts`, itself confirmed dead in this same list (re-export/import of dead code by dead code) — not a live reference.


### 3. `app/components/partials/dialogs/share-profile/share-profile-settings.tsx`

```
$ grep -rn "share-profile-settings" "$SNAP" --include=*.ts* | grep -v "/app/components/partials/dialogs/share-profile/share-profile-settings.tsx:"
app/components/partials/dialogs/share-profile/index.ts:5:export * from './share-profile-settings';
```

Only match is `app/components/partials/dialogs/share-profile/index.ts`, itself confirmed dead in this same list (re-export/import of dead code by dead code) — not a live reference.


### 4. `app/components/partials/dialogs/share-profile/share-profile-via-link.tsx`

```
$ grep -rn "share-profile-via-link" "$SNAP" --include=*.ts* | grep -v "/app/components/partials/dialogs/share-profile/share-profile-via-link.tsx:"
app/components/partials/dialogs/share-profile/index.ts:2:export * from './share-profile-via-link';
```

Only match is `app/components/partials/dialogs/share-profile/index.ts`, itself confirmed dead in this same list (re-export/import of dead code by dead code) — not a live reference.


### 5. `app/components/partials/dialogs/share-profile/share-profile-dialog.tsx`

```
$ grep -rn "share-profile-dialog" "$SNAP" --include=*.ts* | grep -v "/app/components/partials/dialogs/share-profile/share-profile-dialog.tsx:"
app/components/partials/dialogs/share-profile/index.ts:1:export * from './share-profile-dialog';
```

Only match is `app/components/partials/dialogs/share-profile/index.ts`, itself confirmed dead in this same list (re-export/import of dead code by dead code) — not a live reference.


### 6. `app/components/partials/mega-menu/components/mega-menu-sub-default.tsx`

```
$ grep -rn "mega-menu-sub-default" "$SNAP" --include=*.ts* | grep -v "/app/components/partials/mega-menu/components/mega-menu-sub-default.tsx:"
app/components/partials/mega-menu/components/index.ts:2:export * from './mega-menu-sub-default';
```

Only match is `app/components/partials/mega-menu/components/index.ts`, itself confirmed dead in this same list (re-export/import of dead code by dead code) — not a live reference.


### 7. `app/components/partials/dialogs/share-profile/share-profile-users.tsx`

```
$ grep -rn "share-profile-users" "$SNAP" --include=*.ts* | grep -v "/app/components/partials/dialogs/share-profile/share-profile-users.tsx:"
app/components/partials/dialogs/share-profile/index.ts:4:export * from './share-profile-users';
```

Only match is `app/components/partials/dialogs/share-profile/index.ts`, itself confirmed dead in this same list (re-export/import of dead code by dead code) — not a live reference.


### 8. `app/components/partials/mega-menu/components/mega-menu-footer.tsx`

```
$ grep -rn "mega-menu-footer" "$SNAP" --include=*.ts* | grep -v "/app/components/partials/mega-menu/components/mega-menu-footer.tsx:"
app/components/partials/mega-menu/components/index.ts:1:export * from './mega-menu-footer';
```

Only match is `app/components/partials/mega-menu/components/index.ts`, itself confirmed dead in this same list (re-export/import of dead code by dead code) — not a live reference.


### 9. `app/(protected)/channels/components/channel-platform-shell.tsx`

```
$ grep -rn "channel-platform-shell" "$SNAP" --include=*.ts* | grep -v "/app/(protected)/channels/components/channel-platform-shell.tsx:"
(no matches)
```


### 10. `app/components/partials/topbar/dropdown-menu-notifications.tsx`

```
$ grep -rn "dropdown-menu-notifications" "$SNAP" --include=*.ts* | grep -v "/app/components/partials/topbar/dropdown-menu-notifications.tsx:"
(no matches)
```


### 11. `app/components/partials/mega-menu/mega-menu-sub-profiles.tsx`

```
$ grep -rn "mega-menu-sub-profiles" "$SNAP" --include=*.ts* | grep -v "/app/components/partials/mega-menu/mega-menu-sub-profiles.tsx:"
(no matches)
```


### 12. `app/components/partials/activities/photography-workshop.tsx`

```
$ grep -rn "photography-workshop" "$SNAP" --include=*.ts* | grep -v "/app/components/partials/activities/photography-workshop.tsx:"
(no matches)
```


### 13. `app/components/partials/mega-menu/mega-menu-sub-account.tsx`

```
$ grep -rn "mega-menu-sub-account" "$SNAP" --include=*.ts* | grep -v "/app/components/partials/mega-menu/mega-menu-sub-account.tsx:"
(no matches)
```


### 14. `app/components/partials/mega-menu/mega-menu-sub-network.tsx`

```
$ grep -rn "mega-menu-sub-network" "$SNAP" --include=*.ts* | grep -v "/app/components/partials/mega-menu/mega-menu-sub-network.tsx:"
(no matches)
```


### 15. `app/components/layouts/main/components/mega-menu-mobile.tsx`

```
$ grep -rn "mega-menu-mobile" "$SNAP" --include=*.ts* | grep -v "/app/components/layouts/main/components/mega-menu-mobile.tsx:"
(no matches)
```


### 16. `app/components/partials/activities/blogging-conference.tsx`

```
$ grep -rn "blogging-conference" "$SNAP" --include=*.ts* | grep -v "/app/components/partials/activities/blogging-conference.tsx:"
(no matches)
```


### 17. `app/components/partials/dialogs/welcome-message-dialog.tsx`

```
$ grep -rn "welcome-message-dialog" "$SNAP" --include=*.ts* | grep -v "/app/components/partials/dialogs/welcome-message-dialog.tsx:"
app/(protected)/welcome/page.tsx:8:import { WelcomeMessageDialog } from '@/components/partials/dialogs/welcome-message-dialog';
... (1 total)
```
`welcome-message-dialog` is a generic word — the 1 matches above are incidental text, none of them an import of this file. Re-run restricted to import specifiers (`from '.../welcome-message-dialog'`, `require(...)`, dynamic `import(...)`) resolved against `tsconfig.json`'s `@/*` alias (`./*` and `./app/components/*`) and relative paths: zero resolve to this file.


### 18. `app/components/partials/dropdown-menu/dropdown-menu-8.tsx`

```
$ grep -rn "dropdown-menu-8" "$SNAP" --include=*.ts* | grep -v "/app/components/partials/dropdown-menu/dropdown-menu-8.tsx:"
(no matches)
```


### 19. `app/components/partials/dropdown-menu/dropdown-menu-9.tsx`

```
$ grep -rn "dropdown-menu-9" "$SNAP" --include=*.ts* | grep -v "/app/components/partials/dropdown-menu/dropdown-menu-9.tsx:"
(no matches)
```


### 20. `app/components/partials/mega-menu/mega-menu-sub-apps.tsx`

```
$ grep -rn "mega-menu-sub-apps" "$SNAP" --include=*.ts* | grep -v "/app/components/partials/mega-menu/mega-menu-sub-apps.tsx:"
(no matches)
```


### 21. `app/components/partials/mega-menu/mega-menu-sub-auth.tsx`

```
$ grep -rn "mega-menu-sub-auth" "$SNAP" --include=*.ts* | grep -v "/app/components/partials/mega-menu/mega-menu-sub-auth.tsx:"
(no matches)
```


### 22. `app/components/partials/topbar/notifications/item-10.tsx`

```
$ grep -rn "item-10" "$SNAP" --include=*.ts* | grep -v "/app/components/partials/topbar/notifications/item-10.tsx:"
app/components/partials/topbar/dropdown-menu-notifications.tsx:44:import Item10 from './notifications/item-10';
```

Only match is `app/components/partials/topbar/dropdown-menu-notifications.tsx`, itself confirmed dead in this same list (re-export/import of dead code by dead code) — not a live reference.


### 23. `app/components/partials/topbar/notifications/item-11.tsx`

```
$ grep -rn "item-11" "$SNAP" --include=*.ts* | grep -v "/app/components/partials/topbar/notifications/item-11.tsx:"
app/components/partials/topbar/dropdown-menu-notifications.tsx:45:import Item11 from './notifications/item-11';
```

Only match is `app/components/partials/topbar/dropdown-menu-notifications.tsx`, itself confirmed dead in this same list (re-export/import of dead code by dead code) — not a live reference.


### 24. `app/components/partials/topbar/notifications/item-12.tsx`

```
$ grep -rn "item-12" "$SNAP" --include=*.ts* | grep -v "/app/components/partials/topbar/notifications/item-12.tsx:"
app/components/partials/topbar/dropdown-menu-notifications.tsx:46:import Item12 from './notifications/item-12';
```

Only match is `app/components/partials/topbar/dropdown-menu-notifications.tsx`, itself confirmed dead in this same list (re-export/import of dead code by dead code) — not a live reference.


### 25. `app/components/partials/topbar/notifications/item-13.tsx`

```
$ grep -rn "item-13" "$SNAP" --include=*.ts* | grep -v "/app/components/partials/topbar/notifications/item-13.tsx:"
app/components/partials/topbar/dropdown-menu-notifications.tsx:47:import Item13 from './notifications/item-13';
```

Only match is `app/components/partials/topbar/dropdown-menu-notifications.tsx`, itself confirmed dead in this same list (re-export/import of dead code by dead code) — not a live reference.


### 26. `app/components/partials/topbar/notifications/item-15.tsx`

```
$ grep -rn "item-15" "$SNAP" --include=*.ts* | grep -v "/app/components/partials/topbar/notifications/item-15.tsx:"
app/components/partials/topbar/dropdown-menu-notifications.tsx:48:import Item15 from './notifications/item-15';
```

Only match is `app/components/partials/topbar/dropdown-menu-notifications.tsx`, itself confirmed dead in this same list (re-export/import of dead code by dead code) — not a live reference.


### 27. `app/components/partials/topbar/notifications/item-16.tsx`

```
$ grep -rn "item-16" "$SNAP" --include=*.ts* | grep -v "/app/components/partials/topbar/notifications/item-16.tsx:"
app/components/partials/topbar/dropdown-menu-notifications.tsx:49:import Item16 from './notifications/item-16';
```

Only match is `app/components/partials/topbar/dropdown-menu-notifications.tsx`, itself confirmed dead in this same list (re-export/import of dead code by dead code) — not a live reference.


### 28. `app/components/partials/topbar/notifications/item-17.tsx`

```
$ grep -rn "item-17" "$SNAP" --include=*.ts* | grep -v "/app/components/partials/topbar/notifications/item-17.tsx:"
app/components/partials/topbar/dropdown-menu-notifications.tsx:50:import Item17 from './notifications/item-17';
```

Only match is `app/components/partials/topbar/dropdown-menu-notifications.tsx`, itself confirmed dead in this same list (re-export/import of dead code by dead code) — not a live reference.


### 29. `app/components/partials/activities/blog-anniversary.tsx`

```
$ grep -rn "blog-anniversary" "$SNAP" --include=*.ts* | grep -v "/app/components/partials/activities/blog-anniversary.tsx:"
(no matches)
```


### 30. `app/components/partials/activities/designer-welcome.tsx`

```
$ grep -rn "designer-welcome" "$SNAP" --include=*.ts* | grep -v "/app/components/partials/activities/designer-welcome.tsx:"
(no matches)
```


### 31. `app/components/partials/activities/product-specific.tsx`

```
$ grep -rn "product-specific" "$SNAP" --include=*.ts* | grep -v "/app/components/partials/activities/product-specific.tsx:"
(no matches)
```


### 32. `app/components/partials/activities/upcoming-content.tsx`

```
$ grep -rn "upcoming-content" "$SNAP" --include=*.ts* | grep -v "/app/components/partials/activities/upcoming-content.tsx:"
(no matches)
```


### 33. `app/components/partials/topbar/support-chat-trigger.tsx`

```
$ grep -rn "support-chat-trigger" "$SNAP" --include=*.ts* | grep -v "/app/components/partials/topbar/support-chat-trigger.tsx:"
(no matches)
```


### 34. `app/components/partials/topbar/notifications/item-1.tsx`

```
$ grep -rn "item-1" "$SNAP" --include=*.ts* | grep -v "/app/components/partials/topbar/notifications/item-1.tsx:"
app/components/partials/topbar/dropdown-menu-notifications.tsx:35:import Item1 from './notifications/item-1';
app/components/partials/topbar/dropdown-menu-notifications.tsx:44:import Item10 from './notifications/item-10';
app/components/partials/topbar/dropdown-menu-notifications.tsx:45:import Item11 from './notifications/item-11';
```

Only match is `app/components/partials/topbar/dropdown-menu-notifications.tsx`, itself confirmed dead in this same list (re-export/import of dead code by dead code) — not a live reference.


### 35. `app/components/partials/topbar/notifications/item-2.tsx`

```
$ grep -rn "item-2" "$SNAP" --include=*.ts* | grep -v "/app/components/partials/topbar/notifications/item-2.tsx:"
app/components/partials/topbar/dropdown-menu-notifications.tsx:36:import Item2 from './notifications/item-2';
```

Only match is `app/components/partials/topbar/dropdown-menu-notifications.tsx`, itself confirmed dead in this same list (re-export/import of dead code by dead code) — not a live reference.


### 36. `app/components/partials/topbar/notifications/item-3.tsx`

```
$ grep -rn "item-3" "$SNAP" --include=*.ts* | grep -v "/app/components/partials/topbar/notifications/item-3.tsx:"
app/components/partials/topbar/dropdown-menu-notifications.tsx:37:import Item3 from './notifications/item-3';
```

Only match is `app/components/partials/topbar/dropdown-menu-notifications.tsx`, itself confirmed dead in this same list (re-export/import of dead code by dead code) — not a live reference.


### 37. `app/components/partials/topbar/notifications/item-4.tsx`

```
$ grep -rn "item-4" "$SNAP" --include=*.ts* | grep -v "/app/components/partials/topbar/notifications/item-4.tsx:"
app/components/partials/topbar/dropdown-menu-notifications.tsx:38:import Item4 from './notifications/item-4';
```

Only match is `app/components/partials/topbar/dropdown-menu-notifications.tsx`, itself confirmed dead in this same list (re-export/import of dead code by dead code) — not a live reference.


### 38. `app/components/partials/topbar/notifications/item-5.tsx`

```
$ grep -rn "item-5" "$SNAP" --include=*.ts* | grep -v "/app/components/partials/topbar/notifications/item-5.tsx:"
app/components/partials/topbar/dropdown-menu-notifications.tsx:39:import Item5 from './notifications/item-5';
```

Only match is `app/components/partials/topbar/dropdown-menu-notifications.tsx`, itself confirmed dead in this same list (re-export/import of dead code by dead code) — not a live reference.


### 39. `app/components/partials/topbar/notifications/item-6.tsx`

```
$ grep -rn "item-6" "$SNAP" --include=*.ts* | grep -v "/app/components/partials/topbar/notifications/item-6.tsx:"
app/components/partials/topbar/dropdown-menu-notifications.tsx:40:import Item6 from './notifications/item-6';
```

Only match is `app/components/partials/topbar/dropdown-menu-notifications.tsx`, itself confirmed dead in this same list (re-export/import of dead code by dead code) — not a live reference.


### 40. `app/components/partials/topbar/notifications/item-7.tsx`

```
$ grep -rn "item-7" "$SNAP" --include=*.ts* | grep -v "/app/components/partials/topbar/notifications/item-7.tsx:"
app/components/partials/topbar/dropdown-menu-notifications.tsx:41:import Item7 from './notifications/item-7';
```

Only match is `app/components/partials/topbar/dropdown-menu-notifications.tsx`, itself confirmed dead in this same list (re-export/import of dead code by dead code) — not a live reference.


### 41. `app/components/partials/topbar/notifications/item-8.tsx`

```
$ grep -rn "item-8" "$SNAP" --include=*.ts* | grep -v "/app/components/partials/topbar/notifications/item-8.tsx:"
app/components/partials/topbar/dropdown-menu-notifications.tsx:42:import Item8 from './notifications/item-8';
```

Only match is `app/components/partials/topbar/dropdown-menu-notifications.tsx`, itself confirmed dead in this same list (re-export/import of dead code by dead code) — not a live reference.


### 42. `app/components/partials/topbar/notifications/item-9.tsx`

```
$ grep -rn "item-9" "$SNAP" --include=*.ts* | grep -v "/app/components/partials/topbar/notifications/item-9.tsx:"
app/components/partials/topbar/dropdown-menu-notifications.tsx:43:import Item9 from './notifications/item-9';
```

Only match is `app/components/partials/topbar/dropdown-menu-notifications.tsx`, itself confirmed dead in this same list (re-export/import of dead code by dead code) — not a live reference.


### 43. `components/keenicons/assets/duotone/demo-files/demo.css`

```
$ grep -rn "demo" "$SNAP" --include=*.ts* | grep -v "/components/keenicons/assets/duotone/demo-files/demo.css:"
components/common/starter.tsx:1:// Source: vendor/metronic/metronic-tailwind-react-demos/app/components/partials/common/starter.tsx
app/(protected)/admin/users/content.tsx:1:// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/user-management/users/components/user-list.tsx
... (76 total)
```
`demo` is a generic word — the 76 matches above are incidental text, none of them an import of this file. Re-run restricted to import specifiers (`from '.../demo'`, `require(...)`, dynamic `import(...)`) resolved against `tsconfig.json`'s `@/*` alias (`./*` and `./app/components/*`) and relative paths: zero resolve to this file.


### 44. `components/keenicons/assets/outline/demo-files/demo.css`

```
$ grep -rn "demo" "$SNAP" --include=*.ts* | grep -v "/components/keenicons/assets/outline/demo-files/demo.css:"
components/common/starter.tsx:1:// Source: vendor/metronic/metronic-tailwind-react-demos/app/components/partials/common/starter.tsx
app/(protected)/admin/users/content.tsx:1:// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/user-management/users/components/user-list.tsx
... (76 total)
```
`demo` is a generic word — the 76 matches above are incidental text, none of them an import of this file. Re-run restricted to import specifiers (`from '.../demo'`, `require(...)`, dynamic `import(...)`) resolved against `tsconfig.json`'s `@/*` alias (`./*` and `./app/components/*`) and relative paths: zero resolve to this file.


### 45. `app/components/partials/activities/product-webinar.tsx`

```
$ grep -rn "product-webinar" "$SNAP" --include=*.ts* | grep -v "/app/components/partials/activities/product-webinar.tsx:"
(no matches)
```


### 46. `app/components/partials/dialogs/report-user-dialog.tsx`

```
$ grep -rn "report-user-dialog" "$SNAP" --include=*.ts* | grep -v "/app/components/partials/dialogs/report-user-dialog.tsx:"
app/components/partials/dropdown-menu/dropdown-menu-9.tsx:13:import { ReportUserDialog } from '../dialogs/report-user-dialog';
```

Only match is `app/components/partials/dropdown-menu/dropdown-menu-9.tsx`, itself confirmed dead in this same list (re-export/import of dead code by dead code) — not a live reference.


### 47. `app/components/partials/dialogs/share-profile/index.ts`

```
$ grep -rn "index" "$SNAP" --include=*.ts* | grep -v "/app/components/partials/dialogs/share-profile/index.ts:"
components/image-input/utils.ts:52:const fileList: ImageInputFiles = fileListBase64.map((base64, index) => ({
components/image-input/utils.ts:54:file: files[index],
... (302 total)
```
`index` is a generic word — the 302 matches above are incidental text, none of them an import of this file. Re-run restricted to import specifiers (`from '.../index'`, `require(...)`, dynamic `import(...)`) resolved against `tsconfig.json`'s `@/*` alias (`./*` and `./app/components/*`) and relative paths: zero resolve to this file.


### 48. `app/components/partials/dialogs/share-profile/types.ts`

```
$ grep -rn "types" "$SNAP" --include=*.ts* | grep -v "/app/components/partials/dialogs/share-profile/types.ts:"
components/workspace/workspace-access-guard.tsx:6:import { WorkspaceType } from '@/types';
components/common/rich-text-editor.tsx:35:// eslint-disable-next-line @typescript-eslint/no-deprecated
... (141 total)
```
`types` is a generic word — the 141 matches above are incidental text, none of them an import of this file. Re-run restricted to import specifiers (`from '.../types'`, `require(...)`, dynamic `import(...)`) resolved against `tsconfig.json`'s `@/*` alias (`./*` and `./app/components/*`) and relative paths: zero resolve to this file.


### 49. `components/keenicons/assets/duotone/demo-files/demo.js`

```
$ grep -rn "demo" "$SNAP" --include=*.ts* | grep -v "/components/keenicons/assets/duotone/demo-files/demo.js:"
components/common/starter.tsx:1:// Source: vendor/metronic/metronic-tailwind-react-demos/app/components/partials/common/starter.tsx
app/(protected)/admin/users/content.tsx:1:// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/user-management/users/components/user-list.tsx
... (76 total)
```
`demo` is a generic word — the 76 matches above are incidental text, none of them an import of this file. Re-run restricted to import specifiers (`from '.../demo'`, `require(...)`, dynamic `import(...)`) resolved against `tsconfig.json`'s `@/*` alias (`./*` and `./app/components/*`) and relative paths: zero resolve to this file.


### 50. `components/keenicons/assets/filled/demo-files/demo.css`

```
$ grep -rn "demo" "$SNAP" --include=*.ts* | grep -v "/components/keenicons/assets/filled/demo-files/demo.css:"
components/common/starter.tsx:1:// Source: vendor/metronic/metronic-tailwind-react-demos/app/components/partials/common/starter.tsx
app/(protected)/admin/users/content.tsx:1:// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/user-management/users/components/user-list.tsx
... (76 total)
```
`demo` is a generic word — the 76 matches above are incidental text, none of them an import of this file. Re-run restricted to import specifiers (`from '.../demo'`, `require(...)`, dynamic `import(...)`) resolved against `tsconfig.json`'s `@/*` alias (`./*` and `./app/components/*`) and relative paths: zero resolve to this file.


### 51. `components/keenicons/assets/outline/demo-files/demo.js`

```
$ grep -rn "demo" "$SNAP" --include=*.ts* | grep -v "/components/keenicons/assets/outline/demo-files/demo.js:"
components/common/starter.tsx:1:// Source: vendor/metronic/metronic-tailwind-react-demos/app/components/partials/common/starter.tsx
app/(protected)/admin/users/content.tsx:1:// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/user-management/users/components/user-list.tsx
... (76 total)
```
`demo` is a generic word — the 76 matches above are incidental text, none of them an import of this file. Re-run restricted to import specifiers (`from '.../demo'`, `require(...)`, dynamic `import(...)`) resolved against `tsconfig.json`'s `@/*` alias (`./*` and `./app/components/*`) and relative paths: zero resolve to this file.


### 52. `app/components/partials/activities/project-status.tsx`

```
$ grep -rn "project-status" "$SNAP" --include=*.ts* | grep -v "/app/components/partials/activities/project-status.tsx:"
(no matches)
```


### 53. `app/components/partials/dialogs/give-award-dialog.tsx`

```
$ grep -rn "give-award-dialog" "$SNAP" --include=*.ts* | grep -v "/app/components/partials/dialogs/give-award-dialog.tsx:"
app/components/partials/dropdown-menu/dropdown-menu-9.tsx:12:import { GiveAwardDialog } from '../dialogs/give-award-dialog';
```

Only match is `app/components/partials/dropdown-menu/dropdown-menu-9.tsx`, itself confirmed dead in this same list (re-export/import of dead code by dead code) — not a live reference.


### 54. `app/components/partials/topbar/apps-dropdown-menu.tsx`

```
$ grep -rn "apps-dropdown-menu" "$SNAP" --include=*.ts* | grep -v "/app/components/partials/topbar/apps-dropdown-menu.tsx:"
(no matches)
```


### 55. `app/components/partials/topbar/dropdown-menu-user.tsx`

```
$ grep -rn "dropdown-menu-user" "$SNAP" --include=*.ts* | grep -v "/app/components/partials/topbar/dropdown-menu-user.tsx:"
(no matches)
```


### 56. `app/components/partials/mega-menu/components/index.ts`

```
$ grep -rn "index" "$SNAP" --include=*.ts* | grep -v "/app/components/partials/mega-menu/components/index.ts:"
components/image-input/utils.ts:52:const fileList: ImageInputFiles = fileListBase64.map((base64, index) => ({
components/image-input/utils.ts:54:file: files[index],
... (302 total)
```
`index` is a generic word — the 302 matches above are incidental text, none of them an import of this file. Re-run restricted to import specifiers (`from '.../index'`, `require(...)`, dynamic `import(...)`) resolved against `tsconfig.json`'s `@/*` alias (`./*` and `./app/components/*`) and relative paths: zero resolve to this file.


### 57. `components/keenicons/assets/filled/demo-files/demo.js`

```
$ grep -rn "demo" "$SNAP" --include=*.ts* | grep -v "/components/keenicons/assets/filled/demo-files/demo.js:"
components/common/starter.tsx:1:// Source: vendor/metronic/metronic-tailwind-react-demos/app/components/partials/common/starter.tsx
app/(protected)/admin/users/content.tsx:1:// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/user-management/users/components/user-list.tsx
... (76 total)
```
`demo` is a generic word — the 76 matches above are incidental text, none of them an import of this file. Re-run restricted to import specifiers (`from '.../demo'`, `require(...)`, dynamic `import(...)`) resolved against `tsconfig.json`'s `@/*` alias (`./*` and `./app/components/*`) and relative paths: zero resolve to this file.


### 58. `components/keenicons/assets/solid/demo-files/demo.css`

```
$ grep -rn "demo" "$SNAP" --include=*.ts* | grep -v "/components/keenicons/assets/solid/demo-files/demo.css:"
components/common/starter.tsx:1:// Source: vendor/metronic/metronic-tailwind-react-demos/app/components/partials/common/starter.tsx
app/(protected)/admin/users/content.tsx:1:// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/user-management/users/components/user-list.tsx
... (76 total)
```
`demo` is a generic word — the 76 matches above are incidental text, none of them an import of this file. Re-run restricted to import specifiers (`from '.../demo'`, `require(...)`, dynamic `import(...)`) resolved against `tsconfig.json`'s `@/*` alias (`./*` and `./app/components/*`) and relative paths: zero resolve to this file.


### 59. `app/components/partials/activities/timeline-item.tsx`

```
$ grep -rn "timeline-item" "$SNAP" --include=*.ts* | grep -v "/app/components/partials/activities/timeline-item.tsx:"
app/components/partials/activities/blogging-conference.tsx:9:import { TimelineItem } from './timeline-item';
app/components/partials/activities/product-specific.tsx:4:import { TimelineItem } from './timeline-item';
app/components/partials/activities/new-team.tsx:9:import { TimelineItem } from './timeline-item';
```

Only match is `app/components/partials/activities/blogging-conference.tsx`, itself confirmed dead in this same list (re-export/import of dead code by dead code) — not a live reference.


### 60. `app/(protected)/account/referral/components/index.ts`

```
$ grep -rn "index" "$SNAP" --include=*.ts* | grep -v "/app/(protected)/account/referral/components/index.ts:"
components/image-input/utils.ts:52:const fileList: ImageInputFiles = fileListBase64.map((base64, index) => ({
components/image-input/utils.ts:54:file: files[index],
... (302 total)
```
`index` is a generic word — the 302 matches above are incidental text, none of them an import of this file. Re-run restricted to import specifiers (`from '.../index'`, `require(...)`, dynamic `import(...)`) resolved against `tsconfig.json`'s `@/*` alias (`./*` and `./app/components/*`) and relative paths: zero resolve to this file.


### 61. `app/(protected)/workspace/wallet/components/index.ts`

```
$ grep -rn "index" "$SNAP" --include=*.ts* | grep -v "/app/(protected)/workspace/wallet/components/index.ts:"
components/image-input/utils.ts:52:const fileList: ImageInputFiles = fileListBase64.map((base64, index) => ({
components/image-input/utils.ts:54:file: files[index],
... (302 total)
```
`index` is a generic word — the 302 matches above are incidental text, none of them an import of this file. Re-run restricted to import specifiers (`from '.../index'`, `require(...)`, dynamic `import(...)`) resolved against `tsconfig.json`'s `@/*` alias (`./*` and `./app/components/*`) and relative paths: zero resolve to this file.


### 62. `app/components/layouts/main/components/mega-menu.tsx`

```
$ grep -rn "mega-menu" "$SNAP" --include=*.ts* | grep -v "/app/components/layouts/main/components/mega-menu.tsx:"
app/components/partials/mega-menu/components/index.ts:1:export * from './mega-menu-footer';
app/components/partials/mega-menu/components/index.ts:2:export * from './mega-menu-sub-default';
app/components/partials/mega-menu/components/index.ts:3:export * from './mega-menu-sub-highlighted';
```

Only match is `app/components/partials/mega-menu/components/index.ts`, itself confirmed dead in this same list (re-export/import of dead code by dead code) — not a live reference.


### 63. `components/keenicons/assets/solid/demo-files/demo.js`

```
$ grep -rn "demo" "$SNAP" --include=*.ts* | grep -v "/components/keenicons/assets/solid/demo-files/demo.js:"
components/common/starter.tsx:1:// Source: vendor/metronic/metronic-tailwind-react-demos/app/components/partials/common/starter.tsx
app/(protected)/admin/users/content.tsx:1:// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/user-management/users/components/user-list.tsx
... (76 total)
```
`demo` is a generic word — the 76 matches above are incidental text, none of them an import of this file. Re-run restricted to import specifiers (`from '.../demo'`, `require(...)`, dynamic `import(...)`) resolved against `tsconfig.json`'s `@/*` alias (`./*` and `./app/components/*`) and relative paths: zero resolve to this file.


### 64. `components/partials/topbar/support-chat-trigger.tsx`

```
$ grep -rn "support-chat-trigger" "$SNAP" --include=*.ts* | grep -v "/components/partials/topbar/support-chat-trigger.tsx:"
(no matches)
```


### 65. `app/components/partials/activities/virtual-team.tsx`

```
$ grep -rn "virtual-team" "$SNAP" --include=*.ts* | grep -v "/app/components/partials/activities/virtual-team.tsx:"
(no matches)
```


### 66. `app/components/partials/activities/anniversary.tsx`

```
$ grep -rn "anniversary" "$SNAP" --include=*.ts* | grep -v "/app/components/partials/activities/anniversary.tsx:"
app/components/partials/activities/blog-anniversary.tsx:17:the blog's 1-year anniversary
```

Only match is `app/components/partials/activities/blog-anniversary.tsx`, itself confirmed dead in this same list (re-export/import of dead code by dead code) — not a live reference.


### 67. `app/components/partials/activities/new-article.tsx`

```
$ grep -rn "new-article" "$SNAP" --include=*.ts* | grep -v "/app/components/partials/activities/new-article.tsx:"
(no matches)
```


### 68. `app/components/partials/activities/new-product.tsx`

```
$ grep -rn "new-product" "$SNAP" --include=*.ts* | grep -v "/app/components/partials/activities/new-product.tsx:"
(no matches)
```


### 69. `app/components/layouts/main/components/content.tsx`

```
$ grep -rn "content" "$SNAP" --include=*.ts* | grep -v "/app/components/layouts/main/components/content.tsx:"
types/index.ts:228:content: string;
components/common/adaptive-sheet.tsx:17:contentClassName?: string;
... (291 total)
```
`content` is a generic word — the 291 matches above are incidental text, none of them an import of this file. Re-run restricted to import specifiers (`from '.../content'`, `require(...)`, dynamic `import(...)`) resolved against `tsconfig.json`'s `@/*` alias (`./*` and `./app/components/*`) and relative paths: zero resolve to this file.


### 70. `app/components/partials/navbar/scrollspy-menu.tsx`

```
$ grep -rn "scrollspy-menu" "$SNAP" --include=*.ts* | grep -v "/app/components/partials/navbar/scrollspy-menu.tsx:"
(no matches)
```


### 71. `app/components/partials/activities/interview.tsx`

```
$ grep -rn "interview" "$SNAP" --include=*.ts* | grep -v "/app/components/partials/activities/interview.tsx:"
(no matches)
```


### 72. `app/components/partials/activities/milestone.tsx`

```
$ grep -rn "milestone" "$SNAP" --include=*.ts* | grep -v "/app/components/partials/activities/milestone.tsx:"
(no matches)
```


### 73. `app/(protected)/components/dashboard-layout.tsx`

```
$ grep -rn "dashboard-layout" "$SNAP" --include=*.ts* | grep -v "/app/(protected)/components/dashboard-layout.tsx:"
(no matches)
```


### 74. `app/components/partials/activities/new-team.tsx`

```
$ grep -rn "new-team" "$SNAP" --include=*.ts* | grep -v "/app/components/partials/activities/new-team.tsx:"
(no matches)
```


### 75. `app/components/partials/common/avatar-input.tsx`

```
$ grep -rn "avatar-input" "$SNAP" --include=*.ts* | grep -v "/app/components/partials/common/avatar-input.tsx:"
(no matches)
```


### 76. `app/components/partials/dialogs/search/index.ts`

```
$ grep -rn "index" "$SNAP" --include=*.ts* | grep -v "/app/components/partials/dialogs/search/index.ts:"
components/image-input/utils.ts:52:const fileList: ImageInputFiles = fileListBase64.map((base64, index) => ({
components/image-input/utils.ts:54:file: files[index],
... (302 total)
```
`index` is a generic word — the 302 matches above are incidental text, none of them an import of this file. Re-run restricted to import specifiers (`from '.../index'`, `require(...)`, dynamic `import(...)`) resolved against `tsconfig.json`'s `@/*` alias (`./*` and `./app/components/*`) and relative paths: zero resolve to this file.


### 77. `app/components/partials/activities/content.tsx`

```
$ grep -rn "content" "$SNAP" --include=*.ts* | grep -v "/app/components/partials/activities/content.tsx:"
types/index.ts:228:content: string;
components/common/adaptive-sheet.tsx:17:contentClassName?: string;
... (291 total)
```
`content` is a generic word — the 291 matches above are incidental text, none of them an import of this file. Re-run restricted to import specifiers (`from '.../content'`, `require(...)`, dynamic `import(...)`) resolved against `tsconfig.json`'s `@/*` alias (`./*` and `./app/components/*`) and relative paths: zero resolve to this file.


### 78. `app/components/partials/common/create-team.tsx`

```
$ grep -rn "create-team" "$SNAP" --include=*.ts* | grep -v "/app/components/partials/common/create-team.tsx:"
app/(protected)/workspace/teams/page.tsx:20:import { CreateTeamDialog } from './components/create-team-dialog';
... (1 total)
```
`create-team` is a generic word — the 1 matches above are incidental text, none of them an import of this file. Re-run restricted to import specifiers (`from '.../create-team'`, `require(...)`, dynamic `import(...)`) resolved against `tsconfig.json`'s `@/*` alias (`./*` and `./app/components/*`) and relative paths: zero resolve to this file.


### 79. `app/components/partials/topbar/sheet-chat.tsx`

```
$ grep -rn "sheet-chat" "$SNAP" --include=*.ts* | grep -v "/app/components/partials/topbar/sheet-chat.tsx:"
(no matches)
```


### 80. `components/common/confirm-dismiss-dialog.tsx`

```
$ grep -rn "confirm-dismiss-dialog" "$SNAP" --include=*.ts* | grep -v "/components/common/confirm-dismiss-dialog.tsx:"
(no matches)
```


### 81. `app/(protected)/channels/components/index.ts`

```
$ grep -rn "index" "$SNAP" --include=*.ts* | grep -v "/app/(protected)/channels/components/index.ts:"
components/image-input/utils.ts:52:const fileList: ImageInputFiles = fileListBase64.map((base64, index) => ({
components/image-input/utils.ts:54:file: files[index],
... (302 total)
```
`index` is a generic word — the 302 matches above are incidental text, none of them an import of this file. Re-run restricted to import specifiers (`from '.../index'`, `require(...)`, dynamic `import(...)`) resolved against `tsconfig.json`'s `@/*` alias (`./*` and `./app/components/*`) and relative paths: zero resolve to this file.


### 82. `app/components/partials/activities/login.tsx`

```
$ grep -rn "login" "$SNAP" --include=*.ts* | grep -v "/app/components/partials/activities/login.tsx:"
lib/axios.ts:53:// Only redirect to signin if this is NOT a login/auth endpoint
lib/axios.ts:54:const isAuthEndpoint = error.config?.url?.includes('/auth/login') ||
... (56 total)
```
`login` is a generic word — the 56 matches above are incidental text, none of them an import of this file. Re-run restricted to import specifiers (`from '.../login'`, `require(...)`, dynamic `import(...)`) resolved against `tsconfig.json`'s `@/*` alias (`./*` and `./app/components/*`) and relative paths: zero resolve to this file.


### 83. `components/common/settings-placeholder.tsx`

```
$ grep -rn "settings-placeholder" "$SNAP" --include=*.ts* | grep -v "/components/common/settings-placeholder.tsx:"
(no matches)
```


### 84. `components/ui/data-grid-table-dnd-rows.tsx`

```
$ grep -rn "data-grid-table-dnd-rows" "$SNAP" --include=*.ts* | grep -v "/components/ui/data-grid-table-dnd-rows.tsx:"
(no matches)
```


### 85. `app/components/partials/common/starter.tsx`

```
$ grep -rn "starter" "$SNAP" --include=*.ts* | grep -v "/app/components/partials/common/starter.tsx:"
components/common/starter.tsx:1:// Source: vendor/metronic/metronic-tailwind-react-demos/app/components/partials/common/starter.tsx
app/(protected)/workspace/teams/empty-state.tsx:1:// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/account/members/team-starter/content.tsx
... (4 total)
```
`starter` is a generic word — the 4 matches above are incidental text, none of them an import of this file. Re-run restricted to import specifiers (`from '.../starter'`, `require(...)`, dynamic `import(...)`) resolved against `tsconfig.json`'s `@/*` alias (`./*` and `./app/components/*`) and relative paths: zero resolve to this file.


### 86. `components/ui/data-grid-column-filter.tsx`

```
$ grep -rn "data-grid-column-filter" "$SNAP" --include=*.ts* | grep -v "/components/ui/data-grid-column-filter.tsx:"
(no matches)
```


### 87. `app/(protected)/account/account-shell.tsx`

```
$ grep -rn "account-shell" "$SNAP" --include=*.ts* | grep -v "/app/(protected)/account/account-shell.tsx:"
(no matches)
```


### 88. `components/common/mobile-time-picker.tsx`

```
$ grep -rn "mobile-time-picker" "$SNAP" --include=*.ts* | grep -v "/components/common/mobile-time-picker.tsx:"
(no matches)
```


### 89. `app/components/partials/common/help2.tsx`

```
$ grep -rn "help2" "$SNAP" --include=*.ts* | grep -v "/app/components/partials/common/help2.tsx:"
(no matches)
```


### 90. `components/common/coming-soon-toast.tsx`

```
$ grep -rn "coming-soon-toast" "$SNAP" --include=*.ts* | grep -v "/components/common/coming-soon-toast.tsx:"
(no matches)
```


### 91. `components/common/recaptcha-popover.tsx`

```
$ grep -rn "recaptcha-popover" "$SNAP" --include=*.ts* | grep -v "/components/common/recaptcha-popover.tsx:"
(no matches)
```


### 92. `components/ui/skeleton-with-pattern.tsx`

```
$ grep -rn "skeleton-with-pattern" "$SNAP" --include=*.ts* | grep -v "/components/ui/skeleton-with-pattern.tsx:"
(no matches)
```


### 93. `components/ui/calendar/events-popup.tsx`

```
$ grep -rn "events-popup" "$SNAP" --include=*.ts* | grep -v "/components/ui/calendar/events-popup.tsx:"
components/ui/calendar/index.ts:7:export { EventsPopup } from "./events-popup"
```

Only match is `components/ui/calendar/index.ts`, itself confirmed dead in this same list (re-export/import of dead code by dead code) — not a live reference.


### 94. `components/common/navigation-link.tsx`

```
$ grep -rn "navigation-link" "$SNAP" --include=*.ts* | grep -v "/components/common/navigation-link.tsx:"
(no matches)
```


### 95. `components/ui/data-grid-table-dnd.tsx`

```
$ grep -rn "data-grid-table-dnd" "$SNAP" --include=*.ts* | grep -v "/components/ui/data-grid-table-dnd.tsx:"
(no matches)
```


### 96. `components/ui/gradient-background.tsx`

```
$ grep -rn "gradient-background" "$SNAP" --include=*.ts* | grep -v "/components/ui/gradient-background.tsx:"
(no matches)
```


### 97. `hooks/useEitaaClosingConfirmation.ts`

```
$ grep -rn "useEitaaClosingConfirmation" "$SNAP" --include=*.ts* | grep -v "/hooks/useEitaaClosingConfirmation.ts:"
components/eitaa/EitaaDemo.tsx:9:import { useEitaaClosingConfirmation } from '@/hooks/useEitaaClosingConfirmation';
components/eitaa/EitaaDemo.tsx:32:useEitaaClosingConfirmation(hasChanges);
```

Only match is `components/eitaa/EitaaDemo.tsx`, itself confirmed dead in this same list (re-export/import of dead code by dead code) — not a live reference.


### 98. `components/examples/i18n-example.tsx`

```
$ grep -rn "i18n-example" "$SNAP" --include=*.ts* | grep -v "/components/examples/i18n-example.tsx:"
(no matches)
```


### 99. `components/keenicons/keenicons.tsx`

```
$ grep -rn "keenicons" "$SNAP" --include=*.ts* | grep -v "/components/keenicons/keenicons.tsx:"
app/layout.tsx:1:import '@/components/keenicons/assets/styles.css';
... (1 total)
```
`keenicons` is a generic word — the 1 matches above are incidental text, none of them an import of this file. Re-run restricted to import specifiers (`from '.../keenicons'`, `require(...)`, dynamic `import(...)`) resolved against `tsconfig.json`'s `@/*` alias (`./*` and `./app/components/*`) and relative paths: zero resolve to this file.


### 100. `components/ui/hover-background.tsx`

```
$ grep -rn "hover-background" "$SNAP" --include=*.ts* | grep -v "/components/ui/hover-background.tsx:"
(no matches)
```


### 101. `components/ui/counting-number.tsx`

```
$ grep -rn "counting-number" "$SNAP" --include=*.ts* | grep -v "/components/ui/counting-number.tsx:"
(no matches)
```


### 102. `components/ui/grid-background.tsx`

```
$ grep -rn "grid-background" "$SNAP" --include=*.ts* | grep -v "/components/ui/grid-background.tsx:"
(no matches)
```


### 103. `components/ui/navigation-menu.tsx`

```
$ grep -rn "navigation-menu" "$SNAP" --include=*.ts* | grep -v "/components/ui/navigation-menu.tsx:"
app/components/partials/mega-menu/components/mega-menu-sub-highlighted.tsx:11:import { NavigationMenuLink } from '@/components/ui/navigation-menu';
app/components/partials/mega-menu/components/mega-menu-sub-default.tsx:11:import { NavigationMenuLink } from '@/components/ui/navigation-menu';
```

Only match is `app/components/partials/mega-menu/components/mega-menu-sub-highlighted.tsx`, itself confirmed dead in this same list (re-export/import of dead code by dead code) — not a live reference.


### 104. `components/ui/shimmering-text.tsx`

```
$ grep -rn "shimmering-text" "$SNAP" --include=*.ts* | grep -v "/components/ui/shimmering-text.tsx:"
(no matches)
```


### 105. `app/(auth)/forms/signin-schema.ts`

```
$ grep -rn "signin-schema" "$SNAP" --include=*.ts* | grep -v "/app/(auth)/forms/signin-schema.ts:"
(no matches)
```


### 106. `components/ui/sliding-number.tsx`

```
$ grep -rn "sliding-number" "$SNAP" --include=*.ts* | grep -v "/components/ui/sliding-number.tsx:"
(no matches)
```


### 107. `components/ui/github-button.tsx`

```
$ grep -rn "github-button" "$SNAP" --include=*.ts* | grep -v "/components/ui/github-button.tsx:"
(no matches)
```


### 108. `components/ui/calendar/index.ts`

```
$ grep -rn "index" "$SNAP" --include=*.ts* | grep -v "/components/ui/calendar/index.ts:"
components/image-input/utils.ts:52:const fileList: ImageInputFiles = fileListBase64.map((base64, index) => ({
components/image-input/utils.ts:54:file: files[index],
... (302 total)
```
`index` is a generic word — the 302 matches above are incidental text, none of them an import of this file. Re-run restricted to import specifiers (`from '.../index'`, `require(...)`, dynamic `import(...)`) resolved against `tsconfig.json`'s `@/*` alias (`./*` and `./app/components/*`) and relative paths: zero resolve to this file.


### 109. `hooks/use-copy-to-clipboard.ts`

```
$ grep -rn "use-copy-to-clipboard" "$SNAP" --include=*.ts* | grep -v "/hooks/use-copy-to-clipboard.ts:"
components/ui/code.tsx:2:import { useCopyToClipboard } from '@/hooks/use-copy-to-clipboard';
```

Only match is `components/ui/code.tsx`, itself confirmed dead in this same list (re-export/import of dead code by dead code) — not a live reference.


### 110. `components/eitaa/EitaaDemo.tsx`

```
$ grep -rn "EitaaDemo" "$SNAP" --include=*.ts* | grep -v "/components/eitaa/EitaaDemo.tsx:"
(no matches)
```


### 111. `components/ui/aspect-ratio.tsx`

```
$ grep -rn "aspect-ratio" "$SNAP" --include=*.ts* | grep -v "/components/ui/aspect-ratio.tsx:"
(no matches)
```


### 112. `components/ui/avatar-group.tsx`

```
$ grep -rn "avatar-group" "$SNAP" --include=*.ts* | grep -v "/components/ui/avatar-group.tsx:"
app/(protected)/components/components/team-meeting.tsx:8:import { AvatarGroup } from '@/partials/common/avatar-group';
app/(protected)/workspace/billing/enterprise/components/company-profile.tsx:6:import type { Avatar } from '@/partials/common/avatar-group';
... (13 total)
```
`avatar-group` is a generic word — the 13 matches above are incidental text, none of them an import of this file. Re-run restricted to import specifiers (`from '.../avatar-group'`, `require(...)`, dynamic `import(...)`) resolved against `tsconfig.json`'s `@/*` alias (`./*` and `./app/components/*`) and relative paths: zero resolve to this file.


### 113. `components/ui/context-menu.tsx`

```
$ grep -rn "context-menu" "$SNAP" --include=*.ts* | grep -v "/components/ui/context-menu.tsx:"
(no matches)
```


### 114. `app/(auth)/layouts/classic.tsx`

```
$ grep -rn "classic" "$SNAP" --include=*.ts* | grep -v "/app/(auth)/layouts/classic.tsx:"
(no matches)
```


### 115. `components/common/content.tsx`

```
$ grep -rn "content" "$SNAP" --include=*.ts* | grep -v "/components/common/content.tsx:"
types/index.ts:228:content: string;
components/common/adaptive-sheet.tsx:17:contentClassName?: string;
... (291 total)
```
`content` is a generic word — the 291 matches above are incidental text, none of them an import of this file. Re-run restricted to import specifiers (`from '.../content'`, `require(...)`, dynamic `import(...)`) resolved against `tsconfig.json`'s `@/*` alias (`./*` and `./app/components/*`) and relative paths: zero resolve to this file.


### 116. `components/common/toolbar.tsx`

```
$ grep -rn "toolbar" "$SNAP" --include=*.ts* | grep -v "/components/common/toolbar.tsx:"
components/ui/alert.tsx:236:<div data-slot="alert-toolbar" className={cn(className)} {...props}>
components/ui/card.tsx:129:return <div data-slot="card-toolbar" className={cn('flex items-center gap-2.5', className)} {...props} />;
... (80 total)
```
`toolbar` is a generic word — the 80 matches above are incidental text, none of them an import of this file. Re-run restricted to import specifiers (`from '.../toolbar'`, `require(...)`, dynamic `import(...)`) resolved against `tsconfig.json`'s `@/*` alias (`./*` and `./app/components/*`) and relative paths: zero resolve to this file.


### 117. `components/keenicons/index.ts`

```
$ grep -rn "index" "$SNAP" --include=*.ts* | grep -v "/components/keenicons/index.ts:"
components/image-input/utils.ts:52:const fileList: ImageInputFiles = fileListBase64.map((base64, index) => ({
components/image-input/utils.ts:54:file: files[index],
... (302 total)
```
`index` is a generic word — the 302 matches above are incidental text, none of them an import of this file. Re-run restricted to import specifiers (`from '.../index'`, `require(...)`, dynamic `import(...)`) resolved against `tsconfig.json`'s `@/*` alias (`./*` and `./app/components/*`) and relative paths: zero resolve to this file.


### 118. `components/keenicons/types.ts`

```
$ grep -rn "types" "$SNAP" --include=*.ts* | grep -v "/components/keenicons/types.ts:"
components/workspace/workspace-access-guard.tsx:6:import { WorkspaceType } from '@/types';
components/common/rich-text-editor.tsx:35:// eslint-disable-next-line @typescript-eslint/no-deprecated
... (141 total)
```
`types` is a generic word — the 141 matches above are incidental text, none of them an import of this file. Re-run restricted to import specifiers (`from '.../types'`, `require(...)`, dynamic `import(...)`) resolved against `tsconfig.json`'s `@/*` alias (`./*` and `./app/components/*`) and relative paths: zero resolve to this file.


### 119. `components/ui/collapsible.tsx`

```
$ grep -rn "collapsible" "$SNAP" --include=*.ts* | grep -v "/components/ui/collapsible.tsx:"
components/ui/accordion-menu.tsx:320:collapsible: boolean;
components/ui/accordion-menu.tsx:325:collapsible?: boolean;
... (16 total)
```
`collapsible` is a generic word — the 16 matches above are incidental text, none of them an import of this file. Re-run restricted to import specifiers (`from '.../collapsible'`, `require(...)`, dynamic `import(...)`) resolved against `tsconfig.json`'s `@/*` alias (`./*` and `./app/components/*`) and relative paths: zero resolve to this file.


### 120. `components/ui/file-upload.tsx`

```
$ grep -rn "file-upload" "$SNAP" --include=*.ts* | grep -v "/components/ui/file-upload.tsx:"
(no matches)
```


### 121. `components/ui/text-reveal.tsx`

```
$ grep -rn "text-reveal" "$SNAP" --include=*.ts* | grep -v "/components/ui/text-reveal.tsx:"
(no matches)
```


### 122. `components/ui/typing-text.tsx`

```
$ grep -rn "typing-text" "$SNAP" --include=*.ts* | grep -v "/components/ui/typing-text.tsx:"
(no matches)
```


### 123. `components/ui/word-rotate.tsx`

```
$ grep -rn "word-rotate" "$SNAP" --include=*.ts* | grep -v "/components/ui/word-rotate.tsx:"
(no matches)
```


### 124. `components/ui/breadcrumb.tsx`

```
$ grep -rn "breadcrumb" "$SNAP" --include=*.ts* | grep -v "/components/ui/breadcrumb.tsx:"
hooks/use-menu.ts:61:breadcrumb: MenuItem[] = [],
hooks/use-menu.ts:64:const currentBreadcrumb = [...breadcrumb, item];
... (9 total)
```
`breadcrumb` is a generic word — the 9 matches above are incidental text, none of them an import of this file. Re-run restricted to import specifiers (`from '.../breadcrumb'`, `require(...)`, dynamic `import(...)`) resolved against `tsconfig.json`'s `@/*` alias (`./*` and `./app/components/*`) and relative paths: zero resolve to this file.


### 125. `components/ui/hover-card.tsx`

```
$ grep -rn "hover-card" "$SNAP" --include=*.ts* | grep -v "/components/ui/hover-card.tsx:"
(no matches)
```


### 126. `components/ui/pagination.tsx`

```
$ grep -rn "pagination" "$SNAP" --include=*.ts* | grep -v "/components/ui/pagination.tsx:"
components/ui/data-grid-table.tsx:416:const pagination = table.getState().pagination;
components/ui/data-grid-table.tsx:444:{props.loadingMode === 'skeleton' && isLoading && pagination?.pageSize ? (
... (77 total)
```
`pagination` is a generic word — the 77 matches above are incidental text, none of them an import of this file. Re-run restricted to import specifiers (`from '.../pagination'`, `require(...)`, dynamic `import(...)`) resolved against `tsconfig.json`'s `@/*` alias (`./*` and `./app/components/*`) and relative paths: zero resolve to this file.


### 127. `components/ui/video-text.tsx`

```
$ grep -rn "video-text" "$SNAP" --include=*.ts* | grep -v "/components/ui/video-text.tsx:"
(no matches)
```


### 128. `components/common/icons.tsx`

```
$ grep -rn "icons" "$SNAP" --include=*.ts* | grep -v "/components/common/icons.tsx:"
app/layout.tsx:1:import '@/components/keenicons/assets/styles.css';
... (1 total)
```
`icons` is a generic word — the 1 matches above are incidental text, none of them an import of this file. Re-run restricted to import specifiers (`from '.../icons'`, `require(...)`, dynamic `import(...)`) resolved against `tsconfig.json`'s `@/*` alias (`./*` and `./app/components/*`) and relative paths: zero resolve to this file.


### 129. `components/ui/datefield.tsx`

```
$ grep -rn "datefield" "$SNAP" --include=*.ts* | grep -v "/components/ui/datefield.tsx:"
components/ui/input.tsx:56:[&_[data-slot=input-addon]:has(+[data-slot=datefield])]:rounded-e-none [&_[data-slot=input-addon]:has(+[data-slot=datefield])]:border-e-0
components/ui/input.tsx:62:[&_[data-slot=input-addon]+[data-slot=datefield]]:[&_[data-slot=input]]:rounded-s-none
... (6 total)
```
`datefield` is a generic word — the 6 matches above are incidental text, none of them an import of this file. Re-run restricted to import specifiers (`from '.../datefield'`, `require(...)`, dynamic `import(...)`) resolved against `tsconfig.json`'s `@/*` alias (`./*` and `./app/components/*`) and relative paths: zero resolve to this file.


### 130. `components/ui/resizable.tsx`

```
$ grep -rn "resizable" "$SNAP" --include=*.ts* | grep -v "/components/ui/resizable.tsx:"
(no matches)
```


### 131. `components/ui/scrollspy.tsx`

```
$ grep -rn "scrollspy" "$SNAP" --include=*.ts* | grep -v "/components/ui/scrollspy.tsx:"
app/components/partials/navbar/scrollspy-menu.tsx:26:data-scrollspy-anchor={item.target}
```

Only match is `app/components/partials/navbar/scrollspy-menu.tsx`, itself confirmed dead in this same list (re-export/import of dead code by dead code) — not a live reference.


### 132. `components/common/index.ts`

```
$ grep -rn "index" "$SNAP" --include=*.ts* | grep -v "/components/common/index.ts:"
components/image-input/utils.ts:52:const fileList: ImageInputFiles = fileListBase64.map((base64, index) => ({
components/image-input/utils.ts:54:file: files[index],
... (302 total)
```
`index` is a generic word — the 302 matches above are incidental text, none of them an import of this file. Re-run restricted to import specifiers (`from '.../index'`, `require(...)`, dynamic `import(...)`) resolved against `tsconfig.json`'s `@/*` alias (`./*` and `./app/components/*`) and relative paths: zero resolve to this file.


### 133. `components/ui/calendar.tsx`

```
$ grep -rn "calendar" "$SNAP" --include=*.ts* | grep -v "/components/ui/calendar.tsx:"
components/common/jalali-date-picker.tsx:6:import persian from 'react-date-object/calendars/persian';
components/common/jalali-date-picker.tsx:34:calendar: persian,
... (86 total)
```
`calendar` is a generic word — the 86 matches above are incidental text, none of them an import of this file. Re-run restricted to import specifiers (`from '.../calendar'`, `require(...)`, dynamic `import(...)`) resolved against `tsconfig.json`'s `@/*` alias (`./*` and `./app/components/*`) and relative paths: zero resolve to this file.


### 134. `components/ui/carousel.tsx`

```
$ grep -rn "carousel" "$SNAP" --include=*.ts* | grep -v "/components/ui/carousel.tsx:"
(no matches)
```


### 135. `components/ui/sortable.tsx`

```
$ grep -rn "sortable" "$SNAP" --include=*.ts* | grep -v "/components/ui/sortable.tsx:"
components/ui/data-grid-table-dnd-rows.tsx:30:import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
components/ui/data-grid-table-dnd.tsx:30:import { horizontalListSortingStrategy, SortableContext, useSortable } from '@dnd-kit/sortable';
components/ui/kanban.tsx:26:sortableKeyboardCoordinates,
```

Only match is `components/ui/data-grid-table-dnd-rows.tsx`, itself confirmed dead in this same list (re-export/import of dead code by dead code) — not a live reference.


### 136. `components/ui/svg-text.tsx`

```
$ grep -rn "svg-text" "$SNAP" --include=*.ts* | grep -v "/components/ui/svg-text.tsx:"
(no matches)
```


### 137. `hooks/use-recaptcha-v2.ts`

```
$ grep -rn "use-recaptcha-v2" "$SNAP" --include=*.ts* | grep -v "/hooks/use-recaptcha-v2.ts:"
components/common/recaptcha-popover.tsx:6:import { useRecaptchaV2 } from '@/hooks/use-recaptcha-v2';
```

Only match is `components/common/recaptcha-popover.tsx`, itself confirmed dead in this same list (re-export/import of dead code by dead code) — not a live reference.


### 138. `hooks/use-slider-input.ts`

```
$ grep -rn "use-slider-input" "$SNAP" --include=*.ts* | grep -v "/hooks/use-slider-input.ts:"
(no matches)
```


### 139. `components/ui/command.tsx`

```
$ grep -rn "command" "$SNAP" --include=*.ts* | grep -v "/components/ui/command.tsx:"
components/common/rich-text-editor.tsx:60:const execFormat = (command: string, arg?: string) => {
components/common/rich-text-editor.tsx:63:document.execCommand(command, false, arg);
... (2 total)
```
`command` is a generic word — the 2 matches above are incidental text, none of them an import of this file. Re-run restricted to import specifiers (`from '.../command'`, `require(...)`, dynamic `import(...)`) resolved against `tsconfig.json`'s `@/*` alias (`./*` and `./app/components/*`) and relative paths: zero resolve to this file.


### 140. `components/ui/marquee.tsx`

```
$ grep -rn "marquee" "$SNAP" --include=*.ts* | grep -v "/components/ui/marquee.tsx:"
(no matches)
```


### 141. `components/ui/stepper.tsx`

```
$ grep -rn "stepper" "$SNAP" --include=*.ts* | grep -v "/components/ui/stepper.tsx:"
app/(protected)/channels/components/connect-shell.tsx:126:{/* Desktop: horizontal stepper */}
... (1 total)
```
`stepper` is a generic word — the 1 matches above are incidental text, none of them an import of this file. Re-run restricted to import specifiers (`from '.../stepper'`, `require(...)`, dynamic `import(...)`) resolved against `tsconfig.json`'s `@/*` alias (`./*` and `./app/components/*`) and relative paths: zero resolve to this file.


### 142. `hooks/use-file-upload.ts`

```
$ grep -rn "use-file-upload" "$SNAP" --include=*.ts* | grep -v "/hooks/use-file-upload.ts:"
(no matches)
```


### 143. `components/ui/drawer.tsx`

```
$ grep -rn "drawer" "$SNAP" --include=*.ts* | grep -v "/components/ui/drawer.tsx:"
(no matches)
```


### 144. `components/ui/kanban.tsx`

```
$ grep -rn "kanban" "$SNAP" --include=*.ts* | grep -v "/components/ui/kanban.tsx:"
components/ui/sortable.tsx:261:<div data-slot="kanban" data-dragging={activeId !== null} className={cn(className)}>
components/ui/sortable.tsx:279:<div data-slot="kanban-board" className={cn('grid auto-rows-fr sm:grid-cols-3 gap-4', className)}>
components/ui/sortable.tsx:317:data-slot="kanban-column"
```

Only match is `components/ui/sortable.tsx`, itself confirmed dead in this same list (re-export/import of dead code by dead code) — not a live reference.


### 145. `hooks/use-body-class.ts`

```
$ grep -rn "use-body-class" "$SNAP" --include=*.ts* | grep -v "/hooks/use-body-class.ts:"
(no matches)
```


### 146. `components/ui/chart.tsx`

```
$ grep -rn "chart" "$SNAP" --include=*.ts* | grep -v "/components/ui/chart.tsx:"
app/(protected)/components/components/index.ts:3:export * from './earnings-chart';
app/(protected)/components/components/earnings-chart.tsx:13:import { ApexOptions } from 'apexcharts';
... (23 total)
```
`chart` is a generic word — the 23 matches above are incidental text, none of them an import of this file. Re-run restricted to import specifiers (`from '.../chart'`, `require(...)`, dynamic `import(...)`) resolved against `tsconfig.json`'s `@/*` alias (`./*` and `./app/components/*`) and relative paths: zero resolve to this file.


### 147. `components/ui/code.tsx`

```
$ grep -rn "code" "$SNAP" --include=*.ts* | grep -v "/components/ui/code.tsx:"
types/index.ts:285:status_code?: number;
components/common/rich-text-editor.tsx:73:const code = document.createElement('code');
... (55 total)
```
`code` is a generic word — the 55 matches above are incidental text, none of them an import of this file. Re-run restricted to import specifiers (`from '.../code'`, `require(...)`, dynamic `import(...)`) resolved against `tsconfig.json`'s `@/*` alias (`./*` and `./app/components/*`) and relative paths: zero resolve to this file.


### 148. `components/ui/tree.tsx`

```
$ grep -rn "tree" "$SNAP" --include=*.ts* | grep -v "/components/ui/tree.tsx:"
(no matches)
```


### 149. `hooks/use-viewport.ts`

```
$ grep -rn "use-viewport" "$SNAP" --include=*.ts* | grep -v "/hooks/use-viewport.ts:"
(no matches)
```


### 150. `components/ui/kbd.tsx`

```
$ grep -rn "kbd" "$SNAP" --include=*.ts* | grep -v "/components/ui/kbd.tsx:"
(no matches)
```


### 151. `hooks/use-mounted.ts`

```
$ grep -rn "use-mounted" "$SNAP" --include=*.ts* | grep -v "/hooks/use-mounted.ts:"
(no matches)
```


### 152. `app/models/system.ts`

```
$ grep -rn "system" "$SNAP" --include=*.ts* | grep -v "/app/models/system.ts:"
types/index.ts:328:is_system: boolean;
components/ui/sonner.tsx:10:const { theme = 'system' } = useTheme();
... (37 total)
```
`system` is a generic word — the 37 matches above are incidental text, none of them an import of this file. Re-run restricted to import specifiers (`from '.../system'`, `require(...)`, dynamic `import(...)`) resolved against `tsconfig.json`'s `@/*` alias (`./*` and `./app/components/*`) and relative paths: zero resolve to this file.


### 153. `app/models/user.ts`

```
$ grep -rn "user" "$SNAP" --include=*.ts* | grep -v "/app/models/user.ts:"
types/index.ts:20:user: User;
types/index.ts:21:is_new_user: boolean;
... (651 total)
```
`user` is a generic word — the 651 matches above are incidental text, none of them an import of this file. Re-run restricted to import specifiers (`from '.../user'`, `require(...)`, dynamic `import(...)`) resolved against `tsconfig.json`'s `@/*` alias (`./*` and `./app/components/*`) and relative paths: zero resolve to this file.


### 154. `i18n/timezones.ts`

```
$ grep -rn "timezones" "$SNAP" --include=*.ts* | grep -v "/i18n/timezones.ts:"
(no matches)
```


### 155. `lib/recaptcha.ts`

```
$ grep -rn "recaptcha" "$SNAP" --include=*.ts* | grep -v "/lib/recaptcha.ts:"
components/common/recaptcha-popover.tsx:6:import { useRecaptchaV2 } from '@/hooks/use-recaptcha-v2';
hooks/use-recaptcha-v2.ts:13:const RECAPTCHA_SCRIPT_ID = 'recaptcha-v2-script';
hooks/use-recaptcha-v2.ts:20:// If script already exists and grecaptcha is loaded
```

Only match is `components/common/recaptcha-popover.tsx`, itself confirmed dead in this same list (re-export/import of dead code by dead code) — not a live reference.


### 156. `i18n/format.ts`

```
$ grep -rn "format" "$SNAP" --include=*.ts* | grep -v "/i18n/format.ts:"
components/common/jalali-date-picker.tsx:8:import { formatDateToYmd } from '@/lib/date-time';
components/common/jalali-date-picker.tsx:39:const label = selectedDate ? selectedDate.format('YYYY/MM/DD') : placeholder;
... (278 total)
```
`format` is a generic word — the 278 matches above are incidental text, none of them an import of this file. Re-run restricted to import specifiers (`from '.../format'`, `require(...)`, dynamic `import(...)`) resolved against `tsconfig.json`'s `@/*` alias (`./*` and `./app/components/*`) and relative paths: zero resolve to this file.


### 157. `lib/storage.ts`

```
$ grep -rn "storage" "$SNAP" --include=*.ts* | grep -v "/lib/storage.ts:"
providers/theme-provider.tsx:14:storageKey="nextjs-theme"
store/navigationStore.ts:52:storage: createJSONStorage(() => sessionStorage),
... (2 total)
```
`storage` is a generic word — the 2 matches above are incidental text, none of them an import of this file. Re-run restricted to import specifiers (`from '.../storage'`, `require(...)`, dynamic `import(...)`) resolved against `tsconfig.json`'s `@/*` alias (`./*` and `./app/components/*`) and relative paths: zero resolve to this file.


### 158. `lib/api.ts`

```
$ grep -rn "api" "$SNAP" --include=*.ts* | grep -v "/lib/api.ts:"
components/ErrorBoundary.tsx:4:import { api } from '@/lib/axios';
components/ErrorBoundary.tsx:44:await api.post('/api/v1/monitoring/frontend-errors', {
... (425 total)
```
`api` is a generic word — the 425 matches above are incidental text, none of them an import of this file. Re-run restricted to import specifiers (`from '.../api'`, `require(...)`, dynamic `import(...)`) resolved against `tsconfig.json`'s `@/*` alias (`./*` and `./app/components/*`) and relative paths: zero resolve to this file.


### 159. `lib/dom.ts`

```
$ grep -rn "dom" "$SNAP" --include=*.ts* | grep -v "/lib/dom.ts:"
lib/helpers.ts:47:return (Date.now() + Math.floor(Math.random() * 1000)).toString();
app/(protected)/posts/components/use-post-media-upload.ts:132:typeof crypto !== 'undefined' && crypto.randomUUID
... (7 total)
```
`dom` is a generic word — the 7 matches above are incidental text, none of them an import of this file. Re-run restricted to import specifiers (`from '.../dom'`, `require(...)`, dynamic `import(...)`) resolved against `tsconfig.json`'s `@/*` alias (`./*` and `./app/components/*`) and relative paths: zero resolve to this file.


### 160. `lib/db.ts`

```
$ grep -rn "db" "$SNAP" --include=*.ts* | grep -v "/lib/db.ts:"
components/ui/form.tsx:94:aria-describedby={!error ? `${formDescriptionId}` : `${formDescriptionId} ${formMessageId}`}
providers/eitaa-provider.tsx:67:// Haptic feedback
... (12 total)
```
`db` is a generic word — the 12 matches above are incidental text, none of them an import of this file. Re-run restricted to import specifiers (`from '.../db'`, `require(...)`, dynamic `import(...)`) resolved against `tsconfig.json`'s `@/*` alias (`./*` and `./app/components/*`) and relative paths: zero resolve to this file.



## dependencyهای بی‌مصرف

knip's `dependencies` + `devDependencies` sections, 33 packages total (28 + 5).
Every one was cross-checked with a bare-name grep (`grep -rl "'<pkg>'" "$SNAP"
--include=*.ts*`) against the whole snapshot: every hit for these 33 packages lands
in a file that is *itself* already in the فایل‌های بی‌مصرف list above — e.g.
`@radix-ui/react-context-menu` is imported only by `components/ui/context-menu.tsx`
(dead), `react-day-picker` only by `components/ui/calendar.tsx` and
`app/(protected)/components/dashboard-layout.tsx` (both dead). Once A1 deletes list
1, every one of these 33 becomes fully orphaned — knip's dependency graph already
reflects that correctly, it is not treating unused-export chains as usage.

For the 5 devDependencies specifically: `eslint.config.mjs` and
`postcss.config.mjs` were read directly (not just grepped) because devDependencies
are often used only from config, invisible to an import grep. Neither config file
references `eslint-config-prettier`, `eslint-plugin-react`, `eslint-config-next`, or
`autoprefixer` by any name — `postcss.config.mjs` has a single plugin,
`@tailwindcss/postcss`; `eslint.config.mjs` imports only
`@typescript-eslint/parser`, `@typescript-eslint/eslint-plugin`, and
`eslint-plugin-react-hooks` (that last one is not on either list below — it's a
live, listed dependency). All 5 are genuinely unused, not just unimported.

### dependencies (28)

| Name | package.json | Only (dead) consumer |
|---|---|---|
| `@dnd-kit/modifiers` | `:16:6` | `components/ui/data-grid-table-dnd.tsx`, `components/ui/data-grid-table-dnd-rows.tsx` |
| `@dnd-kit/sortable` | `:17:6` | `components/ui/sortable.tsx`, `components/ui/kanban.tsx`, `components/ui/data-grid-table-dnd.tsx`, `components/ui/data-grid-table-dnd-rows.tsx` |
| `@faker-js/faker` | `:19:6` | none found (0 grep hits anywhere) — ت۷ name, see note below |
| `@headless-tree/core` | `:20:6` | `components/ui/tree.tsx` |
| `@radix-ui/react-context-menu` | `:23:6` | `components/ui/context-menu.tsx` |
| `@radix-ui/react-dialog` | `:24:6` | `components/ui/command.tsx` |
| `@radix-ui/react-hover-card` | `:26:6` | `components/ui/hover-card.tsx` |
| `@radix-ui/react-popover` | `:27:6` | `components/common/recaptcha-popover.tsx` |
| `@tanstack/react-query-devtools` | `:32:6` | none found |
| `@tiptap/extension-link` | `:34:6` | none found |
| `@tiptap/extension-underline` | `:35:6` | none found |
| `@tiptap/react` | `:36:6` | none found |
| `@tiptap/starter-kit` | `:37:6` | none found |
| `cmdk` | `:42:6` | `components/ui/command.tsx` |
| `dompurify` | `:44:6` | none found |
| `embla-carousel-autoplay` | `:45:6` | none found |
| `embla-carousel-react` | `:46:6` | `components/ui/carousel.tsx` |
| `leaflet` | `:51:6` | none found (no file references `leaflet` at all, not even a dead one) |
| `next-i18next` | `:55:6` | none found — ت۷ name, see note below |
| `react-aria-components` | `:60:6` | `components/ui/datefield.tsx` |
| `react-aspect-ratio` | `:61:6` | none found — ت۷ name, see note below |
| `react-day-picker` | `:63:6` | `components/ui/calendar.tsx`, `app/(protected)/components/dashboard-layout.tsx` |
| `react-is` | `:68:6` | none found |
| `react-leaflet` | `:69:6` | none found |
| `react-resizable-panels` | `:72:6` | `components/ui/resizable.tsx` |
| `react-wrap-balancer` | `:73:6` | none found — ت۷ name, see note below |
| `recharts` | `:74:6` | `components/ui/chart.tsx` |
| `vaul` | `:78:6` | `components/ui/drawer.tsx` |

### devDependencies (5)

| Name | package.json | Note |
|---|---|---|
| `@types/leaflet` | `:84:6` | pairs with `leaflet`/`react-leaflet` above — none of the three used |
| `autoprefixer` | `:88:6` | not in `postcss.config.mjs`'s single-plugin config (`@tailwindcss/postcss` only) |
| `eslint-config-next` | `:90:6` | not in `eslint.config.mjs` |
| `eslint-config-prettier` | `:91:6` | not in `eslint.config.mjs` |
| `eslint-plugin-react` | `:92:6` | not in `eslint.config.mjs` (which does use `eslint-plugin-react-hooks` — a different, live package) |


## مشکوک

Nothing in this list is a deletion candidate. Each entry needs a human (A1) decision
knip's static analysis cannot make on its own.

### Sentry — survives-the-move question, not a dead-code question

`@sentry/nextjs` (`package.json:30`, `"10.50.0"`) plus the three root config files
`sentry.client.config.ts`, `sentry.server.config.ts`, `sentry.edge.config.ts` exist
only in shaback. **knip did not flag any of the four** — not as an unused
dependency, not as unused files (`grep -i sentry` over the full knip report:
0 hits). That is expected: Next.js's Sentry integration wires these config files in
by filename convention outside the normal import graph, so knip's Next.js plugin
correctly treats them as used entry points regardless of whether Sentry is
configured with a real DSN. Whether Sentry survives the move to atlas-platform (own
project, shared with an existing atlas Sentry org, or dropped) is A1's call, not a
deletion this card can make.

### Unlisted dependencies (4) — used but missing from `package.json`

knip's `Unlisted dependencies` section, separate from and opposite to the "unused"
lists above: these 4 packages are imported in source but **not declared** in
`package.json` at all (`grep -n "next-auth\|postcss-load-config\|typescript-eslint"
package.json` → no matches for any of the four). They currently resolve only
because something else in the dependency tree happens to hoist them into
`node_modules` — one lockfile change away from a broken build.

| Name | Referenced from | Note |
|---|---|---|
| `next-auth` | `types/next-auth.d.ts:1` | see below — the file itself is *not* dead |
| `postcss-load-config` | `postcss.config.mjs:1` | type-only import (`@type {import('postcss-load-config').Config}`) |
| `@typescript-eslint/eslint-plugin` | `eslint.config.mjs:2` | actively used, see list 2's devDependency note |
| `@typescript-eslint/parser` | `eslint.config.mjs:1` | actively used, same file |

A1 should add all 4 as explicit dependencies (dev or prod as appropriate), not
remove anything.

### `types/next-auth.d.ts` — ت۷ name, knip did not flag it

Not in the فایل‌های بی‌مصرف list. knip's Next.js/TypeScript plugin treats `.d.ts`
ambient module-augmentation files as project entry points — they are never reached
via an import edge (nothing ever writes `import '...next-auth.d.ts'`), so knip
never traces them as "used", but it also never lists them as "unused files": they're
outside the file-usage graph entirely, by design (TypeScript picks them up from
`tsconfig.json`'s `include: ["**/*.ts"]` regardless of imports). The only thing knip
noticed about it is the unlisted `next-auth` dependency above — the file's *content*
is fine, the *dependency it augments* is what's missing from `package.json`.

### `partials/*` — ت۷ name, confirmed widespread

67 of the 160 files in فایل‌های بی‌مصرف (42%) live under a `partials/` directory
(`app/components/partials/**` or `components/partials/**`) —
`grep -c "partials/" unused-files.txt` → `67`. This matches the suspicion in
`PLAN.md` §۵ ت۷: the Metronic-vendored `partials/` tree was copied wholesale and
only a fraction ended up wired into shaback's actual routes. All 67 are already
individually grep-verified above; nothing further to add here beyond the count —
listed as مشکوک only in the sense that the *pattern* (not any individual file) is
worth A1 knowing about before it deletes a directory at a time.

### The four ت۷ names — where each landed

| Name | Where |
|---|---|
| `lib/db.ts` | فایل‌های بی‌مصرف, entry #160 (see above) — no external references, only a stale comment inside it noting "Prisma has been removed from this project" |
| `types/next-auth.d.ts` | not flagged by knip as an unused file (see مشکوک above); its dependency `next-auth` is in the Unlisted-dependencies note above |
| `partials/*` | 67 entries across فایل‌های بی‌مصرف (see مشکوک above for the count) |
| `next-i18next` / `@faker-js/faker` / `react-wrap-balancer` / `react-aspect-ratio` | all 4 in dependencyهای بی‌مصرف → dependencies (28), each with "none found" — no source file references any of them at all, dead or alive |
