import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
  VersionColumn,
} from 'typeorm';

import { ProductStatusEnum } from '@acme-core/domain/product';

@Entity({ name: 'product' })
export class Product {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true })
  public readonly id: string;

  @Index('uq_product_sku', { unique: true })
  @Column({ type: 'varchar', length: 64 })
  public readonly sku: string;

  @Column({ type: 'varchar', length: 255 })
  public readonly name: string;

  @Column({ type: 'varchar', length: 16, default: ProductStatusEnum.DRAFT })
  public readonly status: ProductStatusEnum;

  @VersionColumn({ default: 1 })
  public readonly version: number;

  @CreateDateColumn({ type: 'timestamp', precision: 3, default: () => 'CURRENT_TIMESTAMP(3)' })
  public readonly createdAt: Date;

  @UpdateDateColumn({
    type: 'timestamp',
    precision: 3,
    default: () => 'CURRENT_TIMESTAMP(3)',
    onUpdate: 'CURRENT_TIMESTAMP(3)',
  })
  public readonly updatedAt: Date;
}
