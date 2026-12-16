import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AddLedgerEntryActor1797424224822 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE ledger_entry
        ADD COLUMN actor_type VARCHAR(64) NULL AFTER action,
        ADD COLUMN actor_id   VARCHAR(64) NULL AFTER actor_type;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE ledger_entry
        DROP COLUMN actor_id,
        DROP COLUMN actor_type;
    `);
  }
}
