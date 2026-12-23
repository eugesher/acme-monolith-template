import { Injectable } from '@nestjs/common';

import type {
  IProductCoreArchiveCommand,
  IProductCoreArchiveView,
  IProductCoreLockOnSaleCommand,
  IProductCorePort,
} from '@acme-core/contracts/product';

import { ProductCoreArchiveCase, ProductCoreLockOnSaleCase } from '../application';

@Injectable()
export class ProductCoreFacade implements IProductCorePort {
  constructor(
    private readonly archiveCase: ProductCoreArchiveCase,
    private readonly lockOnSaleCase: ProductCoreLockOnSaleCase,
  ) {}

  public async archive(command: IProductCoreArchiveCommand): Promise<IProductCoreArchiveView> {
    return await this.archiveCase.execute(command);
  }

  public async lockOnSale(command: IProductCoreLockOnSaleCommand): Promise<string[]> {
    return await this.lockOnSaleCase.execute(command);
  }
}
