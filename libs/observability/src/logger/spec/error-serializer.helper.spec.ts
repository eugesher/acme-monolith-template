import { stdSerializers } from 'pino';

import { ErrorSerializerHelper } from '../error-serializer.helper';

describe('ErrorSerializerHelper', () => {
  describe('serialize', () => {
    it('keeps the code, the key and the stack of a query failure without its SQL and values', () => {
      const sqlMessage = "Duplicate entry 'ann@example.com' for key 'customer.uq_customer_email'";
      const driverFields = {
        code: 'ER_DUP_ENTRY',
        errno: 1062,
        sqlState: '23000',
        sqlMessage,
        sql: "INSERT INTO customer (email) VALUES ('ann@example.com')",
      };
      const error = Object.assign(new Error(sqlMessage), {
        query: 'INSERT INTO customer (email) VALUES (?)',
        parameters: ['ann@example.com'],
        driverError: Object.assign(new Error(sqlMessage), driverFields),
        ...driverFields,
      });
      const serialized = stdSerializers.err(error);

      const result = ErrorSerializerHelper.serialize(serialized);

      expect(result).toEqual({
        type: 'Error',
        message: 'ER_DUP_ENTRY on customer.uq_customer_email',
        stack: expect.stringMatching(
          /^Error: ER_DUP_ENTRY on customer\.uq_customer_email\n\s+at /,
        ) as string,
        code: 'ER_DUP_ENTRY',
        errno: 1062,
        sqlState: '23000',
      });
      expect(JSON.stringify(result)).not.toContain('ann@example.com');
    });

    it.each([
      [
        "Duplicate entry 'o'neil@example.com' for key 'customer.uq_customer_email'",
        'ER_TEST on customer.uq_customer_email',
      ],
      [
        "Duplicate entry 'a for key 'b'' for key 'customer.uq_customer_email'",
        'ER_TEST on customer.uq_customer_email',
      ],
      ["Data too long for column 'email' at row 1", 'ER_TEST on email'],
      ["Incorrect integer value: 'secret' for column 'version' at row 1", 'ER_TEST on version'],
      [
        'Cannot add or update a child row: a foreign key constraint fails (`acme_db`.`order`, CONSTRAINT `fk_order_customer` FOREIGN KEY (`customer_id`) REFERENCES `customer` (`id`))',
        'ER_TEST on fk_order_customer',
      ],
      [
        'Cannot delete or update a parent row: a foreign key constraint fails (`acme_db`.`order`, CONSTRAINT `fk_order_customer` FOREIGN KEY (`customer_id`) REFERENCES `customer` (`id`))',
        'ER_TEST on fk_order_customer',
      ],
      ["You have an error in your SQL syntax near 'SELEC 'secret'' at line 1", 'ER_TEST'],
    ])('describes %p as %p', (sqlMessage, message) => {
      const error = Object.assign(new Error(sqlMessage), { code: 'ER_TEST', sqlMessage });
      const serialized = stdSerializers.err(error);

      const result = ErrorSerializerHelper.serialize(serialized);

      expect(result.message).toBe(message);
      expect(result.stack).not.toContain(sqlMessage);
    });

    it('leaves an error of another kind as is', () => {
      const error = Object.assign(new Error('connect ECONNREFUSED'), { code: 'ECONNREFUSED' });
      const serialized = stdSerializers.err(error);

      const result = ErrorSerializerHelper.serialize(serialized);

      expect(result).toBe(serialized);
    });
  });
});
