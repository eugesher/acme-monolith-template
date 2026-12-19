import { ProductVersionMismatchException } from '../product-version-mismatch.exception';

describe('ProductVersionMismatchException', () => {
  it('names the product and the current version by default, not the If-Match value', () => {
    const exception = new ProductVersionMismatchException('7', 4);

    expect(exception.code).toBe('VERSION_MISMATCH');
    expect(exception.message).toBe(
      'Product 7: the If-Match version does not match the current version 4',
    );
    expect(exception.details).toEqual({ currentVersion: 4 });
  });

  it('keeps the message the caller passes', () => {
    const exception = new ProductVersionMismatchException('7', 4, 'Product 7 changed');

    expect(exception.message).toBe('Product 7 changed');
    expect(exception.details).toEqual({ currentVersion: 4 });
  });
});
