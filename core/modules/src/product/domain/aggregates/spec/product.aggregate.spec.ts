import { ProductStatusEnum } from '@acme-core/domain/product';

import { ProductAggregate } from '../product.aggregate';
import type { IProductReconstitute } from '../../types';

describe('ProductAggregate', () => {
  let record: IProductReconstitute;

  beforeEach(() => {
    record = {
      id: '12',
      sku: 'SKU-0001',
      name: 'Lamp',
      status: ProductStatusEnum.ACTIVE,
      version: 3,
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
      updatedAt: new Date('2026-01-02T00:00:00.000Z'),
    };
  });

  describe('initCandidate', () => {
    it('answers a draft with the trimmed name', () => {
      const candidate = ProductAggregate.initCandidate({ sku: 'SKU-0001', name: '  Lamp ' });

      expect(candidate).toEqual({ sku: 'SKU-0001', name: 'Lamp', status: 'draft' });
    });

    it('refuses a malformed sku with PRODUCT_SKU_INVALID', () => {
      expect(() => ProductAggregate.initCandidate({ sku: 'sku', name: 'Lamp' })).toThrow(
        expect.objectContaining({
          code: 'PRODUCT_SKU_INVALID',
          message:
            'Product.sku must be 3 to 64 uppercase letters, digits and dashes, starting with a letter or a digit',
        }) as Error,
      );
    });

    it('refuses a blank name with PRODUCT_NAME_INVALID', () => {
      expect(() => ProductAggregate.initCandidate({ sku: 'SKU-0001', name: ' ' })).toThrow(
        expect.objectContaining({
          code: 'PRODUCT_NAME_INVALID',
          message: 'Product.name must be a non-empty string of at most 255 characters',
        }) as Error,
      );
    });
  });

  describe('reconstitute', () => {
    it('answers the product as it was stored', () => {
      const product = ProductAggregate.reconstitute(record);

      expect(product.toSnapshot()).toEqual({
        id: '12',
        sku: 'SKU-0001',
        name: 'Lamp',
        status: 'active',
        version: 3,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-02T00:00:00.000Z',
      });
    });

    it.each([0, -1, 1.5])('refuses the version %d with PRODUCT_VERSION_INVALID', (version) => {
      expect(() => ProductAggregate.reconstitute({ ...record, version })).toThrow(
        expect.objectContaining({
          code: 'PRODUCT_VERSION_INVALID',
          message: `Product.version must be a positive integer, got ${version}`,
        }) as Error,
      );
    });

    it.each([
      ['sku', { sku: 'sku' }],
      ['name', { name: ' ' }],
      ['status', { status: 'Active' as never }],
    ])('refuses a stored %s the rules refuse with a fault of the server', (field, change) => {
      const reconstitute = () => ProductAggregate.reconstitute({ ...record, ...change });

      expect(reconstitute).toThrow(`Product 12 is stored with an invalid ${field}`);
      expect(reconstitute).not.toThrow(
        expect.objectContaining({ code: expect.any(String) as string }) as Error,
      );
    });
  });

  describe('isOnSale', () => {
    it.each([
      [ProductStatusEnum.DRAFT, false],
      [ProductStatusEnum.ACTIVE, true],
      [ProductStatusEnum.ARCHIVED, false],
    ])('for a product in status %s is %s', (status, isOnSale) => {
      const product = ProductAggregate.reconstitute({ ...record, status });

      expect(product.isOnSale).toBe(isOnSale);
    });
  });

  describe('update', () => {
    it('renames the product and keeps the version as it was read', () => {
      const product = ProductAggregate.reconstitute(record);

      expect(product.update({ name: ' Desk lamp ' })).toBe(true);
      expect(product.toSnapshot()).toMatchObject({ name: 'Desk lamp', version: 3 });
    });

    it.each([
      ['an absent name', undefined],
      ['the same name', 'Lamp'],
      ['the same name with spaces around it', ' Lamp '],
    ])('changes nothing for %s', (_case, name) => {
      const product = ProductAggregate.reconstitute(record);

      expect(product.update({ name })).toBe(false);
      expect(product.toSnapshot().name).toBe('Lamp');
    });

    it('refuses a blank name with PRODUCT_NAME_INVALID and keeps the name', () => {
      const product = ProductAggregate.reconstitute(record);

      expect(() => product.update({ name: ' ' })).toThrow(
        expect.objectContaining({ code: 'PRODUCT_NAME_INVALID' }) as Error,
      );
      expect(product.toSnapshot().name).toBe('Lamp');
    });
  });

  describe('publish', () => {
    it.each([ProductStatusEnum.DRAFT, ProductStatusEnum.ARCHIVED])(
      'puts a product in status %s on sale when it is in stock',
      (status) => {
        const product = ProductAggregate.reconstitute({ ...record, status });

        expect(product.publish(true)).toBe(true);
        expect(product.toSnapshot().status).toBe('active');
      },
    );

    it('changes nothing for a product on sale, in stock or not', () => {
      const product = ProductAggregate.reconstitute(record);

      expect(product.publish(true)).toBe(false);
      expect(product.publish(false)).toBe(false);
    });

    it.each([ProductStatusEnum.DRAFT, ProductStatusEnum.ARCHIVED])(
      'refuses a product in status %s out of stock with PRODUCT_OUT_OF_STOCK and keeps its status',
      (status) => {
        const product = ProductAggregate.reconstitute({ ...record, status });

        expect(() => product.publish(false)).toThrow(
          expect.objectContaining({
            code: 'PRODUCT_OUT_OF_STOCK',
            message: 'Product 12 has no stock, restock it before publishing',
          }) as Error,
        );
        expect(product.toSnapshot().status).toBe(status);
      },
    );
  });

  describe('archive', () => {
    it.each([ProductStatusEnum.DRAFT, ProductStatusEnum.ACTIVE])(
      'archives a product in status %s',
      (status) => {
        const product = ProductAggregate.reconstitute({ ...record, status });

        expect(product.archive()).toBe(true);
        expect(product.toSnapshot().status).toBe('archived');
      },
    );

    it('changes nothing for an archived product', () => {
      const product = ProductAggregate.reconstitute({
        ...record,
        status: ProductStatusEnum.ARCHIVED,
      });

      expect(product.archive()).toBe(false);
    });
  });

  describe('archiveSoldOut', () => {
    it.each([
      [ProductStatusEnum.ACTIVE, false, true, 'archived'],
      [ProductStatusEnum.ACTIVE, true, false, 'active'],
      [ProductStatusEnum.DRAFT, false, false, 'draft'],
      [ProductStatusEnum.ARCHIVED, false, false, 'archived'],
    ])(
      'for a product in status %s with isInStock %s answers %s and leaves it %s',
      (status, isInStock, isChanged, statusAfter) => {
        const product = ProductAggregate.reconstitute({ ...record, status });

        expect(product.archiveSoldOut(isInStock)).toBe(isChanged);
        expect(product.toSnapshot().status).toBe(statusAfter);
      },
    );
  });
});
