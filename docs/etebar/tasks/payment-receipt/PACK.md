# etebar / payment-receipt — «فیش پرداختی» تصویری برای تراکنش خرید سهم

branch: `etb-m11-fixes` · base: `e7358830` · worktree: `.claude/worktrees/etb-m11`
copy reference for this phase: `apps/etebar` itself (layer: in-app). in-core: new `packages/core/og` (card 1).
parallel sessions: see wave table. Commit prefix: `feat(etebar):` unless the card says otherwise.
read first: `docs/core/agents-md/ETEBAR_CONVENTIONS.md` · `docs/core/AGENT_TEMPLATE.md`

## Ownership / status

| # | paths | agent | status | commit |
|---|---|---|---|---|
| [1](./cards/01.md) | `packages/core/og/**` | impl-build | ⬜ | |
| [2](./cards/02.md) | `packages/core/database/prisma/etebar/**` · `apps/etebar/prisma/schema.prisma` · `apps/etebar/lib/zibal.ts` · `apps/etebar/app/api/shares/payment-callback/route.ts` | impl-build | ⬜ | |
| [3](./cards/03.md) | `apps/etebar/lib/shares/receipt.ts` | impl-feature | ⬜ | |
| [4](./cards/04.md) | `apps/etebar/app/api/shares/purchases/[id]/receipt/**` · `apps/etebar/lib/shares/receipt-image.tsx` · `apps/etebar/scripts/receipt-preview.ts` · `apps/etebar/package.json` · `apps/etebar/next.config.ts` | impl-build | ⬜ | |
| [5](./cards/05.md) | `apps/etebar/app/dashboard/my-shares/**` | impl-feature | ⬜ | |
| [6](./cards/06.md) | `apps/etebar/app/dashboard/shares/_components/pending-approval-table.tsx` · `apps/etebar/app/dashboard/shares/_components/shares-table.tsx` | impl-feature | ⬜ | |
| [7](./cards/07.md) | `docs/etebar/features/PAYMENT_RECEIPT.md` · `docs/etebar/INDEX.md` · `docs/etebar/tasks/IMPLEMENTATION_MAP.md` | impl-chore | ⬜ | |

**Waves.** W1 = cards 1 + 2 (disjoint, parallel). W2 = cards 3 + 4 (3 first — 4 imports it; or one worker takes both in order). W3 = cards 5 + 6 (parallel). W4 = card 7.
Card 6 is **gated on Saeed Q3** — do not dispatch until answered.

---

## Decision: the image is rendered **server-side with `next/og`** (satori), not client-side

Measured in this worktree against `next@16.2.10` (scratch only, `/tmp/satori-rtl-scratch`, nothing committed):

| question | result |
|---|---|
| Persian letter joining (shaping) | ✅ correct with `Vazirmatn-Regular.ttf` / `-Bold.ttf` |
| RTL word order inside a text node | ✅ correct |
| bidi with digits + `:` + `()` + `—` mixed into Persian | ✅ correct |
| Persian digits (`۰-۹`) | ✅ render |
| local PNG logo via `data:` URI | ✅ renders |
| perforated "torn paper" edge | ✅ a flex row of `borderRadius: 50%` divs with negative margin |
| 🔴 **inter-word space dropped between some Persian word pairs** | **reproduced** — see below |
| `direction: 'rtl'` aligning a plain text child | ❌ ignored — align with flex instead |

🔴 **The one real defect, and its fix.** satori silently drops the space between certain Persian
word pairs, gluing them into one word. Reproduced, deterministic:

```
'همراه شما'   → rendered «شماهمراه»   ✗      'زهره شاکری' → «شاکریزهره»   ✗
'علی شکوهی'  → rendered «شکوهی علی»  ✓      'مهدی شریفی' → «شریفی مهدی» ✓
```

It hits **real member names**, so it is not cosmetic. Tested fixes: `U+200F` (RLM) before or
around the word — **does not fix it**; splitting into sibling flex children — works but fights the
layout. **`U+00A0` (NBSP) instead of the plain space — fixes it.** That is why card 1 exists and why
every Persian string in the receipt must go through `fa()`.

