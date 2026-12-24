import { CatalogGetProductsCase } from '../catalog-get-products.case';
import type { ICatalogCachePort, ICatalogReadRepositoryPort } from '../../../outbound';

describe('CatalogGetProductsCase', () => {
  let readRepository: jest.Mocked<ICatalogReadRepositoryPort>;
  let cache: jest.Mocked<ICatalogCachePort>;
  let getProductsCase: CatalogGetProductsCase;

  beforeEach(() => {
    readRepository = { list: jest.fn() };
    cache = { read: jest.fn() };
    cache.read.mockImplementation((query) => query.compute());
    getProductsCase = new CatalogGetProductsCase(readRepository, cache);
  });

  describe('execute', () => {
    it('reads the page window of the query through the cache', async () => {
      readRepository.list.mockResolvedValue([[], 0]);

      await getProductsCase.execute({ page: 2, limit: 10 });

      const [query] = cache.read.mock.calls[0] as [{ page: number; limit: number }];

      expect(cache.read).toHaveBeenCalledTimes(1);
      expect(query.page).toBe(2);
      expect(query.limit).toBe(10);
    });

    it('computes a miss with the repository page of the same window', async () => {
      readRepository.list.mockResolvedValue([[], 0]);

      await getProductsCase.execute({ page: 2, limit: 10 });

      expect(readRepository.list).toHaveBeenCalledWith({ limit: 10, offset: 10 });
    });

    it('builds the page of a miss from the repository rows and their total', async () => {
      readRepository.list.mockResolvedValue([[{ id: '12', sku: 'SKU-0001', name: 'Lamp' }], 21]);

      const page = await getProductsCase.execute({ page: 2, limit: 10 });

      expect(page).toEqual({
        page: 2,
        limit: 10,
        count: 1,
        pageCount: 3,
        total: 21,
        data: [{ id: '12', sku: 'SKU-0001', name: 'Lamp' }],
      });
    });

    it('asks for the first page of 20 when the query has no window', async () => {
      readRepository.list.mockResolvedValue([[], 0]);

      await getProductsCase.execute({ page: undefined, limit: undefined });

      expect(readRepository.list).toHaveBeenCalledWith({ limit: 20, offset: 0 });
    });

    it('caps the limit at 100', async () => {
      readRepository.list.mockResolvedValue([[], 0]);

      await getProductsCase.execute({ page: 1, limit: 500 });

      expect(readRepository.list).toHaveBeenCalledWith({ limit: 100, offset: 0 });
    });

    it('answers a cached page without asking the repository', async () => {
      cache.read.mockResolvedValue({
        page: 1,
        limit: 20,
        count: 1,
        pageCount: 1,
        total: 1,
        data: [{ id: '12', sku: 'SKU-0001', name: 'Lamp' }],
      });

      const page = await getProductsCase.execute({ page: undefined, limit: undefined });

      expect(page).toEqual({
        page: 1,
        limit: 20,
        count: 1,
        pageCount: 1,
        total: 1,
        data: [{ id: '12', sku: 'SKU-0001', name: 'Lamp' }],
      });
      expect(readRepository.list).not.toHaveBeenCalled();
    });
  });
});
