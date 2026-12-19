import { HttpStatus } from '@nestjs/common';

import { ApiErrorResponses } from '../api-error-responses.decorator';
import { ErrorResponseDto } from '../error.response.dto';
import { ValidationFailedDetailsResponseDto } from '../validation-failed-details.response.dto';
import { VersionDetailsResponseDto } from '../version-details.response.dto';

describe('ApiErrorResponses', () => {
  const ERROR = { $ref: '#/components/schemas/ErrorResponseDto' };
  const NO_DETAILS = {
    type: 'object',
    nullable: true,
    description: 'Always null for these codes',
  };

  it('documents one error response per status, with its codes as an enum', () => {
    class ItemController {
      @ApiErrorResponses({
        filterStatus: {
          ITEM_NOT_FOUND: HttpStatus.NOT_FOUND,
          ITEM_ARCHIVED: HttpStatus.CONFLICT,
          ITEM_NAME_TAKEN: HttpStatus.CONFLICT,
        },
        codes: ['ITEM_NAME_TAKEN', 'ITEM_NOT_FOUND', 'ITEM_ARCHIVED'],
      })
      public rename(this: void): string {
        return 'renamed';
      }
    }

    const responses: unknown = Reflect.getMetadata(
      'swagger/apiResponse',
      ItemController.prototype.rename,
    );

    expect(responses).toEqual({
      404: {
        description: 'ITEM_NOT_FOUND',
        isArray: undefined,
        type: undefined,
        schema: {
          allOf: [
            ERROR,
            {
              type: 'object',
              properties: {
                code: { type: 'string', enum: ['ITEM_NOT_FOUND'] },
                details: NO_DETAILS,
              },
            },
          ],
        },
      },
      409: {
        description: 'ITEM_NAME_TAKEN, ITEM_ARCHIVED',
        isArray: undefined,
        type: undefined,
        schema: {
          allOf: [
            ERROR,
            {
              type: 'object',
              properties: {
                code: { type: 'string', enum: ['ITEM_NAME_TAKEN', 'ITEM_ARCHIVED'] },
                details: NO_DETAILS,
              },
            },
          ],
        },
      },
    });
  });

  it('names VALIDATION_FAILED first among the codes of 400, with the refused fields', () => {
    class ItemController {
      @ApiErrorResponses({
        filterStatus: { ITEM_NAME_INVALID: HttpStatus.BAD_REQUEST },
        codes: ['ITEM_NAME_INVALID'],
      })
      public create(this: void): string {
        return 'created';
      }
    }

    const responses: unknown = Reflect.getMetadata(
      'swagger/apiResponse',
      ItemController.prototype.create,
    );

    expect(responses).toEqual({
      400: {
        description: 'VALIDATION_FAILED, ITEM_NAME_INVALID',
        isArray: undefined,
        type: undefined,
        schema: {
          allOf: [
            ERROR,
            {
              type: 'object',
              properties: {
                code: { type: 'string', enum: ['VALIDATION_FAILED', 'ITEM_NAME_INVALID'] },
                details: {
                  allOf: [{ $ref: '#/components/schemas/ValidationFailedDetailsResponseDto' }],
                  nullable: true,
                  description:
                    'VALIDATION_FAILED: ValidationFailedDetailsResponseDto; null for the other codes',
                },
              },
            },
          ],
        },
      },
    });
  });

  it('documents the details of each code that carries them and registers their schemas', () => {
    class ItemController {
      @ApiErrorResponses({
        filterStatus: { ITEM_VERSION_MISMATCH: HttpStatus.PRECONDITION_FAILED },
        filterDetails: { ITEM_VERSION_MISMATCH: VersionDetailsResponseDto },
        codes: ['ITEM_VERSION_MISMATCH'],
      })
      public update(this: void): string {
        return 'updated';
      }
    }

    const responses: unknown = Reflect.getMetadata(
      'swagger/apiResponse',
      ItemController.prototype.update,
    );
    const models: unknown = Reflect.getMetadata(
      'swagger/apiExtraModels',
      ItemController.prototype.update,
    );

    expect(responses).toEqual({
      412: {
        description: 'ITEM_VERSION_MISMATCH',
        isArray: undefined,
        type: undefined,
        schema: {
          allOf: [
            ERROR,
            {
              type: 'object',
              properties: {
                code: { type: 'string', enum: ['ITEM_VERSION_MISMATCH'] },
                details: {
                  allOf: [{ $ref: '#/components/schemas/VersionDetailsResponseDto' }],
                  nullable: false,
                  description: 'ITEM_VERSION_MISMATCH: VersionDetailsResponseDto',
                },
              },
            },
          ],
        },
      },
    });
    expect(models).toEqual([
      ErrorResponseDto,
      VersionDetailsResponseDto,
      ValidationFailedDetailsResponseDto,
    ]);
  });
});
