import { RestockQuantityValue } from '../restock-quantity.value';

describe('RestockQuantityValue', () => {
  describe('create', () => {
    it.each([1, 5, 100_000])('accepts %d units', (units) => {
      const quantity = RestockQuantityValue.create(units);

      expect(quantity?.units).toBe(units);
    });

    it.each([
      ['zero', 0],
      ['a negative quantity', -1],
      ['a fraction', 2.5],
      ['more than 100000', 100_001],
    ])('answers null for %s', (_case, units) => {
      expect(RestockQuantityValue.create(units)).toBeNull();
    });
  });
});
