import type { MigrationInterface, QueryRunner } from 'typeorm';

export class ChangeProductStatusToVarchar1797521838964 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE product
        MODIFY status VARCHAR(16) NOT NULL DEFAULT 'draft';
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE product
        MODIFY status ENUM('draft','active','archived') NOT NULL DEFAULT 'draft';
    `);
  }
}
