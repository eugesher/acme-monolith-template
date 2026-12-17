import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  type Relation,
} from 'typeorm';

import { Product } from '../product/product.entity';
import { Order } from './order.entity';

@Entity({ name: 'order_product' })
export class OrderProduct {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true })
  public readonly id: string;

  @Index('idx_order_product_order')
  @Column({ type: 'bigint', unsigned: true })
  public readonly orderId: string;

  @ManyToOne(() => Order, (order) => order.orderProducts)
  @JoinColumn({ name: 'order_id', foreignKeyConstraintName: 'fk_order_product_order' })
  public readonly order: Relation<Order>;

  @Index('idx_order_product_product')
  @Column({ type: 'bigint', unsigned: true })
  public readonly productId: string;

  @ManyToOne(() => Product)
  @JoinColumn({ name: 'product_id', foreignKeyConstraintName: 'fk_order_product_product' })
  public readonly product: Relation<Product>;
}
