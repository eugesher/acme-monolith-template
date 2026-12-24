import { OrderGetTagsCase } from '../order-get-tags.case';
import type { IOrderReadRepositoryPort, IOrderTagPort } from '../../../outbound';

describe('OrderGetTagsCase', () => {
  let readRepository: jest.Mocked<IOrderReadRepositoryPort>;
  let tag: jest.Mocked<IOrderTagPort>;
  let getTagsCase: OrderGetTagsCase;

  beforeEach(() => {
    readRepository = { list: jest.fn(), findOne: jest.fn(), lockOne: jest.fn() };
    readRepository.findOne.mockResolvedValue({
      id: '12',
      customerId: '101',
      createdAt: '2026-01-01T00:00:00.000Z',
      orderProducts: [{ id: '900', product: { id: '100', sku: 'SKU-0001', name: 'Lamp' } }],
    });
    tag = { find: jest.fn(), replace: jest.fn(), findOrderIds: jest.fn() };
    tag.find.mockResolvedValue([{ id: '300', name: 'fragile' }]);
    getTagsCase = new OrderGetTagsCase(readRepository, tag);
  });

  describe('execute', () => {
    it('answers the tags of the order', async () => {
      const view = await getTagsCase.execute({ orderId: '12' });

      expect(readRepository.findOne).toHaveBeenCalledWith('12');
      expect(tag.find).toHaveBeenCalledWith({ orderId: '12' });
      expect(view).toEqual({ data: [{ id: '300', name: 'fragile' }] });
    });

    it('refuses an unknown order with ORDER_NOT_FOUND and reads no tags', async () => {
      readRepository.findOne.mockResolvedValue(null);

      await expect(getTagsCase.execute({ orderId: '999' })).rejects.toMatchObject({
        code: 'ORDER_NOT_FOUND',
        message: 'Order 999 was not found',
      });
      expect(tag.find).not.toHaveBeenCalled();
    });
  });
});
