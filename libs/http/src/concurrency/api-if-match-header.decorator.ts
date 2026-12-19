import { ApiHeader } from '@nestjs/swagger';

import { IfMatchHelper } from './if-match.helper';

export const ApiIfMatchHeader = (): MethodDecorator & ClassDecorator =>
  ApiHeader({
    name: IfMatchHelper.HEADER,
    required: false,
    schema: { type: 'string', pattern: '^"?\\d+"?$', example: '"3"' },
    description: `The version as read, for optimistic concurrency; a value other than decimal digits, bare or quoted, answers ${IfMatchHelper.INVALID_CODE} (400)`,
  });
