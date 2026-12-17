import type { ICatalogGetProductsReconstitute, ICatalogGetProductsSnapshot } from '../types';

export class CatalogGetProductsModel {
  private constructor(
    private readonly id: string,
    private readonly sku: string,
    private readonly name: string,
  ) {}

  public static toViewData(
    records: ICatalogGetProductsReconstitute[],
  ): ICatalogGetProductsSnapshot[] {
    return records.map((record) => {
      const product = CatalogGetProductsModel.reconstitute(record);

      return product.toSnapshot();
    });
  }

  private static reconstitute(record: ICatalogGetProductsReconstitute): CatalogGetProductsModel {
    const { id, sku, name } = record;

    return new CatalogGetProductsModel(id, sku, name);
  }

  private toSnapshot(): ICatalogGetProductsSnapshot {
    return { id: this.id, sku: this.sku, name: this.name };
  }
}
