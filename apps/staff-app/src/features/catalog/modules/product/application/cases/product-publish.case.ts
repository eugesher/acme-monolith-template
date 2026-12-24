import { ActorTypeEnum } from '@acme-core/domain/actor';
import type { IProductCorePort, IProductCoreView } from '@acme-core/contracts/product';

import type { IProductPublishCommand } from '../types';

export class ProductPublishCase {
  constructor(private readonly product: IProductCorePort) {}

  public async execute(command: IProductPublishCommand): Promise<IProductCoreView> {
    const { productId, expectedVersion, actorId } = command;

    return await this.product.publish({
      productId,
      expectedVersion,
      actorType: ActorTypeEnum.STAFF_USER,
      actorId,
    });
  }
}
