import { applyDecorators, HttpStatus, type Type } from '@nestjs/common';
import { ApiExtraModels, ApiResponse } from '@nestjs/swagger';

import { StrictValidationPipe } from '../validation/strict-validation.pipe';
import { ErrorResponseSchema } from './error-response.schema';
import { ErrorResponseDto } from './error.response.dto';
import type { IApiErrorResponsesOptions } from './api-error-responses.options';

export const ApiErrorResponses = <TCode extends string>(
  options: IApiErrorResponsesOptions<TCode>,
): MethodDecorator & ClassDecorator => {
  const { filterStatus, codes } = options;
  const filterDetails: Readonly<Partial<Record<string, Type<unknown>>>> =
    options.filterDetails ?? {};
  const answeredStatuses = codes.map((code) => filterStatus[code]);
  const distinctStatuses = [...new Set(answeredStatuses)];
  const detailsModels = [
    ...new Set(codes.flatMap((code) => filterDetails[code] ?? [])),
    ...ErrorResponseSchema.detailsModels(),
  ];

  const responses = distinctStatuses.map((status) => {
    const statusCodes = codes.filter((code) => filterStatus[code] === status);
    const describedCodes: string[] =
      status === HttpStatus.BAD_REQUEST ? [StrictValidationPipe.CODE, ...statusCodes] : statusCodes;
    const description = describedCodes.join(', ');
    const schema = ErrorResponseSchema.of(describedCodes, filterDetails);

    return ApiResponse({ status, description, schema });
  });

  return applyDecorators(ApiExtraModels(ErrorResponseDto, ...detailsModels), ...responses);
};
