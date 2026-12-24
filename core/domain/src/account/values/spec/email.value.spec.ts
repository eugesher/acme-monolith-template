import { EmailValue } from '../email.value';

describe('EmailValue', () => {
  describe('create', () => {
    it.each([
      ['a well-formed email', 'eve@example.com', 'eve@example.com'],
      ['a padded email in another case', '  Eve@Example.COM ', 'eve@example.com'],
      ['an email with a quoted name', '"eve adams"@example.com', '"eve adams"@example.com'],
    ])('accepts %s', (_case, raw, address) => {
      const email = EmailValue.create(raw);

      expect(email?.address).toBe(address);
    });

    it('accepts an email of 254 characters and answers null for a longer one', () => {
      const domain = ['d'.repeat(63), 'd'.repeat(63), 'd'.repeat(54), 'example'].join('.');
      const longest = `${'e'.repeat(63)}@${domain}`;

      expect(longest).toHaveLength(254);
      expect(EmailValue.create(longest)?.address).toBe(longest);
      expect(EmailValue.create(`e${longest}`)).toBeNull();
    });

    it.each(['eve', 'eve@', '@example.com', 'eve@example', 'e ve@example.com', ''])(
      'answers null for the malformed email "%s"',
      (raw) => {
        expect(EmailValue.create(raw)).toBeNull();
      },
    );
  });
});
