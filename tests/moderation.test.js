import { describe, expect, it } from 'vitest';
import { REPORT_REASONS, toggleBlocked, validPlayerId, validReason, withoutBlocked } from '../src/features/online/moderation-rules.js';

const A = '11111111-2222-3333-4444-555555555555';
const B = 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee';

describe('report / block rules', () => {
  it('accepts only well-formed player ids', () => {
    expect(validPlayerId(A)).toBe(true);
    for (const bad of ['', 'abc', A + 'x', '"><img src=x>', null, 42]) expect(validPlayerId(bad)).toBe(false);
  });

  it('knows the report reasons', () => {
    expect(REPORT_REASONS.length).toBeGreaterThan(1);
    expect(validReason('pseudo')).toBe(true);
    expect(validReason('drop table')).toBe(false);
  });

  it('blocks and unblocks, ignoring bad ids', () => {
    let l = toggleBlocked(undefined, A);
    expect(l).toEqual([A]);
    l = toggleBlocked(l, B);
    expect(l).toEqual([B, A]);
    expect(toggleBlocked(l, 'nope')).toEqual([B, A]);
    expect(toggleBlocked(l, A)).toEqual([B]);
    expect(toggleBlocked(['junk', A], B)).toEqual([B, A]);
  });

  it('hides rows of blocked players', () => {
    const rows = [{ s: A }, { s: B }];
    expect(withoutBlocked(rows, [A], (r) => r.s)).toEqual([{ s: B }]);
    expect(withoutBlocked(null, [A], (r) => r.s)).toEqual([]);
  });
});
