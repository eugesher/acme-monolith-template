import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AddStaffRoleCreatedAtAndStaffUserUpdatedAt1797583995831 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE staff_role
        ADD COLUMN created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3);
    `);
    await queryRunner.query(`
      ALTER TABLE staff_user
        ADD COLUMN updated_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3);
    `);
    await queryRunner.query(`
      UPDATE staff_user SET updated_at = created_at;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE staff_user
        DROP COLUMN updated_at;
    `);
    await queryRunner.query(`
      ALTER TABLE staff_role
        DROP COLUMN created_at;
    `);
  }
}
