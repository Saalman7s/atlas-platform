# Atlas platform SSO — one identity across the monorepo

Audience: the workers who will build this. Decisions and their Persian rationale live in
[`DECISIONS.md`](./DECISIONS.md), numbered `تN`; this document cites those numbers rather than
re-arguing them. Task pack: [`../tasks/auth-migration/PACK.md`](../tasks/auth-migration/PACK.md).

**The target is Better Auth. This is settled (`ت۱`) — do not re-open it, and do not write a
comparison against Auth.js v5.** No hard blocker was found: `better-auth@1.7.6` declares
`prisma: ^5.0.0 || ^6.0.0 || ^7.0.0` and `next: ^14.0.0 || ^15.0.0 || ^16.0.0` in its
`peerDependencies`, which covers this repo's Prisma 7 + Next 16 floor. One surface is
**not yet confirmed** and card 1 exists to confirm it before anything depends on it — see §7.

---

## 1. What this changes, in one paragraph

Today each app authenticates its own users against its own database with NextAuth v4 credentials
providers and a JWT session. Nine databases, nine `User` tables, no shared principal. After this
change the platform runs **one identity provider** (`services/atlas-id`), each app is an OIDC
client of it, and an app's `User` row stops being an authentication principal and becomes an
app-local account record pointing at a global identity. A user registers once and is recognised
everywhere.

---

## 2. Measured current state

Every number below was counted in this repo, not estimated. Re-derive with the commands in §9.

| | count | detail |
|---|---|---|
| Prisma schemas / databases | **9** | `packages/core/database/prisma/{aatilis,ai-print,bazaar,etebar,kalapix,mizban,payroll,smart-org,vakil-yar}/` |
| `User` models | **9** | one per schema; no two field-identical |
| `Account` / `Session` models | **0** / **0** | no NextAuth adapter anywhere — credentials-only + `strategy: "jwt"` |
| `VerificationToken` models | **1** | aatilis only |
| FK relations pointing at `User.id` | **46** | etebar 14, bazaar 15, aatilis 6, smart-org 4, vakil-yar 4, payroll 3, ai-print 0, kalapix 0, mizban 0 |
| total models across all schemas | **241** | |
| apps with NextAuth | **8** of 9 | `onboarding-uzify` has none |
| apps on `createAuthOptions` | **5** | etebar, ai-print, kalapix, payroll, bazaar |
| apps that rolled their own | **3** | mizban, vakil-yar, aatilis-panel |
| `[...nextauth]/route.ts` handlers | **8** | one per authenticating app |
| files importing `next-auth` | **230** | aatilis-panel 57, bazaar 51, etebar 39, payroll 37, vakil-yar 13, ai-print 12, mizban 11, kalapix 5, `packages/core/auth` 5 |
| `getServerSession` occurrences | **299** in 136 files | aatilis-panel 84, bazaar 79, payroll 75, etebar 37, ai-print 12, vakil-yar 8, mizban 4 |
| `middleware.ts` files | **3** | payroll, aatilis-panel, kalapix |
| distinct `Role` enums | **7** | no two identical; see §4.3 |
| primary-key formats | **2** | `uuid()` ×4 (payroll, kalapix, etebar, bazaar) · `cuid()` ×5 |
| canonical + app-local schema copies to edit | **9 + 6** | app-local copies exist for aatilis-panel, bazaar, etebar, mizban, payroll, vakil-yar **only** — ai-print, kalapix, smart-org have none |
| production environments | **3** | `docker-compose.prod.yml` (8 apps) · `docker-compose.etebar-onprem.yml` (tavonigas) · `docker-compose.vakilyar-pve1.yml` |

### 2.1 The shared factory, and exactly where it stops working

`packages/core/auth/` is 347 lines across 5 files. `createAuthOptions(config: AtlasAuthConfig)`
(`lib/auth.ts`) builds two `CredentialsProvider`s — `otp` (phone + code, against a `db.oTP` model)
and `password` (email-or-phone + `bcrypt.compare`) — plus a `jwt`/`session` callback pair. Options
type and `AuthDb` structural interface: `packages/core/auth/lib/types.ts`.

Session fields set today: `id`, `role`, `actualRole`, `viewMode`, `organizationId`, `phone`,
`lastLoginAt`. Two of these are not obvious and must survive the migration:

