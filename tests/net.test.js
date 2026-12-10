import { describe, expect, it } from 'vitest';
import { backoff, shouldRetry } from '../src/features/online/net-rules.js';
import { chunkError, quietError } from '../src/app/error-rules.js';

describe('network retries', () => {
  it('retries a read after a network failure, a timeout or a server error', () => {
    expect(shouldRetry({ method: 'GET', attempt: 0, status: 0 })).toBe(true);
    expect(shouldRetry({ attempt: 0, status: 503 })).toBe(true);
  });

  it('never sends a write twice (purchase, sale, trade, save)', () => {
    for (const method of ['POST', 'PATCH', 'DELETE', 'post']) expect(shouldRetry({ method, attempt: 0, status: 0 })).toBe(false);
  });

  it('does not retry a refusal, when offline, when asked not to, or more than twice', () => {
    expect(shouldRetry({ attempt: 0, status: 404 })).toBe(false);
    expect(shouldRetry({ attempt: 0, status: 0, online: false })).toBe(false);
    expect(shouldRetry({ attempt: 0, status: 0, noRetry: true })).toBe(false);
    expect(shouldRetry({ attempt: 1, status: 0 })).toBe(true);
    expect(shouldRetry({ attempt: 2, status: 0 })).toBe(false);
  });

  it('waits longer before each new try', () => {
    expect(backoff(0)).toBe(400);
    expect(backoff(1)).toBe(1200);
  });
});

describe('global error messages', () => {
  it('stays quiet for network failures and known browser noise', () => {
    for (const m of [
      'Serveur injoignable. Vérifie ta connexion internet.',
      'Serveur injoignable : il ne répond pas. Réessaie dans un instant.',
      'Failed to fetch',
      'AbortError: The operation was aborted.',
      'ResizeObserver loop completed with undelivered notifications.',
      'Script error.',
      '',
    ])
      expect(quietError(m)).toBe(true);
  });

  it('reports real bugs', () => {
    expect(quietError("TypeError: Cannot read properties of null (reading 'className')")).toBe(false);
  });
});

describe('new version published during a game', () => {
  it('recognises a file of the old version that no longer loads', () => {
    expect(chunkError('Failed to fetch dynamically imported module: https://x.test/assets/a.js')).toBe(true);
    expect(chunkError('Importing a module script failed.')).toBe(true);
    expect(chunkError("TypeError: Cannot read properties of null (reading 'x')")).toBe(false);
    expect(quietError('Failed to fetch dynamically imported module: x')).toBe(true); // jamais le message générique
  });
});
