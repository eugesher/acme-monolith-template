import { HttpStatus } from '@nestjs/common';
import { ApiResponse } from '@nestjs/swagger';

import { ErrorResponseDto } from './error.response.dto';

export const ApiOverloadResponse = (): MethodDecorator & ClassDecorator =>
  ApiResponse({
    status: HttpStatus.SERVICE_UNAVAILABLE,
    type: ErrorResponseDto,
    description: HttpStatus[HttpStatus.SERVICE_UNAVAILABLE],
  });
