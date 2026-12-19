import { writeFileSync } from 'fs';
import { join } from 'path';

const ROOT: string = join(import.meta.dirname, '../..');
const NAME = /^[A-Z][A-Za-z0-9]*$/;

const fail = (message: string): never => {
  process.stderr.write(`${message}\n`);
  process.exit(1);
};

const name: string = process.argv[2] ?? '';

if (!NAME.test(name)) {
  fail('Usage: yarn migration:create <PascalCaseName>');
}

const timestamp: number = Date.now();
const file: string = join(ROOT, 'migrations/snapshots', `${timestamp}-${name}.ts`);
const template = `import type { MigrationInterface, QueryRunner } from 'typeorm';

export class ${name}${timestamp} implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(\`\`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(\`\`);
  }
}
`;

writeFileSync(file, template, { flag: 'wx' });

process.stdout.write(`Created ${file}\n`);
