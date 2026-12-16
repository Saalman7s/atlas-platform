# Mizban Module Porting and Implementation Plan

## Status and scope
This document is an implementation plan only. No production migration, destructive schema change, or deployment is authorized until review and approval. The existing Mizban application remains the reference for behavior and tenancy boundaries.

## 1. Inventory to confirm
The repository identifies `apps/mizban` as the multi-tenant reference. Before implementation, capture its route map, server actions and API handlers, Prisma models and indexes, background jobs, object-storage usage, authentication guards, role checks, and organization/club ownership rules. Export a feature matrix covering tenant onboarding, dashboard, members, clubs, programs, files, notifications, reports, settings, audit history, and error states.

## 2. Target architecture
Mizban becomes a Roshdaneh+ domain module under the existing Next.js app and shared core contracts. Reuse platform authentication, session claims, database client, storage adapter, audit events, notification delivery, and UI primitives. Keep domain services behind typed interfaces so the first port can use an anti-corruption adapter while contracts stabilize.

### Identity and authorization
Resolve the authenticated user through the platform identity provider. Every request must establish `userId`, organization/club scope, and effective permissions server-side. Enforce deny-by-default RBAC and resource ownership in APIs, server actions, loaders, and UI route guards. Club managers receive only delegated capabilities for their club. Never trust a client-supplied organization or role. Record grant, change, revoke, denial, and cross-scope attempts in the existing audit stream. Permission changes invalidate session and query caches immediately.

### Data isolation
Every tenant-owned query includes the organization/club predicate. Add composite indexes for the scope key and frequently filtered foreign keys. Tests must prove that a user, manager, and superadmin cannot read or mutate another club's records unless an explicit, audited global capability applies. Background jobs carry an immutable scope context.

### API contracts
Define versioned typed contracts for tenant, member, club, program, file, report, audit, and notification operations. Return stable error codes for unauthenticated, forbidden, missing, conflict, validation, and storage failures. Keep legacy endpoints behind adapters during the compatibility window and emit deprecation telemetry.

### Files
Use the standardized private object-storage adapter and `StoredFile` metadata. Validate MIME type, size, ownership, and malware-scan status before exposing a signed download. Store references in Mizban records, retain the legacy bytes field read-only during migration, and never log tokens or file contents.

## 3. Migration strategy
1. Freeze and checksum the source schema and representative anonymized fixtures.
2. Generate a mapping from Mizban identifiers to platform user, organization, club, and file identifiers.
3. Run a dry-run importer with counts, duplicate detection, orphan detection, referential checks, and a rollback report.
4. Backfill into shadow tables or an isolated namespace. Do not alter production tables in the first phase.
5. Dual-read through the adapter, compare normalized results, then enable feature flags per organization.
6. Migrate files independently with resumable checksums and private ACL verification.
7. Cut over one pilot organization, monitor error rate and authorization denials, then expand.
8. Keep the source read-only during the rollback window. Rollback is a flag reversal plus adapter routing, never a destructive delete.

## 4. Compatibility and performance
Preserve old URLs and response shapes through a compatibility layer. Use cursor pagination, bounded filters, idempotency keys for writes, and request correlation IDs. Measure p95 latency, query count, storage throughput, queue lag, and authorization-check time. Load-test representative tenant sizes and concurrent managers before expansion.

## 5. Verification gates
Acceptance requires a complete feature matrix with source evidence, 100% passing authorization and isolation tests, migration dry-run with zero orphaned required records, file checksum parity, legacy URL compatibility tests, rollback rehearsal, and an approved pilot report. Release remains blocked on unresolved schema ambiguity, missing tenant predicates, unverified storage ACLs, or any privilege-escalation finding.

## 6. Required deliverables
The implementation branch must include the inventory worksheet, typed contracts, adapter, migrations only after approval, authorization matrix, isolation and rollback test evidence, observability dashboard queries, and an operator runbook. Reviewers must be able to trace every migrated field and endpoint to its source behavior.
