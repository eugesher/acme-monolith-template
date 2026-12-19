import type { HttpStatus, Type } from '@nestjs/common';

export interface IApiErrorResponsesOptions<TCode extends string> {
  filterStatus: Readonly<Record<TCode, HttpStatus>>;
  filterDetails?: Readonly<Partial<Record<TCode, Type<unknown>>>>;
  codes: readonly TCode[];
}
