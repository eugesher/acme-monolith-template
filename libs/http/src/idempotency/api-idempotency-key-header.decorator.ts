import { ApiHeader } from '@nestjs/swagger';

import { IDEMPOTENCY_KEY_MAX_LENGTH } from '@acme-libs/kernel';

import { IdempotencyKeyHelper } from './idempotency-key.helper';

export const ApiIdempotencyKeyHeader = (): MethodDecorator & ClassDecorator =>
  ApiHeader({
    name: IdempotencyKeyHelper.HEADER,
    required: true,
    schema: { type: 'string', minLength: 1, maxLength: IDEMPOTENCY_KEY_MAX_LENGTH },
    description: `At most ${IDEMPOTENCY_KEY_MAX_LENGTH} characters; a missing key answers ${IdempotencyKeyHelper.REQUIRED_CODE} (400), a longer one ${IdempotencyKeyHelper.INVALID_CODE} (400)`,
  });
