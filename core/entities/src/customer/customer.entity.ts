import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

import { AccountStatusEnum } from '@acme-core/domain/account';

@Entity({ name: 'customer' })
export class Customer {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true })
  public readonly id: string;

  @Index('uq_customer_email', { unique: true })
  @Column({ type: 'varchar', length: 255, collation: 'utf8mb4_0900_as_ci' })
  public readonly email: string;

  @Column({ type: 'varchar', length: 255 })
  public readonly passwordHash: string;

  @Column({ type: 'varchar', length: 16, default: AccountStatusEnum.ACTIVE })
  public readonly status: AccountStatusEnum;

  @CreateDateColumn({ type: 'timestamp', precision: 3, default: () => 'CURRENT_TIMESTAMP(3)' })
  public readonly createdAt: Date;
}
