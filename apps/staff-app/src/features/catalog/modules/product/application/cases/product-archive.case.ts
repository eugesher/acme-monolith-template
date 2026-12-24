import { ActorTypeEnum } from '@acme-core/domain/actor';
import type { IProductCorePort, IProductCoreView } from '@acme-core/contracts/product';

import type { IProductArchiveCommand } from '../types';

export class ProductArchiveCase {
  constructor(private readonly product: IProductCorePort) {}

  public async execute(command: IProductArchiveCommand): Promise<IProductCoreView> {
    const { productId, expectedVersion, actorId } = command;

    return await this.product.archive({
      productId,
      expectedVersion,
      actorType: ActorTypeEnum.STAFF_USER,
      actorId,
    });
  }
}
