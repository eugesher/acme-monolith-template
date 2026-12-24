import { OrderGetManyCase } from '../order-get-many.case';
import type { IOrderReadRepositoryPort, IOrderSummaryView, IOrderTagPort } from '../../../outbound';

describe('OrderGetManyCase', () => {
  let orderView: IOrderSummaryView;
  let readRepository: jest.Mocked<IOrderReadRepositoryPort>;
  let tag: jest.Mocked<IOrderTagPort>;
  let getManyCase: OrderGetManyCase;

  beforeEach(() => {
    orderView = {
      id: '12',
      customerId: '101',
      createdAt: '2026-01-01T00:00:00.000Z',
    };
    readRepository = { list: jest.fn(), findOne: jest.fn(), lockOne: jest.fn() };
    readRepository.list.mockResolvedValue([[orderView], 41]);
    tag = { find: jest.fn(), replace: jest.fn(), findOrderIds: jest.fn() };
    tag.findOrderIds.mockResolvedValue(['12', '14']);
    getManyCase = new OrderGetManyCase(readRepository, tag);
  });

  describe('execute', () => {
    it('answers a page of orders', async () => {
      const page = await getManyCase.execute({ page: 2, limit: 20, tagId: undefined });

      expect(readRepository.list).toHaveBeenCalledWith({
        limit: 20,
        offset: 20,
        orderIds: undefined,
      });
      expect(tag.findOrderIds).not.toHaveBeenCalled();
      expect(page).toEqual({
        page: 2,
        limit: 20,
        count: 1,
        pageCount: 3,
        total: 41,
        data: [orderView],
      });
    });

    it.each([
      ['defaults an absent window', undefined, undefined, { limit: 20, offset: 0 }],
      ['caps the limit at 100', 1, 500, { limit: 100, offset: 0 }],
    ])('%s', async (_case, page, limit, pageWindow) => {
      await getManyCase.execute({ page, limit, tagId: undefined });

      expect(readRepository.list).toHaveBeenCalledWith({ ...pageWindow, orderIds: undefined });
    });

    it('lists only the orders that carry the tag', async () => {
      await getManyCase.execute({ page: 1, limit: 20, tagId: '300' });

      expect(tag.findOrderIds).toHaveBeenCalledWith({ tagId: '300' });
      expect(readRepository.list).toHaveBeenCalledWith({
        limit: 20,
        offset: 0,
        orderIds: ['12', '14'],
      });
    });

    it('answers an empty page without a query when no order carries the tag', async () => {
      tag.findOrderIds.mockResolvedValue([]);

      const page = await getManyCase.execute({ page: 1, limit: 20, tagId: '300' });

      expect(readRepository.list).not.toHaveBeenCalled();
      expect(page).toEqual({ page: 1, limit: 20, count: 0, pageCount: 0, total: 0, data: [] });
    });
  });
});
