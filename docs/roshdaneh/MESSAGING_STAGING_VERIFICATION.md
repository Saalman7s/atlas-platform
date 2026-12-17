# Messaging Staging Verification Runbook

This runbook is for a non-production staging host only. It must not be pointed at production databases or push credentials.

## Preconditions
- HTTPS staging hostname and a dedicated test PostgreSQL pair are configured.
- Centrifugo binary or container is available with `CENTRIFUGO_URL`, API key, token secret, subscription secret, and websocket URL supplied through the staging secret store.
- Two separate browser profiles and one HTTPS test device are available.
- `ROSHDANEH_TEST_DATABASE_URL` and `BONYAD_ROSHD_TEST_DATABASE_URL` are separate from application databases.

## Checks
1. Start only the staging compose profile and verify Centrifugo health endpoint.
2. Open two browser profiles as authorized users. Send a DM and a club message. Verify delivery without refresh and record timestamps.
3. Stop Centrifugo. Verify the UI shows fallback state and REST polling recovers the missed message. Restart it and verify reconnect.
4. Revoke one browser tab. Verify its realtime token returns 403 and no publication is received.
5. On the HTTPS staging device, subscribe to Web Push and send one offline DM. Verify one notification, no notification to the sender, and no notification after mute.
6. Run the integration suite with both dedicated test database variables. Record migration, isolation, idempotency, and revocation results.

## Current local evidence
- `lib/web-push.test.ts`: 3 tests passed.
- TypeScript verification passed in the previous checkpoint.
- Live Centrifugo, HTTPS device push, two-browser delivery, and off-host recovery remain unverified because no configured staging host was available in this workspace.

## Release gate
Do not merge to `main` or deploy production until every check has a timestamped result and the staging database and secrets are confirmed non-production.
### Environment check — 2026-12-17

- `https://bonyad-roshd.ir/` returned a redirect to `/dashboard`, `server: ArvanCloud`, and the application health endpoint returned `200 {"status":"ok","app":"roshdaneh"}`.
- These headers and the configured production domain do not prove a staging environment. No login, Push delivery, Centrifugo publication, recovery write, or two-browser mutation was performed.
- Live staging acceptance remains blocked until a separate non-production hostname or an explicitly isolated staging deployment is provided.
### Local staging execution — 2026-12-17

- `docker compose -f docker-compose.messaging-staging.yml --profile messaging-staging config --quiet` passed.
- Centrifugo `v6.10.6` started with local-only staging secrets and health endpoint `http://127.0.0.1:8801/health` returned `{}`.
- This validates the isolated Centrifugo profile only. It does not validate HTTPS Push, two-browser app delivery, or off-host recovery because no staging hostname, browser accounts, or recovery target are configured.

### Environment inventory — confirmed 2026-12-17

- No staging hostname exists.
- No staging user accounts exist. Local synthetic records are not staging identities.
- No approved HTTPS test device exists.
- No independent recovery target or credentials exist.
- `https://bonyad-roshd.ir` is operational and is excluded from all staging tests.

Accordingly, live two-browser application delivery, HTTPS Push, and independent recovery are `BLOCKED`, not `PASS`. The local Centrifugo health probe is a separate local-only result.
### Local verification — 2026-12-17

- Centrifugo `v6.10.6` started from `docker-compose.messaging-staging.yml` with local-only secrets.
- `GET http://127.0.0.1:8801/health` returned `{}`.
- Metrics endpoint was reachable and exposed Centrifugo metrics.
- Recovery evidence from the isolated local exercise remains: archive creation 4 seconds, restore 6 seconds, 27 SHA-256 digests matched, and 157 ordered message records matched.
- These are local-only results. They do not prove HTTPS Push, two-browser application delivery, or independent disaster recovery.

### Progress estimate
Local implementation and verification are approximately 72%. The remaining 28% is environment-dependent staging acceptance, HTTPS Push, two-browser delivery, independent recovery, and final operational hardening.
### Verification checkpoint — 2026-12-17 (phase 4–5 local gates)

- Web Push, Push policy, and Push queue unit tests passed: 3 test files, 13 tests.
- ESLint passed for `lib/messaging`, `lib/push-queue.ts`, and `lib/web-push.ts`.
- TypeScript `tsc --noEmit` passed for the Roshdaneh app.
- Local Centrifugo health/metrics and same-host recovery passed in the previous checkpoint.
- Progress estimate: 76%. Remaining 24% requires real non-production HTTPS Push, two-browser application delivery, independent recovery, and operational deployment evidence.

### Repeatable checker result — 2026-12-17

- `apps/roshdaneh/scripts/messaging-staging-check.mjs` now retries startup and validates both health and metrics.
- Local run returned `{"health":"{}","metrics":"available"}` and the container was then stopped.
- Progress estimate: 78%. Remaining gates are still external HTTPS Push, two-browser app delivery, independent recovery, and final operational acceptance.
### Verification checkpoint — 2026-12-17 (repeatability)

- `node --check` passed for the staging checker and browser messaging script.
- Staging Compose interpolation and schema validation passed.
- `git diff --check` passed.
- Local Push, queue, Centrifugo health/metrics, and same-host recovery evidence remains recorded above.
- Progress estimate: 79%. External HTTPS Push, two-browser application delivery, independent recovery, and operational acceptance remain blocked by missing staging resources.

### Local Docker staging mapping — 2026-12-17

- Centrifugo websocket: `127.0.0.1:8800`.
- Centrifugo health and metrics: `127.0.0.1:8801`.
- Roshdaneh app remains on local `http://192.168.254.32:3022` when started separately.
- Suggested local names are `staging.roshdaneh.test` and `realtime.roshdaneh.test`, but `/etc/hosts` could not be changed because sudo is unavailable.
- Docker health and metrics check passed. The container was stopped after verification.

### Domain and local recovery check — 2026-12-17

- A hosts template was added at `docs/roshdaneh/messaging/hosts.staging.example`.
- System `/etc/hosts` was not modified because sudo is unavailable in this session.
- The operational domain health endpoint returned HTTP 200 in a read-only check. No mutation or Push was sent.
- Local recovery evidence remains the same-host archive/restore rehearsal with 27 matching SHA-256 digests and 157 ordered messages.
- HTTPS and two-browser acceptance remain blocked until the `.test` names resolve and a local HTTPS certificate is installed.

