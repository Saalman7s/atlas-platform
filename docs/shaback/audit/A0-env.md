# A0 — Environment Variable Inventory

Audit of all `process.env.*` variables found in the shaback frontend snapshot.

## Execution

### Command: Find all environment variables
```bash
SNAP=$(grep -A2 '^## snapshot' docs/shaback/audit/A0-baseline.md | grep -oE '/[^ ]+' | head -1)
grep -rhoE 'process\.env\.[A-Z_]+' "$SNAP/frontend" --include=*.ts --include=*.tsx --include=*.mjs | sort -u
```

Output count: 11 unique variables found (including NODE_ENV)

## Variables Table

| # | متغیر | کجا خوانده می‌شود | مقدار dev | نام مقدار prod | لازم در apps/shaback؟ | یادداشت‌ها |
|---|---|---|---|---|---|---|
| 1 | NEXT_PUBLIC_API_URL | lib/axios.ts:4 | http://localhost:8000 | NEXT_PUBLIC_API_URL | ✓ | خوانده می‌شود در مرورگر؛ باید آدرسی باشد که مرورگر می‌بیند (localhost یا IP شبکه) |
| 2 | NEXT_PUBLIC_BASE_PATH | lib/helpers.ts:69 | (empty) | NEXT_PUBLIC_BASE_PATH | ✗ | مقدار optional برای routing؛ اگر '/' یا خالی نباشد تو route prefix استفاده می‌شود |
| 3 | NEXT_PUBLIC_CHATWOOT_BASE_URL | app/layout.tsx:55 | http://localhost:3100 | NEXT_PUBLIC_CHATWOOT_BASE_URL | ✓ | آدرس سرور chatwoot |
| 4 | NEXT_PUBLIC_CHATWOOT_WEBSITE_TOKEN | app/layout.tsx:54 | (empty) | NEXT_PUBLIC_CHATWOOT_WEBSITE_TOKEN | ✓ | token integrating with chatwoot |
| 5 | NEXT_PUBLIC_GOFTINO_KEY | app/layout.tsx:57 | (empty) | NEXT_PUBLIC_GOFTINO_KEY | ✓ | key for goftino chat widget |
| 6 | NEXT_PUBLIC_RECAPTCHA_SITE_KEY | components/common/recaptcha-popover.tsx:26 | (empty) | NEXT_PUBLIC_RECAPTCHA_SITE_KEY | ✓ | public key for reCAPTCHA v2 |
| 7 | NEXT_PUBLIC_SENTRY_DSN | sentry.client.config.ts:4 | (not in .env.example) | NEXT_PUBLIC_SENTRY_DSN | ✓ | sentry error tracking URL |
| 8 | NEXT_PUBLIC_STORAGE_URL | app/(protected)/account/home/edit-profile/components/personal-info.tsx:39 | (not in .env.example) | NEXT_PUBLIC_STORAGE_URL | ✓ | base URL for storage/media files |
| 9 | NEXT_PUBLIC_SUPPORT_TIMEOUT | app/components/partials/topbar/tabs/live-chat-tab.tsx:33 | 300000 | NEXT_PUBLIC_SUPPORT_TIMEOUT | ✓ | timeout for support chat in milliseconds |
| 10 | NODE_ENV | sentry.edge.config.ts:7 | development | NODE_ENV | ✓ | Node environment (development/production) |
| 11 | RECAPTCHA_SECRET_KEY | lib/recaptcha.ts:12 | (secret stored in .env, not listed here) | RECAPTCHA_SECRET_KEY | ✓ | private key for reCAPTCHA verification |

## Notes

### Cross-repo prerequisite

`NEXT_PUBLIC_API_URL` and `FRONTEND_URL`: atlas dev port is ۳۰۱۵, but shaback dev port is ۳۰۰۰. shaback backend CORS accepts only `:3000` and one `FRONTEND_URL` (single domain). For A1, must be set in shaback repo:
```
FRONTEND_URL=http://localhost:3015
```

### Plan deviation

**NODE_ENV** is used in the frontend code but is NOT listed in `PLAN.md` §۲. It appears in sentry configuration and error handling. This variable is typically set by the build/runtime environment, not via .env file.

### Secret values

- `RECAPTCHA_SECRET_KEY`: secret value not written here (stores recaptcha verification secret)
- `NEXT_PUBLIC_CHATWOOT_WEBSITE_TOKEN`: token is empty in dev, needs production value
- `NEXT_PUBLIC_GOFTINO_KEY`: key is empty in dev, needs production value

---

**Snapshot:** `/tmp/claude-1000/-home-saeed-projects-atlas-platform/30abedec-ff90-434c-9795-84d9a134b630/scratchpad/frontend`

**Table rows:** 11  
**Unique vars found:** 11  
**Match:** ✓
