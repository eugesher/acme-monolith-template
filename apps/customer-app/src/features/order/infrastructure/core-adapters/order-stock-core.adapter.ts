import { Inject, Injectable, type ClassProvider } from '@nestjs/common';

import { ActorTypeEnum } from '@acme-core/domain/actor';
import {
  PRODUCT_STOCK_CORE_PORT,
  ProductStockCoreInsufficientException,
  type IProductStockCorePort,
} from '@acme-core/contracts/product-stock';

import { OrderStockInsufficientException } from '../../domain';
import {
  ORDER_STOCK_PORT,
  type IOrderStockPort,
  type IOrderStockSubtractCommand,
} from '../../outbound';

@Injectable()
export class OrderStockCoreAdapter implements IOrderStockPort {
  public static readonly PROVIDER: ClassProvider<IOrderStockPort> = {
    provide: ORDER_STOCK_PORT,
    useClass: OrderStockCoreAdapter,
  };

  constructor(
    @Inject(PRODUCT_STOCK_CORE_PORT)
    private readonly productStock: IProductStockCorePort,
  ) {}

  public async subtract(command: IOrderStockSubtractCommand): Promise<void> {
    const { customerId, lines } = command;
    const stockLines = lines.map(({ id, productId, quantity }) => ({
      orderProductId: id,
      productId,
      quantity,
    }));

    try {
      await this.productStock.subtract({
        lines: stockLines,
        actorType: ActorTypeEnum.CUSTOMER,
        actorId: customerId,
      });
    } catch (error) {
      if (error instanceof ProductStockCoreInsufficientException) {
        const { productId, requested, available } = error;

        throw new OrderStockInsufficientException(productId, requested, available);
      }

      throw error;
    }
  }
}
