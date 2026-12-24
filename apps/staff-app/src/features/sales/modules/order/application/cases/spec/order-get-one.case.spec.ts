import { OrderGetOneCase } from '../order-get-one.case';
import type { IOrderReadRepositoryPort, IOrderView } from '../../../outbound';

describe('OrderGetOneCase', () => {
  let orderView: IOrderView;
  let readRepository: jest.Mocked<IOrderReadRepositoryPort>;
  let getOneCase: OrderGetOneCase;

  beforeEach(() => {
    orderView = {
      id: '12',
      customerId: '101',
      createdAt: '2026-01-01T00:00:00.000Z',
      orderProducts: [{ id: '900', product: { id: '100', sku: 'SKU-0001', name: 'Lamp' } }],
    };
    readRepository = { list: jest.fn(), findOne: jest.fn(), lockOne: jest.fn() };
    readRepository.findOne.mockResolvedValue(orderView);
    getOneCase = new OrderGetOneCase(readRepository);
  });

  describe('execute', () => {
    it('answers the order', async () => {
      const view = await getOneCase.execute({ orderId: '12' });

      expect(readRepository.findOne).toHaveBeenCalledWith('12');
      expect(view).toBe(orderView);
    });

    it('refuses an unknown order with ORDER_NOT_FOUND', async () => {
      readRepository.findOne.mockResolvedValue(null);

      await expect(getOneCase.execute({ orderId: '999' })).rejects.toMatchObject({
        code: 'ORDER_NOT_FOUND',
        message: 'Order 999 was not found',
      });
    });
  });
});
