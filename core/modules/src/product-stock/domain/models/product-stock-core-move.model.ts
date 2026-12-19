import type {
  IProductStockCoreMoveCreate,
  IProductStockCoreMoveInsertedRow,
  IProductStockCoreMoveInsertPayload,
  IProductStockCoreMovePostSubtractLoggerPayload,
  IProductStockCoreMoveRow,
} from '../types';

export class ProductStockCoreMoveModel {
  public get distinctProductIds(): string[] {
    const productIds = this.movements.map((movement) => movement.productId);

    return [...new Set(productIds)];
  }

  public get distinctProducts(): { id: string }[] {
    return this.distinctProductIds.map((id) => ({ id }));
  }

  private constructor(
    private readonly sign: number,
    private readonly movements: IProductStockCoreMoveCreate['movements'],
  ) {}

  public static create(proposal: IProductStockCoreMoveCreate): ProductStockCoreMoveModel {
    const { sign, movements } = proposal;

    return new ProductStockCoreMoveModel(sign, movements);
  }

  public static toRows(rows: IProductStockCoreMoveInsertedRow[]): IProductStockCoreMoveRow[] {
    return rows.map((row) => ({ id: row.id, createdAt: row.createdAt.toISOString() }));
  }

  public toInsertPayloads(): IProductStockCoreMoveInsertPayload[] {
    return this.movements.map((movement) => ({
      productId: movement.productId,
      quantity: this.sign * movement.quantity,
      orderProductId: movement.orderProductId,
    }));
  }

  public toPostSubtractLoggerPayload(): IProductStockCoreMovePostSubtractLoggerPayload {
    return { products: this.distinctProducts };
  }
}