**Why server-side and not `html-to-image` (the `apps/mizban` precedent, `toPng` in
`app/dashboard/reports/[eventId]/_components/report-view.tsx:246`):** Saeed's requirement is
«چه با گوشی و چه با کامپیوتر» — the same receipt. `html-to-image` renders through whatever
browser the member happens to hold, so the output differs per device (and mobile Safari's
`foreignObject`+webfont path is the known weak spot); `next/og` renders once on the server and
every device downloads the identical PNG. It also adds **no dependency** — `next/og` ships inside
`next`, which is already pinned `"*"` in `apps/etebar/package.json`, whereas `html-to-image` would
be a new runtime dep on etebar. Verified it survives the production image: Next 16's standalone
`server.js` template does `process.chdir(__dirname)`
(`next/dist/build/utils.js:1085`) and `docker/prod/Dockerfile:199` copies `public` to that same
directory — so `join(process.cwd(), 'public/fonts/...')` resolves in dev **and** in the standalone
container, with no `outputFileTracingIncludes` entry needed.

## Receipt layout spec (cards 1, 4, 5 all reference this — do not restate it in a card)

Vertical mobile receipt, **440 × 760 px at `pixelRatio` 2**, `#f1f5f9` page, white card with
`borderRadius: 14`:

1. cooperative logo, centred — `apps/etebar/public/media/app/logo-typo-350.png`, read from disk and
   inlined as a `data:image/png;base64,…` URI (satori will not fetch a relative URL).
2. green title «پرداخت موفق» (`#16a34a`), bold, ~26px.
3. the amount, bold ~30px, Persian digits + unit (see Saeed Q1 for رial/تومان).
4. label/value rows, `flexDirection: 'row-reverse'` + `justifyContent: 'space-between'`:
   مبلغ · به (نام تعاونی) · متعلق به (نام عضو) · تعداد سهم · تاریخ و ساعت (شمسی) ·
   از کارت (ماسک‌شده، فقط اگر زیبال برگردانده) · شماره پیگیری (`refNumber`) · شناسه تراکنش (`trackId`).
   Label `#64748b` regular, value bold.
5. perforated torn edge: a flex row of ~18 divs, `16×16`, `borderRadius: 8`, page-coloured,
   `marginTop: -8`.
6. brand bar at the bottom: green (`#16a34a`), full width, bottom corners rounded, white text —
   cooperative name + slogan (Saeed Q2).

Branding sources, all already in the repo — **do not invent new ones**:
cooperative name → `getTenantName(organizationId)` in `apps/etebar/lib/organization/tenant-name.ts`
(client: `useTenantName()` in `apps/etebar/hooks/use-tenant-name.ts`) ·
logo → `apps/etebar/public/media/app/logo-typo-350.png` (the same asset the sidebar uses,
`components/layouts/sidebar/sidebar.tsx:17`) · font → `apps/etebar/public/fonts/vazirmatn/ttf/`.

## Security rule (cards 3, 4, 6)

A receipt exists **only** for `status ∈ {PAID, AWAITING_APPROVAL}` and `paymentMethod === 'ZIBAL'`
and `quantity > 0` (the `trackId.endsWith(':fee')` fee row never gets its own receipt — its amount
is folded into the main row). Caller must be **either** the personnel record that owns the
`Share` **or** a role in `IDENTITY_ADMIN_ROLES` (`apps/etebar/lib/identity/settings.ts:7`) scoped by
`getOrgFilter(user)`. Anything else → 404, never 403 (do not confirm a purchase id exists).
National code **never** appears on the receipt; the card number is printed only in the mask Zibal
itself returns.

---

## Questions only Saeed can answer

