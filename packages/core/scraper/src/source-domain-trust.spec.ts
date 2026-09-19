import {
  nextTrustTier,
  dispositionForTier,
  TRUST_UPGRADE_MIN_APPROVALS,
  TRUST_UPGRADE_MAX_REJECT_RATE,
  TRUST_DOWNGRADE_TO_PROBATION_REJECT_RATE,
  TRUST_DOWNGRADE_TO_BLOCKED_REJECT_RATE,
  domainOfUrl,
  matchRegistryDomain,
} from './source-domain-trust';

describe('nextTrustTier', () => {
  it('keeps a fresh probation domain with no stats in probation', () => {
    expect(nextTrustTier('probation', { approved: 0, rejected: 0 })).toBe('probation');
  });

  it('does not divide by zero when approved=rejected=0', () => {
    expect(() => nextTrustTier('trusted', { approved: 0, rejected: 0 })).not.toThrow();
    expect(nextTrustTier('trusted', { approved: 0, rejected: 0 })).toBe('trusted');
    expect(nextTrustTier('probation', { approved: 0, rejected: 0 })).toBe('probation');
  });

  it('upgrades probation to trusted once the approval floor and reject-rate ceiling are both met', () => {
    expect(
      nextTrustTier('probation', { approved: TRUST_UPGRADE_MIN_APPROVALS, rejected: 0 }),
    ).toBe('trusted');
  });

  it('does not upgrade below the minimum approval count even with zero rejections', () => {
    expect(
      nextTrustTier('probation', { approved: TRUST_UPGRADE_MIN_APPROVALS - 1, rejected: 0 }),
    ).toBe('probation');
  });

  it('does not upgrade when the reject rate is not strictly below the ceiling', () => {
    // 20 approved / 20 rejected -> total 40 rejected/(40)=0.5, way above ceiling too
    // pick a boundary case: reject rate exactly at the ceiling should NOT upgrade
    const approved = 19;
    const rejected = 1; // rate = 1/20 = 0.05, equal to TRUST_UPGRADE_MAX_REJECT_RATE
    expect(rejected / (approved + rejected)).toBe(TRUST_UPGRADE_MAX_REJECT_RATE);
    expect(nextTrustTier('probation', { approved, rejected })).toBe('probation');
  });

  it('upgrades when the reject rate is just below the ceiling', () => {
    const approved = 20;
    const rejected = 1; // rate = 1/21 ≈ 0.0476 < 0.05
    expect(nextTrustTier('probation', { approved, rejected })).toBe('trusted');
  });

  it('keeps trusted domains trusted while the reject rate stays at or below the downgrade threshold', () => {
    const approved = 80;
    const rejected = 20; // rate = 0.2, equal to threshold, not "exceeding" it
    expect(rejected / (approved + rejected)).toBe(TRUST_DOWNGRADE_TO_PROBATION_REJECT_RATE);
    expect(nextTrustTier('trusted', { approved, rejected })).toBe('trusted');
  });

  it('downgrades trusted to probation once the reject rate exceeds 20%', () => {
    const approved = 78;
    const rejected = 22; // rate = 0.22 > 0.2
    expect(nextTrustTier('trusted', { approved, rejected })).toBe('probation');
  });

  it('downgrades straight to blocked once the reject rate exceeds 50%, even from trusted', () => {
    const approved = 40;
    const rejected = 61; // rate ≈ 0.604 > 0.5
    expect(nextTrustTier('trusted', { approved, rejected })).toBe('blocked');
  });

  it('sends a probation domain straight to blocked if it racks up a majority reject rate', () => {
    const approved = 2;
    const rejected = 8; // rate = 0.8 > 0.5
    expect(nextTrustTier('probation', { approved, rejected })).toBe('blocked');
  });

  it('never promotes a blocked domain back out automatically', () => {
    expect(nextTrustTier('blocked', { approved: 1000, rejected: 0 })).toBe('blocked');
  });

  it('keeps the exact 50% reject rate boundary from blocking (must strictly exceed)', () => {
    const approved = 50;
    const rejected = 50; // rate = 0.5, equal to threshold
    expect(rejected / (approved + rejected)).toBe(TRUST_DOWNGRADE_TO_BLOCKED_REJECT_RATE);
    expect(nextTrustTier('trusted', { approved, rejected })).toBe('probation');
  });
});

describe('dispositionForTier', () => {
  it('maps blocked to skip, probation to candidate, trusted to auto_approve', () => {
    expect(dispositionForTier('blocked')).toBe('skip');
    expect(dispositionForTier('probation')).toBe('candidate');
    expect(dispositionForTier('trusted')).toBe('auto_approve');
  });
});

describe('domainOfUrl', () => {
  it('lowercases the host and drops path, port and query', () => {
    expect(domainOfUrl('https://WeCoBox.com:443/wp-content/a.jpg?x=1')).toBe('wecobox.com');
  });

  it('returns null for anything that is not a url', () => {
    expect(domainOfUrl('')).toBeNull();
    expect(domainOfUrl('not a url')).toBeNull();
    expect(domainOfUrl('/relative/a.jpg')).toBeNull();
  });
});

describe('matchRegistryDomain', () => {
  const registry = ['wecobox.com', 'pardismarkets.ir', 'www.martestan.com'];

  it('matches regardless of which side carries the www prefix', () => {
    expect(matchRegistryDomain('https://www.wecobox.com/i/a.jpg', registry)).toBe('wecobox.com');
    expect(matchRegistryDomain('https://martestan.com/i/a.jpg', registry)).toBe('www.martestan.com');
  });

  it('returns the registry spelling, not the url spelling, so the caller can update the right row', () => {
    expect(matchRegistryDomain('https://martestan.com/i/a.jpg', registry)).toBe('www.martestan.com');
  });

  it('treats a subdomain as belonging to the registered domain', () => {
    expect(matchRegistryDomain('https://cdn.wecobox.com/i/a.jpg', registry)).toBe('wecobox.com');
  });

  it('does not match a lookalike domain that merely ends with the same letters', () => {
    expect(matchRegistryDomain('https://notwecobox.com/i/a.jpg', registry)).toBeNull();
    expect(matchRegistryDomain('https://wecobox.com.evil.ir/i/a.jpg', registry)).toBeNull();
  });

  it('returns null when the url is unusable or the registry is empty', () => {
    expect(matchRegistryDomain('nonsense', registry)).toBeNull();
    expect(matchRegistryDomain('https://wecobox.com/i/a.jpg', [])).toBeNull();
  });
});
