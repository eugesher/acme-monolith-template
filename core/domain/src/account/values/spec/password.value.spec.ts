import { PasswordValue } from '../password.value';

describe('PasswordValue', () => {
  describe('create', () => {
    it.each([
      ['a password of 12 characters', 'p'.repeat(12)],
      ['a password of 256 characters', 'p'.repeat(256)],
      ['a password of 12 characters outside the basic plane', '🔑'.repeat(12)],
      ['a password of 256 characters with a variation selector each', '❤️'.repeat(256)],
      ['a password with spaces around it, untouched', ' correct horse '],
    ])('accepts %s', (_case, text) => {
      const password = PasswordValue.create(text);

      expect(password?.text).toBe(text);
    });

    it.each([
      ['an empty password', ''],
      ['a password of 11 characters', 'p'.repeat(11)],
      ['a password of 257 characters', 'p'.repeat(257)],
      ['a password of 11 characters outside the basic plane', '🔑'.repeat(11)],
      ['a password of 11 characters with a variation selector each', '❤️'.repeat(11)],
    ])('answers null for %s', (_case, text) => {
      expect(PasswordValue.create(text)).toBeNull();
    });
  });
});
