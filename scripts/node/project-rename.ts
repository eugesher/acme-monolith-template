import { spawnSync } from 'child_process';
import { readFileSync, writeFileSync } from 'fs';
import { join } from 'path';

interface ILeftover {
  file: string;
  section?: string;
}

interface IRenamedFile {
  file: string;
  text: string;
  renamed: string;
  leftovers: string[];
}

const ROOT: string = join(import.meta.dirname, '../..');
const NAME = /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/;
const NAME_MAX_LENGTH = 28;
const OLD_NAME = /acme/i;
const HEADING = /^#{1,6} /;
const GIT_OUTPUT_LIMIT = 64 * 1024 * 1024;
const ALLOWED_LEFTOVERS: ILeftover[] = [
  { file: 'scripts/node/project-rename.ts' },
  { file: 'README.md', section: '#### Rename the project' },
];

const fail = (message: string): never => {
  process.stderr.write(`${message}\n`);
  process.exit(1);
};

const git = (...args: string[]): string => {
  const { status, stdout, stderr } = spawnSync('git', args, {
    cwd: ROOT,
    encoding: 'utf8',
    maxBuffer: GIT_OUTPUT_LIMIT,
  });

  return status === 0 ? stdout : fail(`git ${args.join(' ')} failed: ${stderr}`);
};

const yarn = (...args: string[]): void => {
  const { status } = spawnSync('yarn', args, { cwd: ROOT, stdio: 'inherit' });

  if (status !== 0) {
    fail(`yarn ${args[0]} failed after the rename, "git restore ." takes the files back`);
  }
};

const renamerOf = (kebab: string): ((line: string) => string) => {
  const words = kebab.split('-');
  const capitalized = words.map((word) => word.charAt(0).toUpperCase() + word.slice(1));
  const snake = words.join('_');
  const title = capitalized.join(' ');
  const rules: [RegExp, string][] = [
    [/\bacme-monolith-template\b/g, kebab],
    [/\bAcme Monolith Template\b/g, title],
    [/\bacme(?=_(mysql|redis)-data\b)/g, kebab],
    [/\bacme(?=_[a-z])/g, snake],
    [/\bACME(?=_[A-Z])/g, snake.toUpperCase()],
    [/\bACME\b/g, title],
    [/\bAcme\b/g, capitalized.join('')],
    [/\bacme(?=: \{)/g, `'${kebab}'`],
    [/\bacme\b/g, kebab],
  ];

  return (line) => rules.reduce((result, [from, to]) => result.replace(from, to), line);
};

const renameFile = (file: string, rename: (line: string) => string): IRenamedFile => {
  const text = readFileSync(join(ROOT, file), 'utf8');
  const allowed = ALLOWED_LEFTOVERS.find((leftover) => leftover.file === file);
  const leftovers: string[] = [];
  let heading = '';
  const lines = text.split('\n').map((line, index) => {
    heading = HEADING.test(line) ? line : heading;

    if (allowed && (allowed.section ?? heading) === heading) {
      return line;
    }

    const renamed = rename(line);

    if (OLD_NAME.test(renamed)) {
      leftovers.push(`${file}:${index + 1}: ${line.trim()}`);
    }

    return renamed;
  });

  return { file, text, renamed: lines.join('\n'), leftovers };
};

const name: string = process.argv[2] ?? '';

if (!NAME.test(name) || name.length > NAME_MAX_LENGTH || OLD_NAME.test(name)) {
  fail(
    `Usage: yarn project:rename <kebab-case-name>\nThe name starts with a letter, has at most ${NAME_MAX_LENGTH} characters and does not contain acme, for example my-shop`,
  );
}

if (git('status', '--porcelain') !== '') {
  fail('The working tree has uncommitted changes: commit them first');
}

const rename: (line: string) => string = renamerOf(name);
const tracked: string[] = git('ls-files', '-z').split('\0').filter(Boolean);
const files: IRenamedFile[] = tracked.map((file) => renameFile(file, rename));
const leftovers: string[] = [
  ...tracked.filter((file) => OLD_NAME.test(file)),
  ...files.flatMap((file) => file.leftovers),
];

if (leftovers.length > 0) {
  fail(`Nothing is changed, the script has no rule for these places:\n${leftovers.join('\n')}`);
}

const changed: IRenamedFile[] = files.filter(({ text, renamed }) => text !== renamed);

changed.forEach(({ file, renamed }) => writeFileSync(join(ROOT, file), renamed));

yarn('install');
yarn('lint:fix');
yarn(
  'prettier',
  '--write',
  '--ignore-unknown',
  '--log-level',
  'warn',
  ...changed.map(({ file }) => file),
);

process.stdout.write(
  `\nRenamed to ${name} in ${changed.length} files. Create the .env files again from .env.example: git does not track them, and they keep the old name\n`,
);
