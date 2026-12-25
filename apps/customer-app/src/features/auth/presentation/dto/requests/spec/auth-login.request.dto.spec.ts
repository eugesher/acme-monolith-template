import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import { AuthLoginRequestDto } from '../auth-login.request.dto';

describe('AuthLoginRequestDto', () => {
  it('accepts an email and a password', () => {
    const dto = plainToInstance(AuthLoginRequestDto, {
      email: 'ann@example.com',
      password: 'secret',
    });

    const errors = validateSync(dto);

    expect(errors).toEqual([]);
  });

  it('accepts an email with a quoted name', () => {
    const dto = plainToInstance(AuthLoginRequestDto, {
      email: '"ann smith"@example.com',
      password: 'secret',
    });

    const errors = validateSync(dto);

    expect(errors).toEqual([]);
  });

  it('trims the email before it checks it and keeps the password as sent', () => {
    const dto = plainToInstance(AuthLoginRequestDto, {
      email: ' ann@example.com ',
      password: ' secret ',
    });

    const errors = validateSync(dto);

    expect(errors).toEqual([]);
    expect(dto).toMatchObject({ email: 'ann@example.com', password: ' secret ' });
  });

  it.each([
    ['a malformed email', { email: 'ann', password: 'secret' }, 'email', 'isEmail'],
    [
      'an email longer than 255',
      { email: `${'a'.repeat(244)}@example.com`, password: 'secret' },
      'email',
      'maxLength',
    ],
    ['an empty password', { email: 'ann@example.com', password: '' }, 'password', 'minLength'],
    [
      'a password longer than 256',
      { email: 'ann@example.com', password: 'p'.repeat(257) },
      'password',
      'maxLength',
    ],
    [
      'a password that is not a string',
      { email: 'ann@example.com', password: 42 },
      'password',
      'isString',
    ],
  ])('rejects %s', (_case, body, property, constraint) => {
    const dto = plainToInstance(AuthLoginRequestDto, body);

    const errors = validateSync(dto);

    expect(errors).toHaveLength(1);
    expect(errors[0].property).toBe(property);
    expect(Object.keys(errors[0].constraints ?? {})).toContain(constraint);
  });

  it('rejects a body without credentials on both fields', () => {
    const dto = plainToInstance(AuthLoginRequestDto, {});

    const errors = validateSync(dto);
    const properties = errors.map((error) => error.property);

    expect(properties).toEqual(['email', 'password']);
  });
});
