import { SkuValue } from '../sku.value';

describe('SkuValue', () => {
  describe('create', () => {
    it.each([
      ['a sku of three characters', 'ABC'],
      ['a sku that starts with a digit', '1-AB'],
      ['a sku of 64 characters', `A${'B'.repeat(63)}`],
    ])('accepts %s', (_case, code) => {
      const sku = SkuValue.create(code);

      expect(sku?.code).toBe(code);
    });

    it.each([
      ['a lowercase sku', 'sku-1001'],
      ['a sku of two characters', 'AB'],
      ['a sku of 65 characters', `A${'B'.repeat(64)}`],
      ['a sku that starts with a dash', '-SKU'],
      ['a padded sku', ' SKU-1001'],
      ['an empty sku', ''],
    ])('answers null for %s', (_case, code) => {
      expect(SkuValue.create(code)).toBeNull();
    });
  });
});
