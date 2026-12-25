import { VersionedEntity } from '@acme-libs/domain';
import { ProductNameValue, ProductStatusEnum, SkuValue } from '@acme-core/domain/product';
import {
  ProductCoreNameInvalidException,
  ProductCoreOutOfStockException,
  ProductCoreSkuInvalidException,
  ProductCoreVersionInvalidException,
} from '@acme-core/contracts/product';
import type { Maybe, Nullable } from '@acme-libs/toolkit';

import type {
  IProductCandidate,
  IProductProposal,
  IProductReconstitute,
  IProductSnapshot,
} from '../types';

export class ProductAggregate extends VersionedEntity {
  private name: ProductNameValue;
  private status: ProductStatusEnum;
  private readonly sku: SkuValue;
  private readonly createdAt: Date;
  private readonly updatedAt: Date;

  public get isOnSale(): boolean {
    return this.status === ProductStatusEnum.ACTIVE;
  }

  private constructor(record: IProductReconstitute) {
    const { id, sku, name, status, version, createdAt, updatedAt } = record;

    super(id, ProductAggregate.validVersion(version));

    this.sku = ProductAggregate.stored(id, 'sku', SkuValue.create(sku));
    this.name = ProductAggregate.stored(id, 'name', ProductNameValue.create(name));
    this.status = status;
    this.createdAt = createdAt;
    this.updatedAt = updatedAt;
  }

  public static initCandidate(proposal: IProductProposal): IProductCandidate {
    const { sku, name } = proposal;

    return {
      sku: ProductAggregate.validSku(sku).code,
      name: ProductAggregate.validName(name).text,
      status: ProductStatusEnum.DRAFT,
    };
  }

  public static reconstitute(record: IProductReconstitute): ProductAggregate {
    return new ProductAggregate(record);
  }

  public update(changes: { name: Maybe<string> }): boolean {
    const name = changes.name === undefined ? this.name : ProductAggregate.validName(changes.name);

    if (name.equals(this.name)) {
      return false;
    }

    this.name = name;

    return true;
  }

  public publish(isInStock: boolean): boolean {
    if (this.isOnSale) {
      return false;
    }

    if (!isInStock) {
      throw new ProductCoreOutOfStockException(this.id);
    }

    this.status = ProductStatusEnum.ACTIVE;

    return true;
  }

  public archive(): boolean {
    if (this.status === ProductStatusEnum.ARCHIVED) {
      return false;
    }

    this.status = ProductStatusEnum.ARCHIVED;

    return true;
  }

  public archiveSoldOut(isInStock: boolean): boolean {
    return this.isOnSale && !isInStock && this.archive();
  }

  public toSnapshot(): IProductSnapshot {
    return {
      id: this.id,
      sku: this.sku.code,
      name: this.name.text,
      status: this.status,
      version: this.version,
      createdAt: this.createdAt.toISOString(),
      updatedAt: this.updatedAt.toISOString(),
    };
  }

  private static stored<T>(productId: string, field: string, value: Nullable<T>): T {
    if (value === null) {
      throw new Error(`Product ${productId} is stored with an invalid ${field}`);
    }

    return value;
  }

  private static validSku(sku: string): SkuValue {
    const validSku = SkuValue.create(sku);

    if (!validSku) {
      throw new ProductCoreSkuInvalidException();
    }

    return validSku;
  }

  private static validName(name: string): ProductNameValue {
    const validName = ProductNameValue.create(name);

    if (!validName) {
      throw new ProductCoreNameInvalidException(ProductNameValue.MAX_LENGTH);
    }

    return validName;
  }

  private static validVersion(version: number): number {
    if (!VersionedEntity.isValidVersion(version)) {
      throw new ProductCoreVersionInvalidException(version);
    }

    return version;
  }
}
