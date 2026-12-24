import { ActorTypeEnum } from '@acme-core/domain/actor';
import type { IProductCorePort, IProductCoreView } from '@acme-core/contracts/product';

import type { IProductCreateCommand } from '../types';

export class ProductCreateCase {
  constructor(private readonly product: IProductCorePort) {}

  public async execute(command: IProductCreateCommand): Promise<IProductCoreView> {
    const { sku, name, actorId } = command;

    return await this.product.create({ sku, name, actorType: ActorTypeEnum.STAFF_USER, actorId });
  }
}
