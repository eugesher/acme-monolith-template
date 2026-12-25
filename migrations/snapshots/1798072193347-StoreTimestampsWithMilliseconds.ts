import type { MigrationInterface, QueryRunner } from 'typeorm';

export class StoreTimestampsWithMilliseconds1798072193347 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE idempotency_key
        MODIFY COLUMN created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3);
    `);
    await queryRunner.query(`
      ALTER TABLE customer
        MODIFY COLUMN created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3);
    `);
    await queryRunner.query(`
      ALTER TABLE product_stock
        MODIFY COLUMN created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3);
    `);
    await queryRunner.query(`
      ALTER TABLE note
        MODIFY COLUMN deleted_at TIMESTAMP(3) NULL;
    `);
    await queryRunner.query(`
      ALTER TABLE tag_subject
        MODIFY COLUMN created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3);
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE tag_subject
        MODIFY COLUMN created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP;
    `);
    await queryRunner.query(`
      ALTER TABLE note
        MODIFY COLUMN deleted_at TIMESTAMP NULL;
    `);
    await queryRunner.query(`
      ALTER TABLE product_stock
        MODIFY COLUMN created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP;
    `);
    await queryRunner.query(`
      ALTER TABLE customer
        MODIFY COLUMN created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP;
    `);
    await queryRunner.query(`
      ALTER TABLE idempotency_key
        MODIFY COLUMN created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP;
    `);
  }
}