- **`viewMode`** (`"admin" | "personal"`) is a *temporary role override on the live session*,
  driven by a NextAuth `trigger === "update"`. In etebar it swaps `role` to `PERSONNEL` so a manager
  sees their own personnel data through endpoints that already scope by `mobile === user.phone`.
  It is session state, not identity state, and it must stay session state (`ت۷`).
- **`canSignIn?(user) => SignInDecision`** is an app-supplied veto called after the `isActive`
  check in *both* providers. etebar's implementation is
  `apps/etebar/lib/personnel/attendance.ts` `getSignInBlock(userId)`. **This hook is the seam the
  whole design reuses** — see §5.

The factory assumes **a flat `role` column on `User`**. That assumption is why three apps could not
use it, and `apps/vakil-yar/lib/auth.ts:1-2` says so in its own header comment: vakil-yar's role
(`roleKey`) lives on `Membership`, not on `User`. mizban's lives on `User` but with a `Module[]`
array beside it and `username` instead of email. Any new shared abstraction that repeats the
flat-role assumption will fail on the same three apps.

### 2.2 Tenancy is already in the token, inconsistently

| app | tenant carrier | resolution |
|---|---|---|
| etebar, bazaar | `User.organizationId` → session `organizationId` | query filter, no central resolver |
| mizban | `User.tenantId` → session `tenantId` | `apps/mizban/lib/tenant-scope.ts` `getTenantScope()`; `SUPERADMIN` gets `tenantId: null` |
| vakil-yar, smart-org | `Membership` join table | many-to-many; role lives on the membership |
| ai-print | `Tenant` model, **no** `User` relation | `Tenant.kind`, `appKey`, `externalWorkspaceId` |
| kalapix | `tenantId` columns, single `"default"` tenant | vestigial |

So there are three tenancy shapes: FK-on-user, membership join table, and none. A single identity
must not flatten these (`ت۵`).

---

## 3. The architecture

### 3.1 Options considered

| option | verdict |
|---|---|
| **A.** Tenth `identity` database + Better Auth as a standalone service; apps are OIDC clients | **chosen** |
| **B.** One app designated the provider | rejected |
| **C.** Identity tables replicated per app with a sync | rejected |
| **D.** Something Better Auth supports natively that beats all three | none found; A *is* the documented shape |

**Why not B.** Every app's login would depend on one app's deploy. Worse, it does not survive the
deployment topology: the three production environments are separate installations, and
`docker-compose.etebar-onprem.yml` has no bazaar or kalapix next to it. Designating "the provider
app" makes the IdP's identity vary per environment, which is the opposite of one identity.

**Why not C.** Nine eventually-consistent copies of the record that gates every request. A sync lag
on `isActive` means a disabled user still logs in somewhere. Nine copies of the truth is the problem
being solved, not a solution to it.

**Why A.** It is the only option where "who is this person" has exactly one answer, and it is the
shape Better Auth's own provider/client split is built for. Cost: one more service and one more
database to operate — accepted in `ت۲`.

### 3.2 The shape

```
                      ┌────────────────────────────────────────────┐
                      │ apps/atlas-id                  (port 3021) │
                      │ better-auth 1.7.6                          │
                      │   core:  user session account verification │
                      │   + @better-auth/oauth-provider  (we ARE   │
                      │         the IdP — see §7.1 for the rename) │
                      │   + jwt          (JWKS, back-channel logout)│
                      │   + phone-number (existing OTP flow)       │
                      │   + username     (mizban logins)           │
                      └──────────────┬─────────────────────────────┘
                                     │ OIDC authorization code + PKCE
     ┌───────────┬───────────┬───────┴───┬───────────┬─────────────┐
   etebar     bazaar      payroll     kalapix     mizban   … (9 clients)
     │            │            │           │           │
   own DB       own DB       own DB      own DB      own DB
   User row     User row     User row    User row    User row
   + identityId + identityId + …
```

`atlas_identity` is database number ten. It owns: credentials, sessions, the OIDC client registry,
consent, and the minimal verified-identity assertion (§5). It owns **nothing** app-specific — no
roles, no permissions, no `organizationId`.

