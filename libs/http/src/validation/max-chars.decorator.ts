import { ValidateBy, type ValidationOptions } from 'class-validator';

export const MaxChars = (max: number, options?: ValidationOptions): PropertyDecorator =>
  ValidateBy(
    {
      name: 'maxLength',
      constraints: [max],
      validator: {
        validate: (value: unknown): boolean =>
          typeof value === 'string' && Array.from(value).length <= max,
        defaultMessage: (): string =>
          '$property must be shorter than or equal to $constraint1 characters',
      },
    },
    options,
  );
