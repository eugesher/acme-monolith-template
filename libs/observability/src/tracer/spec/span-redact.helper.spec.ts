import { SpanRedactHelper } from '../span-redact.helper';

describe('SpanRedactHelper', () => {
  describe('redact', () => {
    it('keeps the error status of a failed query without the MySQL text', () => {
      const span = {
        attributes: { 'db.system.name': 'mysql', 'db.query.text': 'INSERT INTO customer' },
        events: [],
        status: { code: 2, message: "Duplicate entry 'ann@example.com' for key 'uq'" },
      };

      SpanRedactHelper.redact(span as never);

      expect(span).toEqual({
        attributes: { 'db.system.name': 'mysql', 'db.query.text': 'INSERT INTO customer' },
        events: [],
        status: { code: 2 },
      });
    });

    it('puts the MySQL code in place of the MySQL text in a recorded exception', () => {
      const message = "Duplicate entry 'ann@example.com' for key 'uq'";
      const span = {
        attributes: {},
        events: [
          {
            name: 'exception',
            attributes: {
              'exception.type': 'ER_DUP_ENTRY',
              'exception.message': message,
              'exception.stacktrace': `QueryFailedError: ${message}\n    at query (a.js:1:1)`,
            },
          },
        ],
        status: { code: 2, message },
      };

      SpanRedactHelper.redact(span as never);

      expect(span).toEqual({
        attributes: {},
        events: [
          {
            name: 'exception',
            attributes: {
              'exception.type': 'ER_DUP_ENTRY',
              'exception.message': 'ER_DUP_ENTRY',
              'exception.stacktrace': 'QueryFailedError: ER_DUP_ENTRY\n    at query (a.js:1:1)',
            },
          },
        ],
        status: { code: 2 },
      });
    });

    it('leaves the errors of other kinds as they are', () => {
      const span = {
        attributes: { 'db.system.name': 'redis' },
        events: [
          { name: 'retry' },
          {
            name: 'exception',
            attributes: {
              'exception.type': 'ECONNREFUSED',
              'exception.message': 'connect ECONNREFUSED',
            },
          },
        ],
        status: { code: 2, message: 'connect ECONNREFUSED' },
      };
      const original = structuredClone(span);

      SpanRedactHelper.redact(span as never);

      expect(span).toEqual(original);
    });
  });
});
