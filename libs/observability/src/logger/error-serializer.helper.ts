import type { SerializedError } from 'pino';

interface ISerializedQueryError {
  type: string;
  message: string;
  stack: string;
  code: unknown;
  errno: unknown;
  sqlState: unknown;
}

export class ErrorSerializerHelper {
  private static readonly SUBJECT_PATTERNS = [
    /for (?:key|column) '([^']+)'(?: at row \d+)?$/,
    /^Cannot (?:add or update a child|delete or update a parent) row: .*CONSTRAINT `([^`]+)`/,
  ];

  public static serialize(error: SerializedError): SerializedError | ISerializedQueryError {
    if (typeof error.sqlMessage !== 'string') {
      return error;
    }

    const { type, code, errno, sqlState } = error as SerializedError & ISerializedQueryError;
    const message = ErrorSerializerHelper.describe(String(code), error.sqlMessage);
    const stack = error.stack.replaceAll(error.message, () => message);

    return { type, message, stack, code, errno, sqlState };
  }

  private static describe(code: string, sqlMessage: string): string {
    for (const pattern of ErrorSerializerHelper.SUBJECT_PATTERNS) {
      const subject = pattern.exec(sqlMessage)?.[1];

      if (subject !== undefined) {
        return `${code} on ${subject}`;
      }
    }

    return code;
  }
}