**Why `apps/atlas-id` and not `services/atlas-id`.** The IdP serves login and consent *pages*, so it
is a Next.js app, and `docker/prod/Dockerfile` hardcodes `apps/${APP_NAME}` (see its line 137 cache
mount). Putting it under `apps/` means it inherits the entire existing production build path for
free — `--build-arg APP_NAME=atlas-id --build-arg PRISMA_APP=identity`, exactly the precedent
`aatilis-panel` already sets by passing `PRISMA_APP=aatilis`. Under `services/` it would need a
third Dockerfile. The naming loses a small amount of "it is infrastructure" purity and wins a build
pipeline; that trade is worth it.

### 3.3 The load-bearing decision: the app `User` row is kept and demoted

**46 foreign keys across 9 databases point at `User.id`. Those rows cannot be deleted, and any plan
that deletes them orphans live production data.** So they are not deleted.

Each app's `User` keeps its `id` — every existing FK and every existing row stays valid, byte for
byte — and gains one column:

```prisma
identityId String? @unique   // sub claim from atlas-id; null until first federated login
```

After migration, `User` means *this person's account in this app*: role, `organizationId`/`tenantId`,
`isActive`, and the app's own relations. It no longer means *this person*. Authentication moves
entirely to the IdP; `password` columns in app databases become dead and are cleared (`ت۸`).

This is deliberate, not a compromise. A user who is an `ADMIN` in etebar and an `OPERATOR` in
bazaar is **one identity with two app accounts**, and the two rows are the correct representation of
that. One row per person per app; one identity across all of them.

### 3.4 How two existing rows become one identity

Two mechanisms, in this order.

**Seeding (one-time, before cutover).** A script reads all 9 `User` tables read-only, normalises
email and phone, and groups rows into candidate humans. Each group becomes one `user` row in
`atlas_identity`, carrying the bcrypt hash from whichever source row has one. Output is a report
plus an `identityId` back-assignment map. **Conflicts are reported, never auto-merged** — same email
with different password hashes, or the same phone on two different names, is a human decision
(`ت۹`). Card 6 owns this and writes to **no** app database.

**Link-on-first-login (runtime, permanent).** An app receives an identity whose `sub` it has never
seen:

1. `User where identityId = sub` → found, done.
2. Else match on the IdP's **verified** email or phone → found: write `identityId`, log the link.
3. Else, per app policy: create a new `User` with the app's default role, or refuse with
   "no account in this app". Refuse is the default; only apps that allow self-registration create
   (`ت۱۰`).

Step 2 is what makes a user who exists in etebar and bazaar one identity: both rows link to the same
`sub` because both matched the same verified claim.

### 3.5 Trust: JWKS, not a shared secret

Today `NEXTAUTH_SECRET` is one symmetric secret injected into every app in
`docker-compose.prod.yml` (6 occurrences) and each on-prem compose file. Any app holding it can mint
a token any other app accepts. The `jwt` plugin publishes a JWKS endpoint so apps and the NestJS
services **verify** instead of sharing minting power. `NEXTAUTH_SECRET` is retired (`ت۱۱`).

---

## 4. What breaks on day one

Stated plainly, because the cost is already accepted (`ت۳`).

1. **Every live session on all three production environments is invalidated.** All users log in once
   more. No transition window, no dual-stack, no session migration — Saeed's 1405/07/07 decision
   settles this and a complicated bridge would cost more than the one extra login it avoids.
2. **299 `getServerSession` call sites in 136 files** stop compiling. The mitigation is that the
   replacement keeps the *same* return shape, so the change is an import swap, not a rewrite — see
   §6 card 5. Any call site reading a field not in §2.1's list is a real behaviour change and must be
   reported, not guessed at.
3. **`middleware.ts` in payroll, aatilis-panel, kalapix** switches from `next-auth/middleware` /
   `getToken` to the IdP's session check. kalapix's deny-by-default matcher is the pattern to keep.
4. **Passwords survive only if two separate things hold.** (a) The custom `verify` hook can check a
   bcrypt hash — documented in shape, **not** documented for bcrypt specifically (§7.4·1), so card 1
   proves it before card 3 assumes it; if it fails, every user gets a reset and that is `س۳`, not a
   silent design change. (b) Each identity gets an `account` row with `providerId: "credential"` —
   without it password login fails *silently* even though the hash is correct (§7.3).
5. **OTP login must keep working.** The `phone-number` plugin replaces the hand-rolled `otp`
   provider, but the existing `OTP` model, its 3-attempt limit and its expiry live in app databases.
   Which side owns OTP after migration is `س۲`.

