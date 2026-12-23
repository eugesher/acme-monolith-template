import { ActorTypeEnum } from '@acme-core/domain/actor';
import type { ILoggerPort } from '@acme-libs/contracts/observability';
import type { IIdempotencyCorePort } from '@acme-core/contracts/idempotency';
import type { IProductStockCorePort } from '@acme-core/contracts/product-stock';

import type { IProductStockView } from '../../outbound';
import type { IProductStockAddCommand } from '../types';

export class ProductStockAddCase {
  constructor(
    private readonly idempotency: IIdempotencyCorePort,
    private readonly productStock: IProductStockCorePort,
    private readonly logger: ILoggerPort,
  ) {}

  public async execute(command: IProductStockAddCommand): Promise<IProductStockView> {
    const { productId, quantity, actorId, idempotencyKey } = command;
    const actorType = ActorTypeEnum.STAFF_USER;
    const { response, isReplayed } = await this.idempotency.run(
      { actorType, actorId, key: idempotencyKey, body: { productId, quantity } },
      () => this.productStock.add({ productId, quantity, actorType, actorId }),
    );

    if (isReplayed) {
      this.logger.info({ idempotencyKey }, 'Product restock replayed from the idempotency store');
    }

    return response;
  }
}
