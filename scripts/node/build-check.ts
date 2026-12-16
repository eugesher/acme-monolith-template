import { spawn } from 'child_process';
import { parse } from 'dotenv';
import { readFileSync } from 'fs';
import { join } from 'path';
import type { ChildProcess } from 'child_process';

interface ICheckResult {
  app: string;
  failure: string | null;
  output: string;
}

const APPS = ['staff-app', 'customer-app', 'processor-app'];
const READY_TIMEOUT_MS = 30_000;
const STOP_TIMEOUT_MS = 10_000;
const REQUEST_TIMEOUT_MS = 2_000;
const POLL_INTERVAL_MS = 250;
const ROOT: string = join(import.meta.dirname, '../..');

const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

const isRunning = (child: ChildProcess): boolean =>
  child.exitCode === null && child.signalCode === null;

const readStatus = async (url: string): Promise<number | null> => {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });

    return response.status;
  } catch {
    return null;
  }
};

const waitForReady = async (child: ChildProcess, url: string): Promise<string | null> => {
  const deadline = Date.now() + READY_TIMEOUT_MS;
  let status: number | null = null;

  while (Date.now() < deadline) {
    status = await readStatus(url);

    if (!isRunning(child)) {
      return `exited with ${child.signalCode ?? `code ${child.exitCode}`} before it was ready`;
    }

    if (status === 200) {
      return null;
    }

    await sleep(POLL_INTERVAL_MS);
  }

  return `not ready in ${READY_TIMEOUT_MS / 1000} s, last answer: ${status ?? 'none'}`;
};

const stop = async (child: ChildProcess): Promise<string | null> => {
  const deadline = Date.now() + STOP_TIMEOUT_MS;

  child.kill('SIGTERM');

  while (isRunning(child) && Date.now() < deadline) {
    await sleep(POLL_INTERVAL_MS);
  }

  if (isRunning(child)) {
    child.kill('SIGKILL');

    return `did not stop in ${STOP_TIMEOUT_MS / 1000} s after SIGTERM`;
  }

  return null;
};

const checkApp = async (app: string): Promise<ICheckResult> => {
  const envFile = join(ROOT, 'env/apps', app, '.env.test');
  const { PORT, API_PREFIX } = parse(readFileSync(envFile));
  const url = `http://127.0.0.1:${PORT}/${API_PREFIX}/health/ready`;

  if ((await readStatus(url)) !== null) {
    return { app, failure: `port ${PORT} is already taken`, output: '' };
  }

  const child = spawn('node', [`--env-file=${envFile}`, `dist/apps/${app}/main.js`], {
    cwd: ROOT,
    env: { ...process.env, NODE_ENV: 'test', PORT, API_PREFIX, LOG_LEVEL: 'info' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const chunks: Buffer[] = [];

  child.stdout.on('data', (chunk: Buffer) => chunks.push(chunk));
  child.stderr.on('data', (chunk: Buffer) => chunks.push(chunk));

  const readyFailure = await waitForReady(child, url);
  const stopFailure = isRunning(child) ? await stop(child) : null;

  return {
    app,
    failure: readyFailure ?? stopFailure,
    output: Buffer.concat(chunks).toString('utf8'),
  };
};

for (const app of APPS) {
  const { failure, output } = await checkApp(app);

  if (failure === null) {
    process.stdout.write(`${app}: ready\n`);
  } else {
    process.stderr.write(`${app}: ${failure}\n${output}\n`);
    process.exitCode = 1;
  }
}