### 4.3 Roles do **not** move

Seven different `Role` enums, no two identical (`packages/core/auth/lib/types.ts` `AtlasRole` is a
6-value union that already does not match any single app's enum). The IdP stores no roles. Roles stay
in app databases exactly where they are, and `packages/core/auth/lib/rbac.ts` — a 29-permission table
whose vocabulary is entirely etebar's (`credits:*`, `installments:*`, `personnel:*`) — is untouched by
this migration. Generalising it is separate work and out of scope here.

---

## 5. Zohal verified identity — the hardest constraint

**Today:** verification is attached to `Personnel`, an *etebar domain model*, not to `User`.
`packages/core/database/prisma/etebar/schema.prisma` (≈314–463) carries the snapshot on `Personnel`
(`identityVerifiedAt`, `identityVerifiedNationalCode`, `identityVerifiedBirthDate`,
`mobileVerifiedAt`, `mobileVerifiedNumber`, `mobileVerifiedNationalCode`, `identityReviewStatus`,
`identityReviewNote`, plus `registryFirstName/LastName/FatherName`), with an append-only
`IdentityCheck` audit model beside it. "Verified" is *computed*, not stored —
`apps/etebar/lib/identity/status.ts`. `Personnel.userId` to `User` is optional and one-to-one.

The provider layer is already app-agnostic (`packages/core/kyc/`: `createKycProvider`,
`ZohalProvider`, mock, validators). Only the orchestration is etebar-local
(`apps/etebar/lib/identity/{provider,verify-personnel,decide,rate-limit,status,apply-verification}.ts`).
Scope today is etebar alone: zero matches for `IdentityCheck` / `identityVerified*` /
`mobileVerified*` outside it. mizban imports only `isValidNationalCode` from `@atlas/kyc/utils`, and
`docs/etebar/features/IDENTITY_VERIFICATION.md:9` names mizban as the *candidate* second consumer.

**Constraint,** from `docs/etebar/features/IDENTITY_VERIFICATION.md:493`: permanent retention by
Saeed's decision; only management roles may see it; national code logged with **last 4 digits only**;
the daily on-prem backup includes the table. No statute is cited anywhere in those docs — so do not
invent a legal citation, and treat the rule as given: management-roles-only, minimal logging,
permanent retention.

### 5.1 Decision: split the assertion from the evidence

Neither obvious option is right. Leaving everything on etebar's `Personnel` means a second app can
never reuse a verification the platform already paid Zohal for. Moving the whole snapshot into the
identity database widens who can read a national code from one app's management roles to nine apps —
a change to the privacy posture that Saeed has not authorised.

So the two are separated (`ت۴`):

| | lives in | content | who reads |
|---|---|---|---|
| **assertion** | `atlas_identity` | `identityVerifiedAt`, `nationalCodeHash` (hash, never the code), verified mobile number | any app, as an OIDC claim |
| **evidence** | etebar, unmoved | full snapshot on `Personnel` + `IdentityCheck` audit log | etebar management roles only, exactly as today |

Claims published: `identity_verified: boolean`, `identity_verified_at`, `national_code_last4`.
**Never the full national code, and never the registry name fields.** An app that needs to *act* on
verification reads the claim; an app that needs to *see* the national code does not get it.

`nationalCodeHash` also gives cross-app matching without cross-app disclosure: two apps can learn
they mean the same verified human without either learning the number from the other.

Direction of flow: etebar remains the place verification *happens* and publishes the assertion to
the IdP. The IdP does not call Zohal. This keeps `packages/core/kyc/` and every rate limit and audit
row where they are.

**Open for Saeed (`س۱`):** whether the assertion may be asserted platform-wide at all. Today
verification is confined to one app's management roles; a claim readable by nine apps is a widening,
even reduced to a boolean.

---

## 6. Rollout order

Phase 1 is this pack: the identity service plus **one pilot app**. The other eight apps are not
carded yet, on purpose — you cannot card nine cutovers before the first one has proved the pattern
(`ت۶`).

**Pilot is kalapix**, chosen because it is the cheapest possible proof: 5 `next-auth` files, **0**
`getServerSession` call sites, **0** models with a `User` relation, no OTP, no organization, and an
existing deny-by-default middleware. A failure there is cheap and a success is a template.

Then, cheapest-first: ai-print (12) → mizban (11) → vakil-yar (13) → etebar (39) → payroll (37) →
bazaar (51) → aatilis-panel (57). etebar goes mid-list rather than last despite Zohal, because its
`canSignIn` hook and `viewMode` override are the two hardest behaviours and finding them broken late
is worse than finding them early.

---

## 7. The Better Auth surface, as documented

Verified 2026-09-29 against Better Auth's own docs and the npm registry. Version **1.7.6**
(published 2026-09-24; 1.7.0 GA 2026-08-18). Everything in this section is from a primary source;
the four remaining gaps are named in §7.4 and card 1 closes them.

### 7.1 Three naming traps — getting these wrong costs a rebuild

| use | **not** | why |
|---|---|---|
| `@better-auth/oauth-provider` → `oauthProvider` | `better-auth/plugins` → `oidcProvider` | **removed in 1.7.0.** The [1.7 upgrade guide](https://better-auth.com/docs/guides/1-7-upgrade-guide) has a section headed "The old `oidcProvider` plugin is removed" |
| `npx auth@latest generate` | `@better-auth/cli` | the `@better-auth/cli` package is **stale at 1.4.21** (last publish 2026-03-16) and emits 1.4-era schema |
| `better-auth/react` | `@better-auth/client` | that name exists on npm only as an abandoned `0.0.2-alpha.3` |

And one direction trap: **`@better-auth/sso` is the wrong package for us.** Its docs open
"…supports OpenID Connect (OIDC), OAuth2 providers, and SAML 2.0" — it makes Better Auth a
*Service Provider* consuming external IdPs (Okta, Entra). We want to *be* the IdP, which is
`@better-auth/oauth-provider`. `sso` becomes relevant only if a customer later brings their own IdP.

### 7.2 Prisma 7 + driver adapters: confirmed, and it matches this repo exactly

The [Prisma adapter doc](https://better-auth.com/docs/adapters/prisma) is written against Prisma 7 +
PostgreSQL and uses the driver adapter as the expected path:

```ts
import { PrismaPg } from "@prisma/adapter-pg";
import { prismaAdapter } from "better-auth/adapters/prisma";
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: databaseUrl }) });
export const auth = betterAuth({ database: prismaAdapter(prisma, { provider: "postgresql" }) });
```

That is the same constructor shape `AGENTS.md` already mandates repo-wide. `@better-auth/prisma-adapter@1.7.6`
peers: `prisma` and `@prisma/client` at `^5 || ^6 || ^7`. **No Prisma 7 blocker.**

### 7.3 Schema

Core tables: **`user`** (`id`, `name`, `email`, `emailVerified` — a **boolean**, not a timestamp,
`image`, timestamps) · **`session`** (`id`, `userId`, `token` unique, `expiresAt`, `ipAddress`,
`userAgent`) · **`account`** (`id`, `userId`, `accountId`, `providerId`, tokens, scope, `idToken`,
**`password`**) · **`verification`**.

`oauthProvider` adds **`oauthClient`** (⚠ *not* `oauthApplication` — that was the 1.6 name),
**`oauthAccessToken`**, **`oauthRefreshToken`** (new in 1.7), **`oauthConsent`**,
**`oauthClientAssertion`**, **`oauthClientResource`**. Grants: `authorization_code` with S256 PKCE,
`refresh_token` via `offline_access`, `client_credentials`, optional `device_code`. OAuth 2.1 +
RFC 9207. Discovery at both `.well-known/openid-configuration` and
`.well-known/oauth-authorization-server`; JWKS comes from the `jwt` plugin.

Two features that matter for us specifically: **first-party trusted clients can skip consent**
(`oauthClient.skipConsent`) — our own nine apps should not prompt a consent screen — and
**`referenceId`** on `oauthClient`/`oauthConsent`/the token tables is the documented seam for
scoping clients to an organization.

🔴 **The documented migration requirement that will silently break password login.** From the
[Auth.js migration guide](https://better-auth.com/docs/guides/next-auth-migration-guide), verbatim:

> **Critical for Credentials Migration:** In Auth.js, passwords are often stored directly on the
> `User` model. In Better Auth, passwords must be stored in the `Account` table. If you are
> migrating users with passwords (including for the Phone Number plugin), you **must** create a
> record in the `account` table for each user with `providerId: "credential"` and `accountId` set to
> the Better Auth user `id`. Without this record, password-based sign-ins will fail.

Every one of our 9 `User` tables stores `password` (or `passwordHash`) on the user row. So the
consolidation script (card 6) must emit **one `account` row per identity**, not just a `user` row.
This is the single most likely cause of a "migration finished, nobody can log in" outcome.

`phoneNumber` adds fields to the existing `user` table (no new table) and shares that same
`providerId: "credential"` account-row requirement.

The `organization` plugin brings its **own** tables (`organization`, `member`, `invitation`, `team`,
`teamMember`, `organizationRole`) plus fields on `session`. It does not adapt to an existing tenant
table — which is why `ت۵` keeps tenancy in the app databases rather than adopting it.

### 7.4 What is still unconfirmed — card 1 closes these

1. **bcrypt.** The custom hook's shape is documented exactly —
   `emailAndPassword.password.{ hash(password), verify({ hash, password }) }`
   ([options ref](https://better-auth.com/docs/reference/options)) — and the default algorithm is
   scrypt. But **bcrypt is not mentioned anywhere in the docs**; the only worked custom-hashing
   example is Argon2 via `@node-rs/argon2`. bcrypt plainly fits the `verify({ hash, password })`
   signature, but "Better Auth verifies our existing bcrypt hashes" is an **inference, not a
   documented claim**. This is the highest-risk unknown in the whole plan → card 1, and `س۳` if it
   fails.
2. **No documented rehash-on-successful-login helper**, so migrating the corpus from bcrypt to
   scrypt over time needs our own code.
3. **`@better-auth/oauth-provider` carries no positive stability label.** The 1.6 `oidc-provider`
   page warned "may not be suitable for production use"; that warning is **gone** in 1.7 and the
   docs' explicit `(Experimental)` convention is not applied to it. Absence of a warning is the
   strongest available signal, not a guarantee.
4. **A standalone auth server is not a single blessed guide page.** The shape is assembled from
   [cross-subdomain cookies](https://better-auth.com/docs/concepts/cookies#cross-subdomain-cookies)
   (whose example is literally `auth.example.com` + `app.example.com`), the
   [dynamic base URL guide](https://better-auth.com/docs/guides/dynamic-base-url), and the
   oauth-provider plugin. Detailed multi-app walkthroughs exist only as GitHub discussions —
   **do not cite those as normative.**

### 7.5 Cross-subdomain and trusted origins

Documented options, exact shape:

```ts
advanced: { crossSubDomainCookies: { enabled: true, domain: ".aatilis.ir", additionalCookies: [] } },
trustedOrigins: ['https://etebar.aatilis.ir', 'https://bazaar.aatilis.ir', …],
```

`trustedOrigins` accepts a static array, wildcards (`https://*.aatilis.ir`), or an async
`(request) => string[]` — note `request` is `undefined` during init and on `auth.api` calls.
`baseURL` is trusted implicitly. Also documented: a Safari ITP section recommending cross-subdomain
cookies precisely so the auth API is not treated as third-party.

Cross-subdomain cookies are the *convenience* layer; the OIDC code flow is the *contract*. Where the
three production environments do not share a parent domain, only the OIDC flow applies — see `س۴`.

---

## 8. Non-goals

- Generalising `packages/core/auth/lib/rbac.ts` beyond etebar's vocabulary.
- Unifying the 7 `Role` enums or the 2 primary-key formats.
- Reconciling the three tenancy shapes (§2.2) into one model.
- Social / external OAuth providers. The `sub` is ours; upstream IdPs are later work.
- Migrating `smart-org` — it has a schema but no app directory yet.

## 9. Re-deriving the numbers in §2

```bash
grep -c "" packages/core/database/prisma/*/schema.prisma
for d in apps/*/; do echo -n "$d "; grep -rn "from ['\"]next-auth" "$d" --include="*.ts*" | grep -vc node_modules; done
for d in apps/*/; do echo -n "$d "; grep -rn getServerSession "$d" --include="*.ts*" | grep -vc node_modules; done
grep -rn createAuthOptions apps/ --include="*.ts" | grep -v node_modules
ls apps/*/prisma/schema.prisma
grep -hoE '[0-9]{4}:[0-9]{4}' docker-compose*.yml | cut -d: -f1 | sort -un
```
