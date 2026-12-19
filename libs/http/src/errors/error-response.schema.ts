import { getSchemaPath, type SchemaObject } from '@nestjs/swagger';
import type { Type } from '@nestjs/common';

import type { Maybe } from '@acme-libs/toolkit';

import { StrictValidationPipe } from '../validation/strict-validation.pipe';
import { ErrorResponseDto } from './error.response.dto';
import { ValidationFailedDetailsResponseDto } from './validation-failed-details.response.dto';

export class ErrorResponseSchema {
  public static readonly CODE_LIST = /^[A-Z][A-Z_]*(, [A-Z][A-Z_]*)*$/;

  private static readonly SHARED_DETAILS: Readonly<Partial<Record<string, Type<unknown>>>> = {
    [StrictValidationPipe.CODE]: ValidationFailedDetailsResponseDto,
  };

  public static detailsModels(): Type<unknown>[] {
    return Object.values(ErrorResponseSchema.SHARED_DETAILS).filter(
      (model): model is Type<unknown> => model !== undefined,
    );
  }

  public static of(
    codes: readonly string[],
    details: Readonly<Partial<Record<string, Type<unknown>>>> = {},
  ): SchemaObject {
    const detailed = codes.flatMap((code) => {
      const model = details[code] ?? ErrorResponseSchema.SHARED_DETAILS[code];

      return model === undefined ? [] : [{ code, model }];
    });

    return {
      allOf: [
        { $ref: getSchemaPath(ErrorResponseDto) },
        {
          type: 'object',
          properties: {
            code: { type: 'string', enum: [...codes] },
            ...ErrorResponseSchema.detailsOf(codes, detailed),
          },
        },
      ],
    };
  }

  public static addCodes(schema: SchemaObject, codes: readonly string[]): void {
    const own = schema.allOf?.[1] as Maybe<SchemaObject>;
    const code = own?.properties?.code as Maybe<SchemaObject>;

    const current = code?.enum as Maybe<string[]>;

    if (code !== undefined && current !== undefined) {
      code.enum = [...new Set([...current, ...codes])];
    }
  }

  private static detailsOf(
    codes: readonly string[],
    detailed: { code: string; model: Type<unknown> }[],
  ): Record<string, SchemaObject> {
    if (detailed.length === 0) {
      return {
        details: { type: 'object', nullable: true, description: 'Always null for these codes' },
      };
    }

    const models = [...new Set(detailed.map(({ model }) => model))];
    const refs = models.map((model) => ({ $ref: getSchemaPath(model) }));
    const named = detailed.map(({ code, model }) => `${code}: ${model.name}`).join('; ');
    const rest = codes.length > detailed.length ? '; null for the other codes' : '';

    return {
      details: {
        ...(refs.length === 1 ? { allOf: refs } : { oneOf: refs }),
        nullable: codes.length > detailed.length,
        description: `${named}${rest}`,
      },
    };
  }
}
