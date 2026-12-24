import { Injectable } from '@nestjs/common';

import type {
  IProductCoreArchiveCommand,
  IProductCoreArchiveSoldOutCommand,
  IProductCoreCreateCommand,
  IProductCoreLockOnSaleCommand,
  IProductCorePort,
  IProductCorePublishCommand,
  IProductCoreUpdateCommand,
  IProductCoreView,
} from '@acme-core/contracts/product';

import {
  ProductCoreArchiveCase,
  ProductCoreArchiveSoldOutCase,
  ProductCoreCreateCase,
  ProductCoreLockOnSaleCase,
  ProductCorePublishCase,
  ProductCoreUpdateCase,
} from '../application';

@Injectable()
export class ProductCoreFacade implements IProductCorePort {
  constructor(
    private readonly createCase: ProductCoreCreateCase,
    private readonly updateCase: ProductCoreUpdateCase,
    private readonly publishCase: ProductCorePublishCase,
    private readonly archiveCase: ProductCoreArchiveCase,
    private readonly archiveSoldOutCase: ProductCoreArchiveSoldOutCase,
    private readonly lockOnSaleCase: ProductCoreLockOnSaleCase,
  ) {}

  public async create(command: IProductCoreCreateCommand): Promise<IProductCoreView> {
    return await this.createCase.execute(command);
  }

  public async update(command: IProductCoreUpdateCommand): Promise<IProductCoreView> {
    return await this.updateCase.execute(command);
  }

  public async publish(command: IProductCorePublishCommand): Promise<IProductCoreView> {
    return await this.publishCase.execute(command);
  }

  public async archive(command: IProductCoreArchiveCommand): Promise<IProductCoreView> {
    return await this.archiveCase.execute(command);
  }

  public async archiveSoldOut(command: IProductCoreArchiveSoldOutCommand): Promise<void> {
    await this.archiveSoldOutCase.execute(command);
  }

  public async lockOnSale(command: IProductCoreLockOnSaleCommand): Promise<string[]> {
    return await this.lockOnSaleCase.execute(command);
  }
}
