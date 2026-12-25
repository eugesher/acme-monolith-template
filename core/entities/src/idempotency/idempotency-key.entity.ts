import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

import { IdempotencyStatusEnum } from '@acme-core/domain/idempotency';

@Entity({ name: 'idempotency_key' })
@Index('uq_idempotency_scope_key', ['scope', 'idempotencyKey'], { unique: true })
export class IdempotencyKey {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true })
  public readonly id: string;

  @Column({ type: 'varchar', length: 64 })
  public readonly scope: string;

  @Column({ type: 'varchar', length: 128, collation: 'utf8mb4_bin' })
  public readonly idempotencyKey: string;

  @Column({ type: 'char', length: 64 })
  public readonly requestFingerprint: string;

  @Column({ type: 'varchar', length: 16, default: IdempotencyStatusEnum.IN_FLIGHT })
  public readonly status: IdempotencyStatusEnum;

  @Column({ type: 'mediumtext', nullable: true })
  public readonly responseBody: string | null;

  @Index('idx_idempotency_created_at')
  @CreateDateColumn({ type: 'timestamp', precision: 3, default: () => 'CURRENT_TIMESTAMP(3)' })
  public readonly createdAt: Date;
}
