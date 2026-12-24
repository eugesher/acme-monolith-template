import { Injectable, type ClassProvider } from '@nestjs/common';

import type { Nullable } from '@acme-libs/toolkit';

import {
  ORDER_READ_REPOSITORY_PORT,
  type IOrderListQuery,
  type IOrderReadRepositoryPort,
  type IOrderSummaryView,
  type IOrderView,
} from '../../../outbound';
import { OrderPersistenceHost } from '../host/order-persistence.host';

@Injectable()
export class OrderReadRepository extends OrderPersistenceHost implements IOrderReadRepositoryPort {
  public static readonly PROVIDER: ClassProvider<IOrderReadRepositoryPort> = {
    provide: ORDER_READ_REPOSITORY_PORT,
    useClass: OrderReadRepository,
  };

  public async list(query: IOrderListQuery): Promise<[IOrderSummaryView[], number]> {
    const [orderRows, total] = await this.createOrderBuilder().forList(query).getManyAndCount();
    const orders = orderRows.map(({ id, customerId, createdAt }) => ({
      id,
      customerId,
      createdAt: createdAt.toISOString(),
    }));

    return [orders, total];
  }

  public async findOne(orderId: string): Promise<Nullable<IOrderView>> {
    const orderRow = await this.createOrderBuilder().forOne(orderId).getOne();

    if (!orderRow) {
      return null;
    }

    const { id, customerId, createdAt, orderProducts } = orderRow;

    return {
      id,
      customerId,
      createdAt: createdAt.toISOString(),
      orderProducts: orderProducts.map((orderProduct) => ({
        id: orderProduct.id,
        product: {
          id: orderProduct.product.id,
          sku: orderProduct.product.sku,
          name: orderProduct.product.name,
        },
      })),
    };
  }

  public async lockOne(orderId: string): Promise<boolean> {
    const orderRow = await this.createOrderBuilder().forLockOne(orderId).getOne();

    return orderRow !== null;
  }
}
