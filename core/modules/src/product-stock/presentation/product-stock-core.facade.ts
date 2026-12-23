import { Injectable } from '@nestjs/common';

import type {
  IProductStockCoreAddCommand,
  IProductStockCoreLockIsInStockCommand,
  IProductStockCoreOnHandView,
  IProductStockCorePort,
  IProductStockCoreSubtractCommand,
} from '@acme-core/contracts/product-stock';

import {
  ProductStockCoreAddCase,
  ProductStockCoreLockIsInStockCase,
  ProductStockCoreSubtractCase,
} from '../application';

@Injectable()
export class ProductStockCoreFacade implements IProductStockCorePort {
  constructor(
    private readonly addCase: ProductStockCoreAddCase,
    private readonly lockIsInStockCase: ProductStockCoreLockIsInStockCase,
    private readonly subtractCase: ProductStockCoreSubtractCase,
  ) {}

  public async add(command: IProductStockCoreAddCommand): Promise<IProductStockCoreOnHandView> {
    return await this.addCase.execute(command);
  }

  public async lockIsInStock(command: IProductStockCoreLockIsInStockCommand): Promise<boolean> {
    return await this.lockIsInStockCase.execute(command);
  }

  public async subtract(command: IProductStockCoreSubtractCommand): Promise<void> {
    await this.subtractCase.execute(command);
  }
}
