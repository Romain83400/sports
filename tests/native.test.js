import { describe, expect, it } from 'vitest';
import { hapticFor, reminderOn } from '../src/features/native/native-rules.js';
import { isNative } from '../src/app/platform.js';

describe('store app', () => {
  it('maps vibration patterns to haptic strength', () => {
    expect(hapticFor(12)).toBe('Light');
    expect(hapticFor(30)).toBe('Medium');
    expect(hapticFor(40)).toBe('Heavy');
    expect(hapticFor([20, 40, 30])).toBe('Heavy');
    expect(hapticFor([25])).toBe('Medium');
    expect(hapticFor(undefined)).toBe('Light');
  });

  it('daily reminder is on unless switched off', () => {
    expect(reminderOn({ settings: {} })).toBe(true);
    expect(reminderOn({ settings: { reminder: false } })).toBe(false);
    expect(reminderOn(null)).toBe(false);
  });

  it('is not the app in a browser', () => {
    expect(isNative()).toBe(false);
    window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'android' };
    expect(isNative()).toBe(true);
    delete window.Capacitor;
  });
});
