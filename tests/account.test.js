import { describe, expect, it } from 'vitest';
import { authError, checkEmail, checkPassword, checkSignup, deleteConfirmed } from '../src/features/online/account-rules.js';

const ok = { pseudo: 'Champion_42', email: 'joueur@exemple.fr', password: 'motdepasse1', age: true, terms: true };

describe('sign-up form rules', () => {
  it('accepts a complete form', () => {
    expect(checkSignup(ok)).toBe('');
  });

  it('rejects bad pseudos', () => {
    for (const pseudo of ['ab', 'a'.repeat(21), 'avec espace', '<script>', 'été']) expect(checkSignup({ ...ok, pseudo })).toMatch(/Pseudo/);
  });

  it('checks e-mail and password', () => {
    expect(checkEmail('pas-un-mail')).not.toBe('');
    expect(checkEmail(' a@b.fr ')).toBe('');
    expect(checkPassword('court1')).toMatch(/8 caractères/);
    expect(checkPassword('seulementdeslettres')).toMatch(/chiffre/);
    expect(checkPassword('12345678')).toMatch(/lettre/);
    expect(checkPassword('abcd1234')).toBe('');
  });

  it('requires both boxes and, when enabled, the anti-robot check', () => {
    expect(checkSignup({ ...ok, age: false })).toMatch(/15 ans/);
    expect(checkSignup({ ...ok, terms: false })).toMatch(/conditions/);
    expect(checkSignup({ ...ok, captchaNeeded: true })).toMatch(/anti-robot/);
    expect(checkSignup({ ...ok, captchaNeeded: true, captcha: 'jeton' })).toBe('');
  });
});

describe('Supabase errors in French', () => {
  it('translates known messages and keeps the others', () => {
    expect(authError('Invalid login credentials')).toMatch(/incorrect/);
    expect(authError('Email not confirmed')).toMatch(/Confirme/);
    expect(authError('User already registered')).toMatch(/existe déjà/);
    expect(authError('captcha protection: request disallowed')).toMatch(/anti-robot/);
    expect(authError('Failed to fetch')).toMatch(/injoignable/);
    expect(authError('Autre chose')).toBe('Autre chose');
  });
});

describe('delete account confirmation', () => {
  it('unlocks only when the pseudo is typed', () => {
    expect(deleteConfirmed('', 'Champion_42')).toBe(false);
    expect(deleteConfirmed('champion', 'Champion_42')).toBe(false);
    expect(deleteConfirmed(' champion_42 ', 'Champion_42')).toBe(true);
    expect(deleteConfirmed('x', '')).toBe(false);
  });
});
