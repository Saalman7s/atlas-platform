-- Backfill: give every role='USER' account that has NO subscription a BASIC
-- subscription (30 days from now). Consolidation card 07.
--
-- WHY IT EXISTS: /api/auth/signup used to create a User without a
-- Subscription, and such a user is refused (403) by POST /api/sites. The code
-- fix (lib/create-account.ts) only covers NEW signups and users who retry the
-- signup form; this script heals the accounts already in the table.
--
-- !! RUNNING THIS HAS THE SAME EFFECT ON EXISTING ACCOUNTS AS THE CODE FIX HAS
-- !! ON NEW ONES: those users can start creating sites. Whether to run it on
-- !! production is Saeed's decision (card 14), not part of merging the code.
--
-- DEFAULT IS A DRY RUN: it does the work inside a transaction, prints what it
-- would insert, and ends with ROLLBACK. Nothing is written.
--
--   dry run:  psql -U atlas aatilis_db -f scripts/backfill-basic-subscriptions.sql
--   apply:    psql -U atlas aatilis_db -v apply=1 -f scripts/backfill-basic-subscriptions.sql
--   (via docker: docker exec -i atlas-postgres-dev psql -U atlas aatilis_db [-v apply=1] < scripts/backfill-basic-subscriptions.sql)
--
-- `apply` is honoured only when it is exactly 1 (or true/on/yes); any other
-- value, including `-v apply=0`, is still a dry run.
--
-- ROLLBACK LIST: an --apply run prints the inserted "userId"s. Save them: to
-- undo, DELETE FROM subscriptions WHERE "userId" IN (<those ids>) AND
-- "sitesUsed" = 0;
--
-- Idempotent: a second run finds no candidates (and ON CONFLICT on the unique
-- "userId" guards against a signup racing this script).

\set ON_ERROR_STOP on
\pset footer off

-- 1 only for an explicit, recognisable apply request; the guard also protects
-- against `-v apply=` (empty) and `-v apply=0`.
\if :{?apply}
  SELECT (:'apply' IN ('1', 'true', 'on', 'yes')) AS do_apply \gset
\else
  \set do_apply f
\endif

BEGIN;

-- Candidates: role USER with no subscription row.
CREATE TEMP TABLE _bf_candidates ON COMMIT DROP AS
SELECT u.id, u.email
  FROM users u
 WHERE u.role = 'USER'
   AND NOT EXISTS (SELECT 1 FROM subscriptions s WHERE s."userId" = u.id);

\echo
\echo '== candidates: users (role USER) without a subscription =='
SELECT count(*) AS candidates FROM _bf_candidates;
SELECT id AS "userId", email FROM _bf_candidates ORDER BY id;

-- Same limits as the app (pricing_plans, BASIC); same fallback as
-- /api/auth/register used when the BASIC row is missing: 2048 / 10240 / 1.
CREATE TEMP TABLE _bf_inserted ON COMMIT DROP AS
WITH plan AS (
  SELECT "diskQuotaMb", "bandwidthMb", "sitesLimit"
    FROM pricing_plans
   WHERE plan = 'BASIC'
), ins AS (
  INSERT INTO subscriptions
    (id, "userId", plan, "diskQuota", bandwidth, "sitesLimit",
     "expiresAt", "isActive", "createdAt", "updatedAt")
  SELECT gen_random_uuid()::text,
         c.id,
         'BASIC',
         COALESCE((SELECT "diskQuotaMb"  FROM plan), 2048),
         COALESCE((SELECT "bandwidthMb"  FROM plan), 10240),
         COALESCE((SELECT "sitesLimit"   FROM plan), 1),
         now() + interval '30 days',
         true,
         now(),
         now()
    FROM _bf_candidates c
  ON CONFLICT ("userId") DO NOTHING
  RETURNING "userId"
)
SELECT "userId" FROM ins;

\echo
\echo '== subscriptions inserted in this transaction ("userId" = rollback list) =='
SELECT "userId" FROM _bf_inserted ORDER BY "userId";
SELECT count(*) AS inserted FROM _bf_inserted;

\if :do_apply
  COMMIT;
  \echo
  \echo 'MODE: APPLY - COMMITTED. Keep the userIds above as the rollback list.'
\else
  ROLLBACK;
  \echo
  \echo 'MODE: DRY RUN - ROLLED BACK, nothing was written. Re-run with -v apply=1 to commit.'
\endif
