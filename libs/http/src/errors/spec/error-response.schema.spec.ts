import type { SchemaObject } from '@nestjs/swagger';

import { ErrorResponseSchema } from '../error-response.schema';
import { ValidationFailedDetailsResponseDto } from '../validation-failed-details.response.dto';
import { VersionDetailsResponseDto } from '../version-details.response.dto';

describe('ErrorResponseSchema', () => {
  const ERROR = { $ref: '#/components/schemas/ErrorResponseDto' };

  it('lists the details models every app shares', () => {
    expect(ErrorResponseSchema.detailsModels()).toEqual([ValidationFailedDetailsResponseDto]);
  });

  it('describes details as null when no code has a details model', () => {
    expect(ErrorResponseSchema.of(['ITEM_NOT_FOUND'])).toEqual({
      allOf: [
        ERROR,
        {
          type: 'object',
          properties: {
            code: { type: 'string', enum: ['ITEM_NOT_FOUND'] },
            details: {
              type: 'object',
              nullable: true,
              description: 'Always null for these codes',
            },
          },
        },
      ],
    });
  });

  it('refers to one details model and keeps null for the other codes', () => {
    expect(
      ErrorResponseSchema.of(['ITEM_VERSION_MISMATCH', 'ITEM_NOT_FOUND'], {
        ITEM_VERSION_MISMATCH: VersionDetailsResponseDto,
      }),
    ).toEqual({
      allOf: [
        ERROR,
        {
          type: 'object',
          properties: {
            code: { type: 'string', enum: ['ITEM_VERSION_MISMATCH', 'ITEM_NOT_FOUND'] },
            details: {
              allOf: [{ $ref: '#/components/schemas/VersionDetailsResponseDto' }],
              nullable: true,
              description:
                'ITEM_VERSION_MISMATCH: VersionDetailsResponseDto; null for the other codes',
            },
          },
        },
      ],
    });
  });

  it('offers one of the details models when the codes have several', () => {
    expect(
      ErrorResponseSchema.of(['VALIDATION_FAILED', 'ITEM_VERSION_MISMATCH'], {
        ITEM_VERSION_MISMATCH: VersionDetailsResponseDto,
      }),
    ).toEqual({
      allOf: [
        ERROR,
        {
          type: 'object',
          properties: {
            code: { type: 'string', enum: ['VALIDATION_FAILED', 'ITEM_VERSION_MISMATCH'] },
            details: {
              oneOf: [
                { $ref: '#/components/schemas/ValidationFailedDetailsResponseDto' },
                { $ref: '#/components/schemas/VersionDetailsResponseDto' },
              ],
              nullable: false,
              description:
                'VALIDATION_FAILED: ValidationFailedDetailsResponseDto; ITEM_VERSION_MISMATCH: VersionDetailsResponseDto',
            },
          },
        },
      ],
    });
  });

  it('adds new codes to the enum of the code once', () => {
    const schema = ErrorResponseSchema.of(['VALIDATION_FAILED', 'IF_MATCH_INVALID']);

    ErrorResponseSchema.addCodes(schema, ['IF_MATCH_INVALID', 'IDEMPOTENCY_KEY_REQUIRED']);

    expect((schema.allOf?.[1] as SchemaObject).properties?.code).toEqual({
      type: 'string',
      enum: ['VALIDATION_FAILED', 'IF_MATCH_INVALID', 'IDEMPOTENCY_KEY_REQUIRED'],
    });
  });

  it.each<[string, SchemaObject]>([
    ['a schema without allOf', { type: 'object' }],
    ['an allOf without its own part', { allOf: [ERROR] }],
    ['an own part without properties', { allOf: [ERROR, { type: 'object' }] }],
    [
      'a code without an enum',
      { allOf: [ERROR, { type: 'object', properties: { code: { type: 'string' } } }] },
    ],
  ])('leaves %s as it is', (_case, schema) => {
    const before: unknown = structuredClone(schema);

    ErrorResponseSchema.addCodes(schema, ['IF_MATCH_INVALID']);

    expect(schema).toEqual(before);
  });
});
