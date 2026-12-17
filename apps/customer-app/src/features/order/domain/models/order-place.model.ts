import { OrderAggregate } from '../aggregates/order.aggregate';
import type {
  IOrderPlaceLedgerPayload,
  IOrderPlaceLoggerPayload,
  IOrderPlaceReconstitute,
  IOrderProductReferenceSnapshot,
  IOrderProductStockMovement,
} from '../types';

export class OrderPlaceModel extends OrderAggregate {
  private readonly customerId: string;

  private constructor(record: IOrderPlaceReconstitute) {
    super(record);

    this.customerId = record.customerId;
  }

  public static reconstitute(record: IOrderPlaceReconstitute): OrderPlaceModel {
    return new OrderPlaceModel(record);
  }

  public getProductStockMovements(): IOrderProductStockMovement[] {
    return this.orderProducts.map((orderProduct) => ({
      productId: orderProduct.product.id,
      orderProductId: orderProduct.id,
    }));
  }

  public toLedgerPayload(): IOrderPlaceLedgerPayload {
    return {
      subjectId: this.id,
      actorId: this.customerId,
      occurredAt: this.createdAt.toISOString(),
      payload: {
        customerId: this.customerId,
        orderProducts: this.toOrderProductReferenceSnapshots(),
      },
    };
  }

  public toLoggerPayload(): IOrderPlaceLoggerPayload {
    return {
      id: this.id,
      createdAt: this.createdAt.toISOString(),
      customerId: this.customerId,
      orderProducts: this.toOrderProductReferenceSnapshots(),
    };
  }

  private toOrderProductReferenceSnapshots(): IOrderProductReferenceSnapshot[] {
    return this.orderProducts.map(({ id, product }) => ({
      id,
      product: { id: product.id },
    }));
  }
}
