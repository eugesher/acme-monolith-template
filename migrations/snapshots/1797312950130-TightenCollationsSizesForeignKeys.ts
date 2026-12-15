import type { MigrationInterface, QueryRunner } from 'typeorm';

export class TightenCollationsSizesForeignKeys1797312950130 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE customer
        MODIFY email VARCHAR(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_as_ci NOT NULL;
    `);

    await queryRunner.query(`
      ALTER TABLE staff_user
        MODIFY email VARCHAR(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_as_ci NOT NULL;
    `);

    await queryRunner.query(`
      ALTER TABLE idempotency_key
        MODIFY idempotency_key VARCHAR(128) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
        MODIFY response_body MEDIUMTEXT NULL;
    `);

    await queryRunner.query(`
      ALTER TABLE note
        ADD CONSTRAINT fk_note_author FOREIGN KEY (author_id)
          REFERENCES staff_user (id) ON DELETE RESTRICT;
    `);

    await queryRunner.query(`
      ALTER TABLE note_revision
        ADD INDEX idx_note_revision_editor (editor_id),
        ADD CONSTRAINT fk_note_revision_editor FOREIGN KEY (editor_id)
          REFERENCES staff_user (id) ON DELETE RESTRICT;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE note_revision
        DROP FOREIGN KEY fk_note_revision_editor,
        DROP INDEX idx_note_revision_editor;
    `);

    await queryRunner.query('ALTER TABLE note DROP FOREIGN KEY fk_note_author');

    await queryRunner.query(`
      ALTER TABLE idempotency_key
        MODIFY idempotency_key VARCHAR(128) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL,
        MODIFY response_body TEXT NULL;
    `);

    await queryRunner.query(`
      ALTER TABLE staff_user
        MODIFY email VARCHAR(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL;
    `);

    await queryRunner.query(`
      ALTER TABLE customer
        MODIFY email VARCHAR(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL;
    `);
  }
}
