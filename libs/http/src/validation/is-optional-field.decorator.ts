import { ValidateIf } from 'class-validator';

export const IsOptionalField = (): PropertyDecorator =>
  ValidateIf((_object: object, value: unknown) => value !== undefined);
