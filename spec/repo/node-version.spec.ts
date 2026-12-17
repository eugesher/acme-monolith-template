import {
  dockerfile,
  imageVersions,
  nodeVersionViolations,
  nvmrcVersion,
} from '../support/repo/node-version';

describe('node version', () => {
  it('is the same full version in .nvmrc and in every node image of the Dockerfile', () => {
    expect(nodeVersionViolations(nvmrcVersion(), imageVersions(dockerfile()))).toEqual([]);
  });

  describe('the rule itself', () => {
    it('reads the version of every node image and skips the other images', () => {
      const versions = imageVersions(
        [
          'FROM node:26.13.1-alpine AS builder',
          'FROM --platform=linux/amd64 node:26.14.0',
          'FROM node',
          'FROM nginx:1.29.0-alpine',
          'COPY --from=builder /app ./',
        ].join('\n'),
      );

      expect(versions).toEqual(['26.13.1', '26.14.0', 'latest']);
    });

    it('accepts one full version everywhere', () => {
      expect(nodeVersionViolations('26.13.1', ['26.13.1', '26.13.1'])).toEqual([]);
    });

    it('rejects a version that is not full', () => {
      expect(nodeVersionViolations('26', ['26'])).toEqual(['.nvmrc holds 26, not a full version']);
    });

    it('rejects an image with another version', () => {
      expect(nodeVersionViolations('26.13.1', ['26.13.1', '26.14.0'])).toEqual([
        'Dockerfile uses node 26.14.0, .nvmrc holds 26.13.1',
      ]);
    });

    it('rejects a Dockerfile without a node image', () => {
      expect(nodeVersionViolations('26.13.1', [])).toEqual(['Dockerfile has no node image']);
    });
  });
});
