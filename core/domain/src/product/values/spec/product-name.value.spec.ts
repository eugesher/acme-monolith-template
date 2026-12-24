import { ProductNameValue } from '../product-name.value';

describe('ProductNameValue', () => {
  describe('create', () => {
    it.each([
      ['a name of one character', 'L', 'L'],
      ['a padded name without its spaces', '  Desk lamp ', 'Desk lamp'],
      ['a name of 255 characters', 'n'.repeat(255), 'n'.repeat(255)],
      ['a name of 255 characters outside the basic plane', '💡'.repeat(255), '💡'.repeat(255)],
    ])('accepts %s', (_case, raw, text) => {
      const name = ProductNameValue.create(raw);

      expect(name?.text).toBe(text);
    });

    it.each([
      ['an empty name', ''],
      ['a blank name', '   '],
      ['a name of 256 characters', 'n'.repeat(256)],
    ])('answers null for %s', (_case, raw) => {
      expect(ProductNameValue.create(raw)).toBeNull();
    });
  });
});
