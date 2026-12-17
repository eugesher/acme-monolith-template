import { ValidateBy, type ValidationArguments } from 'class-validator';

export const RequiresField = (field: string): PropertyDecorator =>
  ValidateBy(
    {
      name: 'requiresField',
      validator: {
        validate: (_value: unknown, args?: ValidationArguments) =>
          (args?.object as Record<string, unknown>)[field] !== undefined,
      },
    },
    { message: `$property needs ${field}` },
  );
