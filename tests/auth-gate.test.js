import { describe, expect, it } from 'vitest';
import { chooseSave, countCards, needsAuth } from '../src/features/auth-gate/session-rules.js';

const save = (n) => ({ coll: Object.fromEntries(Array.from({ length: n }, (_, i) => ['c' + i, { n: 1 }])) });
const cloud = (n) => ({ data: save(n), updated_at: '2026-12-08T10:00:00Z' });

describe('sign-in gate', () => {
  it('requires an account to play', () => {
    expect(needsAuth({ logged: false })).toBe(true);
    expect(needsAuth({ logged: true })).toBe(false);
    expect(needsAuth({ logged: false, guest: true })).toBe(false);
  });

  it('counts owned cards only', () => {
    expect(countCards({ coll: { a: { n: 2 }, b: { n: 0 } } })).toBe(1);
    expect(countCards(null)).toBe(0);
  });
});

describe('save kept at sign-in', () => {
  it('ties a save made without an account to a new account', () => {
    expect(chooseSave({ local: save(30), localOwner: '', uid: 'me', cloud: null })).toBe('push');
    expect(chooseSave({ local: save(30), localOwner: '', uid: 'me', cloud: cloud(0) })).toBe('push');
  });

  it('takes the account save on a fresh device', () => {
    expect(chooseSave({ local: save(0), localOwner: '', uid: 'me', cloud: cloud(50) })).toBe('cloud');
  });

  it('asks when both the device (no account) and the account have progress', () => {
    expect(chooseSave({ local: save(10), localOwner: '', uid: 'me', cloud: cloud(50) })).toBe('ask');
  });

  it("never sends another account's save", () => {
    expect(chooseSave({ local: save(80), localOwner: 'other', uid: 'me', cloud: cloud(5) })).toBe('cloud');
    expect(chooseSave({ local: save(80), localOwner: 'other', uid: 'me', cloud: null })).toBe('fresh');
  });

  it('keeps syncing the same account', () => {
    expect(chooseSave({ local: save(40), localOwner: 'me', uid: 'me', cloud: cloud(40) })).toBe('push');
    expect(chooseSave({ local: save(10), localOwner: 'me', uid: 'me', cloud: cloud(40) })).toBe('ask');
  });
});
