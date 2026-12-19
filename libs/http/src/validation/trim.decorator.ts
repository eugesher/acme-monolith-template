import { Transform, type TransformFnParams } from 'class-transformer';

export const Trim = (): PropertyDecorator =>
  Transform((params: TransformFnParams): unknown =>
    typeof params.value === 'string' ? params.value.trim() : params.value,
  );