| # | question | options | recommended default |
|---|---|---|---|
| **Q1** | ریال or تومان on the receipt? Today it is genuinely mixed: `SHARE_UNIT_PRICE_RIAL = 1_000_000` with the comment «۱۰۰ هزار تومان» (`lib/utils/shares.ts:4`), the transaction table header says «مبلغ (ریال)» (`share-purchase-history.tsx`), and `share-plan-card.tsx:181` converts the fee to تومان for display | (a) ریال only · (b) تومان only · (c) تومان big + ریال small underneath | **(c)** — تومان is what a member reads, ریال is what the bank record says; printing both ends the ambiguity instead of picking a side |
| **Q2** | exact text of the slogan in the bottom brand bar | free text | **cooperative name alone, no slogan**, until Saeed supplies one — an invented slogan on a financial receipt is worse than none |
| **Q3** | does the admin panel get a download button too? (card 6) | (a) no · (b) yes, same image · (c) yes, plus an admin-only footnote | **(b)** — the admin already sees every field on the receipt in `pending-approval-table`; a separate admin variant doubles the renderer for no gain |
| **Q4** | show the issuance fee (`feeAmount`, default ۵۰ هزار تومان) as its own line? | (a) hide, show only the total paid · (b) separate line: مبلغ سهام / کارمزد صدور / جمع کل | **(b)** — the member paid both in one Zibal transaction; hiding the fee makes the total look wrong against their bank SMS |
| **Q5** | should an `AWAITING_APPROVAL` receipt say so? The payment succeeded but the shares are not credited until the board approves | (a) identical to PAID · (b) green «پرداخت موفق» + a grey sub-line «در انتظار تأیید تعاونی» | **(b)** — (a) is a receipt that claims more than happened |
| **Q6** | the masked card number is **not stored today** — `verifyZibalPayment` throws away Zibal's `cardNumber` (`apps/etebar/lib/zibal.ts`). Card 2 starts storing it, but **existing purchases will never have it**. What do old receipts show? | (a) omit the row when absent · (b) show «—» | **(a)** — a row with a dash looks like a bug |

**Not a question — already decided, recorded so nobody re-opens it:** the receipt is a PNG, not a
PDF, per Saeed's «خروجی به‌صورت تصویر خوب است»; and it is generated server-side per the measurement
table above.

## Answers — Saeed, 1405/08/12 (ETB-M11) — binding, supersede the defaults above

| # | decision |
|---|---|
| Q1 | **ریال only** (not the recommended (c)) — every amount on the receipt in Persian-digit ریال |
| Q2 | **slogan: «با هم، برای رفاه همکاران»** (Saeed, from the tavonigas site) — brand bar = cooperative name + this slogan, through `fa()` |
| Q3 | **(b)** admin gets the same image — card 6 is unblocked |
| Q4 | **(b)** separate lines: مبلغ سهام / کارمزد صدور / جمع کل |
| Q5 | **(b)** green «پرداخت موفق» + grey sub-line for `AWAITING_APPROVAL` |
| Q6 | default: **(a)** omit the card row when absent |

## Answers — Saeed, 1405/08/12 (ETB-M13) — binding

| # | decision |
|---|---|
| Q7 | **issuance fee comes from settings only** — no numeric default anywhere (`lib/constants/settings.ts`, `lib/utils/shares.ts`). Settings empty ⇒ purchase stops with a clear error; no stale number is ever shown. → card 08 |
| Q8 | **store Zibal's callback `status` + show the member a precise Persian message** (e.g. status 3 ⇒ «پرداخت در صفحه‌ی بانک لغو شد»). → card 09. Not an investigation: Saeed's diagnosis of the 14 status-3 cancellations (3 days up to 1405/08/12) is «مشکل کارت پرداخت‌کننده» — closed, do not pursue. |
| Q9 | **admin gets a receipt button on `PAID` purchases too — icon only, no text label** (tooltip/aria-label is fine). → card 10 |

### Cards added by ETB-M13

| # | paths | agent | status | commit |
|---|---|---|---|---|
| [4b](./cards/04b.md) | `apps/etebar/lib/shares/receipt-image.tsx` · `apps/etebar/scripts/receipt-preview.ts` · `packages/core/og/**` | impl-build | 🟡 | |
| [8](./cards/08.md) | `apps/etebar/lib/constants/settings.ts` · `apps/etebar/lib/utils/shares.ts` · callers of `DEFAULT_SHARE_ISSUANCE_FEE_RIAL` | impl-feature | ⬜ | |
| [9](./cards/09.md) | canonical etebar prisma schema + new migration · `apps/etebar/lib/zibal.ts` · `apps/etebar/app/api/shares/payment-callback/**` · the member-facing payment-result UI | impl-build | ⬜ | |
| [10](./cards/10.md) | `apps/etebar/app/dashboard/shares/_components/shares-table.tsx` + its data query | impl-feature | ⬜ | |
