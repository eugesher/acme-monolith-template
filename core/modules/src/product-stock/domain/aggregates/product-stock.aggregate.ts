import { Entity } from '@acme-libs/domain';
import { RestockQuantityValue } from '@acme-core/domain/product-stock';
import {
  ProductStockCoreInsufficientException,
  ProductStockCoreQuantityInvalidException,
} from '@acme-core/contracts/product-stock';

import type {
  IProductStockMovement,
  IProductStockReconstitute,
  IProductStockSnapshot,
  IProductStockSubtraction,
} from '../types';

export class ProductStockAggregate extends Entity {
  private onHand: number;
  private readonly sku: string;
  private readonly movements: IProductStockMovement[] = [];

  public get isInStock(): boolean {
    return this.onHand > 0;
  }

  public get pendingChanges(): readonly IProductStockMovement[] {
    return this.movements;
  }

  private constructor(record: IProductStockReconstitute) {
    const { productId, sku, onHand } = record;

    super(productId);

    this.sku = sku;
    this.onHand = onHand;
  }

  public static reconstitute(record: IProductStockReconstitute): ProductStockAggregate {
    return new ProductStockAggregate(record);
  }

  public add(quantity: number): void {
    const restockQuantity = RestockQuantityValue.create(quantity);

    if (!restockQuantity) {
      throw new ProductStockCoreQuantityInvalidException(RestockQuantityValue.MAX, quantity);
    }

    this.move({ quantity: restockQuantity.units, orderProductId: null });
  }

  public subtract(subtractions: readonly IProductStockSubtraction[]): void {
    const requested = subtractions.reduce((sum, { quantity }) => sum + quantity, 0);

    if (requested > this.onHand) {
      throw new ProductStockCoreInsufficientException(this.id, requested, this.onHand);
    }

    for (const { orderProductId, quantity } of subtractions) {
      this.move({ quantity: -quantity, orderProductId });
    }
  }

  public toSnapshot(): IProductStockSnapshot {
    return { productId: this.id, sku: this.sku, onHand: this.onHand };
  }

  private move(movement: IProductStockMovement): void {
    this.movements.push(movement);
    this.onHand += movement.quantity;
  }
}
