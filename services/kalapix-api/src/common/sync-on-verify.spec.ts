import { buildSyncOnVerifyJobs, parseSyncOnVerifySiteIds } from './sync-on-verify';

describe('parseSyncOnVerifySiteIds', () => {
  it('returns an empty set for unset/empty env (feature off)', () => {
    expect(parseSyncOnVerifySiteIds(undefined).size).toBe(0);
    expect(parseSyncOnVerifySiteIds('').size).toBe(0);
    expect(parseSyncOnVerifySiteIds(' , ').size).toBe(0);
  });

  it('parses comma-separated positive integers and ignores junk', () => {
    expect([...parseSyncOnVerifySiteIds('1, 3,x,0,-2,2.5,3')]).toEqual([1, 3]);
  });
});

describe('buildSyncOnVerifyJobs', () => {
  const sps = [
    { id: 22, siteId: 1 },
    { id: 90, siteId: 2 },
    { id: 23, siteId: 1 },
  ];

  it('queues one slot-1 sync-product per allow-listed store product with a per-image jobId', () => {
    expect(buildSyncOnVerifyJobs(sps, new Set([1]), 777)).toEqual([
      { name: 'sync-product', data: { siteId: 1, storeProductId: 22, slot: 1 }, opts: { jobId: 'verify-1-22-777' } },
      { name: 'sync-product', data: { siteId: 1, storeProductId: 23, slot: 1 }, opts: { jobId: 'verify-1-23-777' } },
    ]);
  });

  it('queues nothing when no site is allow-listed', () => {
    expect(buildSyncOnVerifyJobs(sps, new Set(), 777)).toEqual([]);
  });
});
