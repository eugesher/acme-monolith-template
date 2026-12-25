import { IdempotencyStatusEnum } from '@acme-core/domain/idempotency';

import { IdempotencyKeyAggregate } from '../idempotency-key.aggregate';
import type { IIdempotencyKeyReconstitute } from '../../types';

describe('IdempotencyKeyAggregate', () => {
  let record: IIdempotencyKeyReconstitute;

  beforeEach(() => {
    record = {
      id: '7',
      scope: 'customer:101',
      key: 'key-1',
      requestFingerprint: 'abc',
      status: IdempotencyStatusEnum.IN_FLIGHT,
      responseBody: null,
    };
  });

  describe('initCandidate', () => {
    it('initializes an in-flight key candidate without a stored response', () => {
      const candidate = IdempotencyKeyAggregate.initCandidate({
        scope: 'customer:101',
        key: 'key-1',
        requestFingerprint: 'abc',
      });

      expect(candidate).toEqual({
        scope: 'customer:101',
        key: 'key-1',
        requestFingerprint: 'abc',
        status: 'in_flight',
        responseBody: null,
      });
    });

    it('accepts a key of 128 characters', () => {
      const candidate = IdempotencyKeyAggregate.initCandidate({
        scope: 'customer:101',
        key: 'k'.repeat(128),
        requestFingerprint: 'abc',
      });

      expect(candidate.key).toHaveLength(128);
    });

    it.each([
      ['an empty key', '', 'IdempotencyKey.key is required'],
      [
        'a key longer than 128',
        'k'.repeat(129),
        'IdempotencyKey.key must be at most 128 characters',
      ],
    ])('refuses %s', (_case, key, message) => {
      expect(() =>
        IdempotencyKeyAggregate.initCandidate({
          scope: 'customer:101',
          key,
          requestFingerprint: 'abc',
        }),
      ).toThrow(message);
    });
  });

  describe('toSnapshot', () => {
    it('answers every field of the stored key', () => {
      const idempotencyKey = IdempotencyKeyAggregate.reconstitute(record);

      expect(idempotencyKey.toSnapshot()).toEqual(record);
    });
  });

  describe('reconstitute', () => {
    it.each([
      ['key', { key: '' }],
      ['key', { key: 'k'.repeat(129) }],
      ['status', { status: 'Completed' as never }],
    ])('refuses a stored %s the rules refuse with a fault of the server', (field, change) => {
      const reconstitute = () => IdempotencyKeyAggregate.reconstitute({ ...record, ...change });

      expect(reconstitute).toThrow(
        `Idempotency key ${record.id} is stored with an invalid ${field}`,
      );
      expect(reconstitute).not.toThrow(
        expect.objectContaining({ code: expect.any(String) as string }) as Error,
      );
    });
  });

  describe('isSameRequest', () => {
    it('is true for the fingerprint the key was claimed with', () => {
      const idempotencyKey = IdempotencyKeyAggregate.reconstitute(record);

      expect(idempotencyKey.isSameRequest('abc')).toBe(true);
    });

    it('is false for another fingerprint', () => {
      const idempotencyKey = IdempotencyKeyAggregate.reconstitute(record);

      expect(idempotencyKey.isSameRequest('xyz')).toBe(false);
    });
  });

  describe('isCompleted', () => {
    it('is true once the key is completed with a response', () => {
      const idempotencyKey = IdempotencyKeyAggregate.reconstitute({
        ...record,
        status: IdempotencyStatusEnum.COMPLETED,
        responseBody: '{"id":"12"}',
      });

      expect(idempotencyKey.isCompleted).toBe(true);
    });

    it('is false while the key is in flight', () => {
      const idempotencyKey = IdempotencyKeyAggregate.reconstitute(record);

      expect(idempotencyKey.isCompleted).toBe(false);
    });

    it('is false for a completed key that lost its response', () => {
      const idempotencyKey = IdempotencyKeyAggregate.reconstitute({
        ...record,
        status: IdempotencyStatusEnum.COMPLETED,
      });

      expect(idempotencyKey.isCompleted).toBe(false);
    });
  });

  describe('response', () => {
    it('answers the stored response parsed back', () => {
      const idempotencyKey = IdempotencyKeyAggregate.reconstitute({
        ...record,
        status: IdempotencyStatusEnum.COMPLETED,
        responseBody: '{"id":"12"}',
      });

      expect(idempotencyKey.response).toEqual({ id: '12' });
    });

    it('answers null for a key without a stored response', () => {
      const idempotencyKey = IdempotencyKeyAggregate.reconstitute(record);

      expect(idempotencyKey.response).toBeNull();
    });
  });

  describe('complete', () => {
    it('completes the key with the response as JSON', () => {
      const idempotencyKey = IdempotencyKeyAggregate.reconstitute(record);

      const isCompleted = idempotencyKey.complete({ id: '12', sku: 'A-1' });

      expect(isCompleted).toBe(true);
      expect(idempotencyKey.isCompleted).toBe(true);
      expect(idempotencyKey.toSnapshot()).toEqual({
        ...record,
        status: 'completed',
        responseBody: '{"id":"12","sku":"A-1"}',
      });
    });

    it('answers false for a completed key and keeps its response', () => {
      const idempotencyKey = IdempotencyKeyAggregate.reconstitute({
        ...record,
        status: IdempotencyStatusEnum.COMPLETED,
        responseBody: '{"id":"12"}',
      });

      const isCompleted = idempotencyKey.complete({ id: '13' });

      expect(isCompleted).toBe(false);
      expect(idempotencyKey.response).toEqual({ id: '12' });
    });
  });
});
