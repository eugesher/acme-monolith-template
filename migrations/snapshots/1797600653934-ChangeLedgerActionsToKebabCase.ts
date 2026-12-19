import type { MigrationInterface, QueryRunner } from 'typeorm';

export class ChangeLedgerActionsToKebabCase1797600653934 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      UPDATE ledger_entry
        SET action = CASE action
          WHEN 'CustomerRegistered' THEN 'customer-registered'
          WHEN 'OrderPlaced' THEN 'order-placed'
          WHEN 'ProductArchived' THEN 'product-archived'
          WHEN 'ProductCreated' THEN 'product-created'
          WHEN 'ProductPublished' THEN 'product-published'
          WHEN 'ProductRestocked' THEN 'product-restocked'
        END
        WHERE action IN (
          'CustomerRegistered',
          'OrderPlaced',
          'ProductArchived',
          'ProductCreated',
          'ProductPublished',
          'ProductRestocked'
        );
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      UPDATE ledger_entry
        SET action = CASE action
          WHEN 'customer-registered' THEN 'CustomerRegistered'
          WHEN 'order-placed' THEN 'OrderPlaced'
          WHEN 'product-archived' THEN 'ProductArchived'
          WHEN 'product-created' THEN 'ProductCreated'
          WHEN 'product-published' THEN 'ProductPublished'
          WHEN 'product-restocked' THEN 'ProductRestocked'
        END
        WHERE action IN (
          'customer-registered',
          'order-placed',
          'product-archived',
          'product-created',
          'product-published',
          'product-restocked'
        );
    `);
  }
}
