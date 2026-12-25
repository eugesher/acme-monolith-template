import { LedgerEntryAggregate } from '../ledger-entry.aggregate';
import type { ILedgerEntryCandidate } from '../../types';

describe('LedgerEntryAggregate', () => {
  describe('initCandidate', () => {
    it('trims the operation key and the action and reads the instant in UTC', () => {
      const candidate = LedgerEntryAggregate.initCandidate({
        operationKey: '  product-archived:12 ',
        subjectType: 'product',
        subjectId: '12',
        action: ' product-archived ',
        actorType: 'staff-user',
        actorId: '2',
        payload: { previousStatus: 'active' },
        occurredAt: '2026-01-01T03:00:00+03:00',
      });

      expect(candidate).toEqual({
        operationKey: 'product-archived:12',
        subjectType: 'product',
        subjectId: '12',
        action: 'product-archived',
        actorType: 'staff-user',
        actorId: '2',
        payload: { previousStatus: 'active' },
        occurredAt: new Date('2026-01-01T00:00:00.000Z'),
      });
    });

    it('keeps an entry of the system without an actor', () => {
      const candidate = LedgerEntryAggregate.initCandidate({
        operationKey: 'product-archived:12',
        subjectType: 'product',
        subjectId: '12',
        action: 'product-archived',
        actorType: 'system',
        actorId: null,
        payload: { previousStatus: 'active' },
        occurredAt: '2026-01-01T00:00:00.000Z',
      });

      expect(candidate).toMatchObject({ actorType: 'system', actorId: null });
    });

    it.each([
      [
        'a blank operation key',
        '  ',
        'product-archived',
        '2026-01-01T00:00:00.000Z',
        'LEDGER_APPEND_OPERATION_KEY_REQUIRED',
        'LedgerEntry.operationKey is required',
      ],
      [
        'a blank action',
        'product-archived:12',
        ' ',
        '2026-01-01T00:00:00.000Z',
        'LEDGER_APPEND_ACTION_REQUIRED',
        'LedgerEntry.action is required',
      ],
      [
        'a local time without a zone, which would be read in the server zone',
        'product-archived:12',
        'product-archived',
        '2026-01-01T00:00:00',
        'LEDGER_APPEND_INSTANT_INVALID',
        'occurredAt must be an ISO-8601 instant with an explicit timezone offset, got 2026-01-01T00:00:00',
      ],
      [
        'a zoned value that is not a date',
        'product-archived:12',
        'product-archived',
        'not-a-dateZ',
        'LEDGER_APPEND_INSTANT_INVALID',
        'occurredAt is not a valid instant: not-a-dateZ',
      ],
    ])('rejects %s with %s', (_case, operationKey, action, occurredAt, code, message) => {
      const initCandidate = (): ILedgerEntryCandidate =>
        LedgerEntryAggregate.initCandidate({
          operationKey,
          subjectType: 'product',
          subjectId: '12',
          action,
          actorType: 'staff-user',
          actorId: '2',
          payload: {},
          occurredAt,
        });

      expect(initCandidate).toThrow(expect.objectContaining({ code, message }) as Error);
    });
  });

  describe('reconstitute', () => {
    it('refuses a stored entry without an operation key with a fault of the server', () => {
      const reconstitute = () =>
        LedgerEntryAggregate.reconstitute({ id: '4210', operationKey: ' ' });

      expect(reconstitute).toThrow('Ledger entry 4210 is stored with an invalid operationKey');
      expect(reconstitute).not.toThrow(
        expect.objectContaining({ code: expect.any(String) as string }) as Error,
      );
    });
  });

  describe('toSnapshot', () => {
    it('answers the id and the operation key of the stored entry', () => {
      const ledgerEntry = LedgerEntryAggregate.reconstitute({
        id: '4210',
        operationKey: 'product-archived:12:2',
      });

      expect(ledgerEntry.toSnapshot()).toEqual({
        id: '4210',
        operationKey: 'product-archived:12:2',
      });
    });
  });
});
