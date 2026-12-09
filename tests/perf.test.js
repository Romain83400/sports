import { describe, expect, it } from 'vitest';
import { liteMode, tooSlow, weakDevice } from '../src/features/perf/perf-rules.js';

describe('automatic light mode', () => {
  it('waits for enough frames before deciding', () => {
    expect(tooSlow(Array(10).fill(80))).toBe(false);
  });

  it('spots a device that cannot keep 25 frames per second', () => {
    expect(tooSlow(Array(60).fill(55))).toBe(true);
    expect(tooSlow(Array(60).fill(17))).toBe(false);
    // quelques saccades isolées ne suffisent pas…
    expect(tooSlow([...Array(50).fill(17), ...Array(10).fill(80)])).toBe(false);
    // …mais des images rapides entre de longs blocages, si
    expect(tooSlow([...Array(45).fill(16), ...Array(15).fill(300)])).toBe(true);
  });

  it('ignores pauses longer than a second (hidden tab)', () => {
    expect(tooSlow([...Array(45).fill(16), ...Array(40).fill(5000)])).toBe(false);
  });

  it('treats only clearly weak devices as weak, and unknown values as fine', () => {
    expect(weakDevice({ deviceMemory: 1 })).toBe(true);
    expect(weakDevice({ hardwareConcurrency: 2 })).toBe(true);
    expect(weakDevice({ deviceMemory: 4, hardwareConcurrency: 8 })).toBe(false);
    expect(weakDevice({})).toBe(false);
  });

  it("follows the player's choice and the system setting", () => {
    expect(liteMode({})).toBe(false);
    expect(liteMode({ reduceFx: true })).toBe(true);
    expect(liteMode({ reducedMotion: true })).toBe(true);
    expect(liteMode({ measuredSlow: true })).toBe(true);
  });
});
