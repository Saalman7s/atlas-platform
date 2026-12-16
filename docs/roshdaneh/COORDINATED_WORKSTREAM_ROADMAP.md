# Roshdaneh+ Coordinated Workstreams

## Shared prerequisites
Freeze API and database contract changes until owners review the four existing plans. Use the standardized storage adapter, platform identity, scoped RBAC, Persian RTL conventions, and the existing CI checks. Each branch must rebase or merge the approved integration checkpoint without force-push.

| Workstream | Branch | Priority | Owner scope | Acceptance | Complexity | Dependencies |
|---|---|---|---|---|---|---|
| A Messaging | `feat/roshdaneh-messaging` | High | handlers, UI states, delivery adapters | typed contract, retry/idempotency tests, access audit | High | identity, notifications |
| B File storage | `feat/roshdaneh-storage` | Release-critical | storage adapter, image and receipt flows | private ACL, size/MIME checks, checksum migration dry-run, E2E | High | env, database review |
| C Frontend/sidebar | `feat/roshdaneh-navigation` | Release-critical | reusable RTL navigation and templates | desktop/mobile keyboard and role visibility checks | Medium | @atlas/ui, RBAC |
| D Card payment/Itikaf | `feat/roshdaneh-itekaf-payments` | Release-critical | receipt workflow and reconciliation | idempotency, owner/manager scopes, no secrets, sandbox evidence | High | B, identity |
| E Mizban | `feat/roshdaneh-mizban-plan` | High | inventory and adapter plan only | approved plan, mapping and rollback worksheet | High | identity, B, RBAC |

## Copy-ready low-risk tasks
**FreeDev C1**. Review the current navigation component and propose a compact accessibility checklist for RTL accordion menus. Do not edit code. Return five measurable checks and one keyboard test command. Use no repository secrets.

**FreeDev A1**. From the messaging plan headings only, produce a one-day test matrix covering empty, loading, retry, duplicate-submit, and forbidden states. Do not infer credentials or implementation details. Return case IDs, setup, expected result, and evidence.

**FreeDev B1**. Review the file-storage plan headings and produce a documentation checklist for MIME, size, private ACL, signed URL expiry, checksum, and rollback evidence. Do not propose production commands.

## Handoff protocol
Every handoff includes changed files, commit, checks run, evidence paths, unresolved risks, and rollback note. Shared schema or API changes require a contract note and review before another workstream consumes them. Integration is serial in dependency order B then D, identity/RBAC checks, C, A, and E planning. No production deployment or main-branch merge occurs without release-gate approval.
