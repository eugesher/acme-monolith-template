import { BadRequestException, HttpStatus } from '@nestjs/common';

import { IDEMPOTENCY_KEY_MAX_LENGTH } from '@acme-libs/kernel';
import type { Maybe } from '@acme-libs/toolkit';

export class IdempotencyKeyHelper {
  public static readonly HEADER = 'Idempotency-Key';
  public static readonly REQUIRED_CODE = 'IDEMPOTENCY_KEY_REQUIRED';
  public static readonly INVALID_CODE = 'IDEMPOTENCY_KEY_INVALID';
  public static readonly IN_FLIGHT_CODE = 'IDEMPOTENCY_KEY_IN_FLIGHT';

  public static parse(header: Maybe<string | string[]>): string {
    const key = typeof header === 'string' ? header.trim() : '';

    if (key.length === 0) {
      throw new BadRequestException({
        statusCode: HttpStatus.BAD_REQUEST,
        message: 'The Idempotency-Key header is required for this operation',
        code: IdempotencyKeyHelper.REQUIRED_CODE,
      });
    }

    if (key.length > IDEMPOTENCY_KEY_MAX_LENGTH) {
      throw new BadRequestException({
        statusCode: HttpStatus.BAD_REQUEST,
        message: `The Idempotency-Key header must be at most ${IDEMPOTENCY_KEY_MAX_LENGTH} characters`,
        code: IdempotencyKeyHelper.INVALID_CODE,
      });
    }

    return key;
  }
}
