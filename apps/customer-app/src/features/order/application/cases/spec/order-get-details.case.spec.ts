import { OrderGetDetailsCase } from '../order-get-details.case';
import type { IOrderReadRepositoryPort } from '../../../outbound';

describe('OrderGetDetailsCase', () => {
  let readRepository: jest.Mocked<IOrderReadRepositoryPort>;
  let getDetailsCase: OrderGetDetailsCase;

  beforeEach(() => {
    readRepository = { list: jest.fn(), findOne: jest.fn() };
    readRepository.findOne.mockResolvedValue({
      id: '600',
      createdAt: '2026-01-03T00:00:00.000Z',
      orderProducts: [{ id: '600', product: { id: '100', sku: 'SKU-0001', name: 'Lamp' } }],
    });
    getDetailsCase = new OrderGetDetailsCase(readRepository);
  });

  describe('execute', () => {
    it('returns an own order with its products', async () => {
      const view = await getDetailsCase.execute({ customerId: 'customer-1', orderId: '600' });

      expect(readRepository.findOne).toHaveBeenCalledWith({
        orderId: '600',
        customerId: 'customer-1',
      });
      expect(view).toEqual({
        id: '600',
        createdAt: '2026-01-03T00:00:00.000Z',
        orderProducts: [{ id: '600', product: { id: '100', sku: 'SKU-0001', name: 'Lamp' } }],
      });
    });

    it('refuses an order not found for the customer with ORDER_NOT_FOUND', async () => {
      readRepository.findOne.mockResolvedValue(null);

      await expect(
        getDetailsCase.execute({ customerId: 'customer-1', orderId: '999' }),
      ).rejects.toMatchObject({ code: 'ORDER_NOT_FOUND', message: 'Order 999 was not found' });
    });
  });
});
