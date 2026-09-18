import { nextSyncStatusForNewImage } from './enqueue-sync';

describe('nextSyncStatusForNewImage', () => {
  it('reactivates a previously-synced row as outdated (uploaded/has_image)', () => {
    expect(nextSyncStatusForNewImage('uploaded')).toBe('outdated');
    expect(nextSyncStatusForNewImage('has_image')).toBe('outdated');
  });

  it("reactivates 'no_image' as pending, not outdated — it was never actually synced", () => {
    expect(nextSyncStatusForNewImage('no_image')).toBe('pending');
  });

  it('reactivates other non-stale statuses (failed/timeout/not_in_wc) as pending', () => {
    expect(nextSyncStatusForNewImage('failed')).toBe('pending');
    expect(nextSyncStatusForNewImage('timeout')).toBe('pending');
    expect(nextSyncStatusForNewImage('not_in_wc')).toBe('pending');
  });
});
