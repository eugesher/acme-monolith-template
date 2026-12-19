import {
  Injectable,
  type CallHandler,
  type ExecutionContext,
  type NestInterceptor,
  type ValidationError,
} from '@nestjs/common';
import { ROUTE_ARGS_METADATA } from '@nestjs/common/constants';
import { RouteParamtypes } from '@nestjs/common/enums/route-paramtypes.enum';
import type { Observable } from 'rxjs';

import { StrictValidationPipe } from './strict-validation.pipe';

@Injectable()
export class StrictInputInterceptor implements NestInterceptor {
  private static readonly BODY_METHODS = ['POST', 'PUT', 'PATCH'];

  public intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context
      .switchToHttp()
      .getRequest<{ method: string; query: unknown; body: unknown }>();
    const paramtypes = StrictInputInterceptor.paramtypesOf(context);
    const takesQuery = paramtypes.includes(RouteParamtypes.QUERY);
    const takesBody =
      paramtypes.includes(RouteParamtypes.BODY) ||
      !StrictInputInterceptor.BODY_METHODS.includes(request.method);
    const unknownFields = [
      ...(takesQuery ? [] : StrictInputInterceptor.keysOf(request.query)),
      ...(takesBody ? [] : StrictInputInterceptor.keysOf(request.body)),
    ];

    if (unknownFields.length > 0) {
      throw StrictValidationPipe.toException(
        unknownFields.map((field) => StrictInputInterceptor.toError(field)),
      );
    }

    return next.handle();
  }

  private static paramtypesOf(context: ExecutionContext): number[] {
    const args = (Reflect.getMetadata(
      ROUTE_ARGS_METADATA,
      context.getClass(),
      context.getHandler().name,
    ) ?? {}) as Record<string, unknown>;

    return Object.keys(args).map((key) => Number(key.split(':')[0]));
  }

  private static keysOf(value: unknown): string[] {
    return typeof value === 'object' && value !== null ? Object.keys(value) : [];
  }

  private static toError(property: string): ValidationError {
    return {
      property,
      constraints: { whitelistValidation: `property ${property} should not exist` },
      children: [],
    };
  }
}
