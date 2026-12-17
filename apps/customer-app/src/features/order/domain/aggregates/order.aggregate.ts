import { Entity } from '@acme-libs/domain';

import type { IOrderProductSnapshot, IOrderReconstitute, IOrderSnapshot } from '../types';

export abstract class OrderAggregate extends Entity {
  protected readonly orderProducts: readonly IOrderProductSnapshot[];
  protected readonly createdAt: Date;

  protected constructor(record: IOrderReconstitute) {
    const { id, createdAt, orderProducts } = record;

    super(id);

    this.orderProducts = orderProducts;
    this.createdAt = createdAt;
  }

  public toSnapshot(): IOrderSnapshot {
    return {
      id: this.id,
      createdAt: this.createdAt.toISOString(),
      orderProducts: this.orderProducts,
    };
  }
}
