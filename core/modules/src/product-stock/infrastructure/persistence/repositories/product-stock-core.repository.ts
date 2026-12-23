import { Injectable, type ClassProvider } from '@nestjs/common';

import { ProductStockAggregate } from '../../../domain';
import {
  PRODUCT_STOCK_CORE_REPOSITORY_PORT,
  type IProductStockCoreMovementView,
  type IProductStockCoreRepositoryPort,
} from '../../../outbound';
import { ProductStockCorePersistenceHost } from '../host/product-stock-core-persistence.host';

@Injectable()
export class ProductStockCoreRepository
  extends ProductStockCorePersistenceHost
  implements IProductStockCoreRepositoryPort
{
  public static readonly PROVIDER: ClassProvider<IProductStockCoreRepositoryPort> = {
    provide: PRODUCT_STOCK_CORE_REPOSITORY_PORT,
    useClass: ProductStockCoreRepository,
  };

  public async lockMany(productIds: readonly string[]): Promise<ProductStockAggregate[]> {
    if (productIds.length === 0) {
      return [];
    }

    const productRows = await this.createProductBuilder().forLockMany(productIds).getMany();
    const sumRows = await this.createProductStockBuilder()
      .forSumProductStocks(productIds)
      .getRawMany<{ productId: string; quantity: string }>();
    const onHandByProduct = new Map(
      sumRows.map(({ productId, quantity }) => [productId, Number(quantity)]),
    );

    return productRows.map(({ id, sku }) =>
      ProductStockAggregate.reconstitute({
        productId: id,
        sku,
        onHand: onHandByProduct.get(id) ?? 0,
      }),
    );
  }

  public async append(
    productStocks: readonly ProductStockAggregate[],
  ): Promise<IProductStockCoreMovementView[]> {
    const movementRows = productStocks.flatMap(({ id, pendingChanges }) =>
      pendingChanges.map(({ quantity, orderProductId }) => ({
        productId: id,
        quantity,
        orderProductId,
      })),
    );
    const insertedRows = await this.productStockRepository.insertReturning(movementRows);

    return insertedRows.map(({ id, createdAt }) => ({ id, createdAt: createdAt.toISOString() }));
  }
}
