-- card09 gateway-side fixtures (aip_db) — idempotent, re-runnable.
-- Owned by card 9 (apps/smart-org chat routes). Apply with:
--   docker compose -f docker-compose.dev.yml exec -T db psql -U atlas -d aip_db -f - < lib/ai/__checks__/gateway-fixtures.sql
-- (or pipe it in with `cat … | docker compose … exec -T db psql …`).
--
-- Three Tenants, exercising the three gateway outcomes card 9's routes must
-- turn into typed JSON, never a 500:
--   card09-test-tenant    — has a default ANTHROPIC_API grant → normal chat flow
--   card09-norgant-tenant — NO AiRouteGrant row at all        → 403 route_not_allowed
--   card09-quota0-tenant  — a grant but limitRial=0, hardStop  → 402 quota_exceeded

INSERT INTO "Tenant" (id, name, slug, "apiToken", "webhookSecret", kind, "appKey", "externalWorkspaceId", "isActive", "createdAt", "updatedAt")
VALUES
  ('card09-test-tenant', 'Card09 Test Tenant', 'card09-test', 'card09-test-token', 'card09-webhook-secret-1', 'ATLAS_APP_WORKSPACE', 'smart-org', 'card09-workspace-ext', true, now(), now()),
  ('card09-norgant-tenant', 'Card09 No-Grant Tenant', 'card09-norgant', 'card09-norgant-token', 'card09-webhook-secret-2', 'ATLAS_APP_WORKSPACE', 'smart-org', 'card09-norgant-ext', true, now(), now()),
  ('card09-quota0-tenant', 'Card09 Zero-Quota Tenant', 'card09-quota0', 'card09-quota0-token', 'card09-webhook-secret-3', 'ATLAS_APP_WORKSPACE', 'smart-org', 'card09-quota0-ext', true, now(), now())
ON CONFLICT (id) DO NOTHING;

INSERT INTO "AiRouteGrant" (id, "tenantId", "subjectRef", route, "isDefault", "isActive", "createdAt", "updatedAt")
VALUES
  ('card09-grant-default', 'card09-test-tenant', NULL, 'ANTHROPIC_API', true, true, now(), now()),
  ('card09-quota0-grant', 'card09-quota0-tenant', NULL, 'ANTHROPIC_API', true, true, now(), now())
ON CONFLICT (id) DO NOTHING;
-- card09-norgant-tenant deliberately gets NO AiRouteGrant row.

INSERT INTO "AiQuota" (id, "tenantId", period, "limitRial", "warnAtPercent", "hardStop", "isActive", "createdAt", "updatedAt")
VALUES
  ('card09-quota0', 'card09-quota0-tenant', 'MONTHLY', 0, 80, true, true, now(), now())
ON CONFLICT (id) DO NOTHING;
