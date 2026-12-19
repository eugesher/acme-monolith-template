import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  type Relation,
} from 'typeorm';

import { Customer } from '../customer/customer.entity';
import { OrderProduct } from './order-product.entity';

@Entity({ name: 'order' })
@Index('idx_order_customer', ['customerId', 'id'])
export class Order {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true })
  public readonly id: string;

  @Column({ type: 'bigint', unsigned: true })
  public readonly customerId: string;

  @ManyToOne(() => Customer)
  @JoinColumn({ name: 'customer_id', foreignKeyConstraintName: 'fk_order_customer' })
  public readonly customer: Relation<Customer>;

  @CreateDateColumn({ type: 'timestamp', precision: 3, default: () => 'CURRENT_TIMESTAMP(3)' })
  public readonly createdAt: Date;

  @OneToMany(() => OrderProduct, (orderProduct) => orderProduct.order)
  public readonly orderProducts: OrderProduct[];
}
