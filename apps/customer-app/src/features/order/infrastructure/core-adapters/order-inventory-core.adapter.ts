import { Inject, Injectable, type ClassProvider } from '@nestjs/common';

import { LedgerActorTypeEnum } from '@acme-libs/kernel';
import {
  PRODUCT_STOCK_CORE_PORT,
  ProductStockCoreMovementKindEnum,
  type IProductStockCorePort,
} from '@acme-core/contracts/product-stock';

import {
  ORDER_INVENTORY_PORT,
  type IOrderInventoryLockCommand,
  type IOrderInventoryLockView,
  type IOrderInventoryPort,
  type IOrderInventoryWithdrawCommand,
} from '../../outbound';

@Injectable()
export class OrderInventoryCoreAdapter implements IOrderInventoryPort {
  public static readonly PROVIDER: ClassProvider<IOrderInventoryPort> = {
    provide: ORDER_INVENTORY_PORT,
    useClass: OrderInventoryCoreAdapter,
  };

  private static readonly UNITS_PER_LINE = 1;

  constructor(
    @Inject(PRODUCT_STOCK_CORE_PORT)
    private readonly productStock: IProductStockCorePort,
  ) {}

  public async lock(command: IOrderInventoryLockCommand): Promise<IOrderInventoryLockView[]> {
    const { productIds } = command;

    return await this.productStock.lock({ productIds });
  }

  public async withdraw(command: IOrderInventoryWithdrawCommand): Promise<void> {
    const { movements, customerId } = command;
    const lines = movements.map((movement) => ({
      productId: movement.productId,
      quantity: OrderInventoryCoreAdapter.UNITS_PER_LINE,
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
