# Card 23, row 2 -- independent re-verify (fixture 19e, commit 73957bb7)

Login: admin@phase19.verify.local via /api/auth/callback/password (field `identifier`, not `email`) -- session confirmed, org A (0c8cb922-...).

GET /api/inventory/valuation?asOf=2026-10-28 (org A):
- uncostedProductCount: 1
- negativeQtyProductCount: 3
- Uncosted line: {"productId":"5ab7f1ef-adbb-41fb-9dad-eb349aa70029","qty":12,"unitCost":null,"value":0} -- matches VERIFY_ENV figure block exactly. unitCost is JSON null, not 0; not folded into average. PASS.
- Negative-qty lines, all value 0:
  - 1e766034-...-57b8 (VF19A-00003) qty=-40 unitCost=8000 value=0
  - 53c3805b-...-9afbe0 (VF19A-00002) qty=-30 unitCost=8000 value=0
  - e068dde6-...-f5f9 (VF19A-00005) qty=-7 unitCost=8000 value=0
  3 lines = negativeQtyProductCount=3. PASS.

psql (docker exec atlas-postgres-dev, bazaar_phase19_verify), StockMove for productId 5ab7f1ef-adbb-41fb-9dad-eb349aa70029:
  1 row: type=RETURN qty=12 unitCost=<empty> is_null=t (unitCost IS NULL = true).
  Confirmed the DB column is truly NULL, not 0. PASS.

Other org-A lines unaffected by the 19e product (compared to figure block):
  VF19A-00001 (e220b0e2-...) unitCost=11333 value=532651 -- identical to the printed average figure in VERIFY_ENV's weighted-average block.
  VF19A-00006 (21db6b87-...) unitCost=6000 value=90000
  VF19A-00004 (2e5785c5-...) unitCost=10429 value=730030
  No other line's unitCost diverges from the figure block. PASS.

## Row 2 verdict: CONFIRMED / PASS

All sub-claims hold: null-cost product correctly excluded from averaging, counted once in uncostedProductCount, value 0; negative-qty products counted (3) with value 0; DB-level NULL (not 0) confirmed via psql; no collateral change to other org-A unitCosts.

bazaar_phase17_verify and bazaar_phase21_verify were NOT connected to during this check; only bazaar_phase19_verify (via docker exec atlas-postgres-dev) and localhost:4107 were touched. :4105/:4106 were not started, stopped, or queried.
