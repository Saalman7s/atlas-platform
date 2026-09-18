import { selectStage1Candidates, type CandidateRow } from './image-fetch-site-core';

const MIXED_ORIGIN_ROWS: CandidateRow[] = [
  { barcode: '6260360014114', name: 'iranian wecobox' },
  { barcode: '4006381333931', name: 'german' },
  { barcode: '6901234567892', name: 'chinese' },
  { barcode: '8410000000006', name: 'spanish' },
  { barcode: '5012345678900', name: 'british' },
  { barcode: '12345', name: 'short internal code' },
  { barcode: '', name: 'empty barcode' },
];

describe('selectStage1Candidates', () => {
  it('attempts every row regardless of barcode prefix — no origin filtering', () => {
    expect(selectStage1Candidates(MIXED_ORIGIN_ROWS, false)).toEqual(MIXED_ORIGIN_ROWS);
  });

  it('does not single out 626-prefixed (Iranian) barcodes for special treatment', () => {
    const result = selectStage1Candidates(MIXED_ORIGIN_ROWS, false);
    const nonIranian = MIXED_ORIGIN_ROWS.filter((r) => !r.barcode.startsWith('626'));
    for (const row of nonIranian) {
      expect(result).toContainEqual(row);
    }
  });

  it('skips stage 1 entirely in force mode, for every origin', () => {
    expect(selectStage1Candidates(MIXED_ORIGIN_ROWS, true)).toEqual([]);
  });

  it('returns an empty array unchanged', () => {
    expect(selectStage1Candidates([], false)).toEqual([]);
    expect(selectStage1Candidates([], true)).toEqual([]);
  });
});
