import type { IProductStockGetOneReconstitute, IProductStockOnHandSnapshot } from '../types';

export class ProductStockGetOneModel {
  private constructor(
    private readonly productId: string,
    private readonly onHand: number,
  ) {}

  public static reconstitute(
    this: void,
    record: IProductStockGetOneReconstitute,
  ): ProductStockGetOneModel {
    const { productId, onHand } = record;

    return new ProductStockGetOneModel(productId, onHand);
  }

  public toSnapshot(): IProductStockOnHandSnapshot {
    return { productId: this.productId, onHand: this.onHand };
  }
}
