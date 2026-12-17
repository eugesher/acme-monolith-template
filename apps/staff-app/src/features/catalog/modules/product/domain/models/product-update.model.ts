import { ProductAggregate } from '../aggregates/product.aggregate';
import type { IProductReconstitute, IProductUpdate, IProductUpdateLoggerPayload } from '../types';

export class ProductUpdateModel extends ProductAggregate {
  public static reconstitute(this: void, record: IProductReconstitute): ProductUpdateModel {
    return new ProductUpdateModel(record);
  }

  public update(changes: IProductUpdate): boolean {
    const { name } = changes;

    const validName = name === undefined ? this.name : ProductUpdateModel.validName(name);

    if (validName === this.name) {
      return false;
    }

    this.name = validName;
    this.bumpVersion();

    return true;
  }

  public toLoggerPayload(): IProductUpdateLoggerPayload {
    return { id: this.id, version: this.version };
  }
}
