import { readFileSync } from 'fs';
import * as path from 'path';

const ROOT: string = path.resolve(__dirname, '../../..');
const FULL_VERSION = /^\d+\.\d+\.\d+$/;
const NODE_IMAGE = /^FROM\s+(?:--\S+\s+)*node(?::(\S+))?(?:\s|$)/gim;

const readText = (file: string): string => readFileSync(path.join(ROOT, file), 'utf8');

export const nvmrcVersion = (): string => readText('.nvmrc').trim();

export const dockerfile = (): string => readText('Dockerfile');

export const imageVersions = (source: string): string[] =>
  [...source.matchAll(NODE_IMAGE)].map(([, tag = 'latest']) => tag.split('-')[0]);

export const nodeVersionViolations = (version: string, images: string[]): string[] => [
  ...(FULL_VERSION.test(version) ? [] : [`.nvmrc holds ${version}, not a full version`]),
  ...(images.length > 0 ? [] : ['Dockerfile has no node image']),
  ...images
    .filter((image) => image !== version)
    .map((image) => `Dockerfile uses node ${image}, .nvmrc holds ${version}`),
];
