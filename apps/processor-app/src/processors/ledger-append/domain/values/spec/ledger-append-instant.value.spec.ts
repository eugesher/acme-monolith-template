import { LedgerAppendInstantValue } from '../ledger-append-instant.value';

describe('LedgerAppendInstantValue', () => {
  describe('create', () => {
    it.each([
      ['2026-01-01T00:00:00.000Z', '2026-01-01T00:00:00.000Z'],
      ['2026-01-01T03:00:00+03:00', '2026-01-01T00:00:00.000Z'],
      ['2026-01-01T03:00:00+0300', '2026-01-01T00:00:00.000Z'],
      ['2025-12-31T19:00:00-05:00', '2026-01-01T00:00:00.000Z'],
    ])('reads %s as the instant %s', (raw, instant) => {
      expect(LedgerAppendInstantValue.create(raw)?.date.toISOString()).toBe(instant);
    });

    it.each([
      ['a local time, which would be read in the server zone', '2026-01-01T00:00:00'],
      ['a zoned value that is not a date', 'not-a-dateZ'],
    ])('answers null for %s', (_case, raw) => {
      expect(LedgerAppendInstantValue.create(raw)).toBeNull();
    });
  });
});
