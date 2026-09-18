export type CandidateRow = { barcode: string; name: string };

/**
 * Rows that should attempt the direct-source (stage 1) lookup —
 * `autoApproveFromIranianSites` — before falling through to the queued
 * `fetch-barcode` stage. Origin-agnostic by design (see docs/kalapix/
 * IMAGE_COVERAGE_STRATEGY.md §3): `searchWcStoreApi` matches on exact `sku`
 * and is inherently origin-blind, so there is no barcode-prefix condition
 * here — a `startsWith('626')` gate used to skip this stage entirely for
 * non-Iranian barcodes, routing them straight to the ~8.8%-precision
 * google queue instead. `force` mode still skips stage 1 entirely (Python
 * parity — "همه منابع دیگر").
 */
export function selectStage1Candidates(rows: CandidateRow[], force: boolean): CandidateRow[] {
  return force ? [] : rows;
}
