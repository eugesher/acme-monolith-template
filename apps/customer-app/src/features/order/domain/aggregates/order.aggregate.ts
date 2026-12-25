import { Entity } from '@acme-libs/domain';

import { OrderEmptyException, OrderProductNotFoundException } from '../errors';
import type {
  IOrderCandidate,
  IOrderCandidateInit,
  IOrderLineSnapshot,
  IOrderReconstitute,
  IOrderSnapshot,
} from '../types';

export class OrderAggregate extends Entity {
  private static readonly UNITS_PER_LINE = 1;

  private readonly customerId: string;
  private readonly createdAt: Date;
  private readonly lines: readonly IOrderLineSnapshot[];

  private constructor(record: IOrderReconstitute) {
    const { id, customerId, createdAt, lines } = record;

    super(id);

    this.customerId = customerId;
    this.createdAt = createdAt;
    this.lines = OrderAggregate.stored(
      `Order ${id}`,
      'list of lines',
      lines.length > 0 ? lines : null,
    ).map((line) => ({
      id: line.id,
      productId: line.productId,
      quantity: OrderAggregate.UNITS_PER_LINE,
    }));
  }

  public static initCandidate(proposal: IOrderCandidateInit): IOrderCandidate {
    const { customerId, productIds, onSaleProductIds } = proposal;

    if (productIds.length === 0) {
      throw new OrderEmptyException();
    }

    const missingProductIds = [...new Set(productIds)].filter(
      (productId) => !onSaleProductIds.includes(productId),
    );

    if (missingProductIds.length > 0) {
      throw new OrderProductNotFoundException(missingProductIds);
    }

    return {
      customerId,
      lines: productIds.map((productId) => ({
        productId,
        quantity: OrderAggregate.UNITS_PER_LINE,
      })),
    };
  }

  public static reconstitute(record: IOrderReconstitute): OrderAggregate {
    return new OrderAggregate(record);
  }

  public toSnapshot(): IOrderSnapshot {
    const { id, customerId, createdAt, lines } = this;

    return { id, customerId, createdAt: createdAt.toISOString(), lines };
  }
}
