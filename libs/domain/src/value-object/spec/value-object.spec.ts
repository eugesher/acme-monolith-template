import { ValueObject } from '../value-object';

class MoneyValue extends ValueObject<{ amount: number; currency: string }> {
  public get isFrozen(): boolean {
    return Object.isFrozen(this.props);
  }

  constructor(amount: number, currency: string) {
    super({ amount, currency });
  }
}

describe('ValueObject', () => {
  it('freezes its props', () => {
    const money = new MoneyValue(10, 'USD');

    expect(money.isFrozen).toBe(true);
  });

  describe('equals', () => {
    it('is true for another object with the same props', () => {
      const money = new MoneyValue(10, 'USD');

      expect(money.equals(new MoneyValue(10, 'USD'))).toBe(true);
    });

    it.each([
      ['amount', new MoneyValue(11, 'USD')],
      ['currency', new MoneyValue(10, 'EUR')],
    ])('is false when the %s differs', (_prop, other) => {
      const money = new MoneyValue(10, 'USD');

      expect(money.equals(other)).toBe(false);
    });
  });
});
