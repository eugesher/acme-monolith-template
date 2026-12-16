import { Inject, Injectable, type ClassProvider } from '@nestjs/common';

import { LedgerActorTypeEnum } from '@acme-libs/kernel';
import {
  PRODUCT_STOCK_CORE_PORT,
  ProductStockCoreMovementKindEnum,
  type IProductStockCorePort,
} from '@acme-core/contracts/product-stock';

import {
  ORDER_PRODUCT_STOCK_PORT,
  type IOrderProductStockLockCommand,
  type IOrderProductStockPort,
  type IOrderProductStockView,
  type IOrderProductStockWithdrawCommand,
} from '../../outbound';

@Injectable()
export class OrderProductStockCoreAdapter implements IOrderProductStockPort {
  public static readonly PROVIDER: ClassProvider<IOrderProductStockPort> = {
    provide: ORDER_PRODUCT_STOCK_PORT,
    useClass: OrderProductStockCoreAdapter,
  };

  private static readonly UNITS_PER_LINE = 1;

  constructor(
    @Inject(PRODUCT_STOCK_CORE_PORT)
    private readonly productStock: IProductStockCorePort,
  ) {}

  public async lock(command: IOrderProductStockLockCommand): Promise<IOrderProductStockView[]> {
    const { productIds } = command;

    return await this.productStock.lock({ productIds });
  }

  public async withdraw(command: IOrderProductStockWithdrawCommand): Promise<void> {
    const { movements, customerId } = command;
    const lines = movements.map((movement) => ({
      productId: movement.productId,
      quantity: OrderProductStockCoreAdapter.UNITS_PER_LINE,
      orderProductId: movement.orderProductId,
    }));

    await this.productStock.move({
      kind: ProductStockCoreMovementKindEnum.SUBTRACT,
      movements: lines,
      actorType: LedgerActorTypeEnum.CUSTOMER,
      actorId: customerId,
    });
  }
}
