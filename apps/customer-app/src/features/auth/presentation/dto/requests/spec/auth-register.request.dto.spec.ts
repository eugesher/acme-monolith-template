import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import { AuthRegisterRequestDto } from '../auth-register.request.dto';

describe('AuthRegisterRequestDto', () => {
  it('accepts an email and a password of 12 characters', () => {
    const dto = plainToInstance(AuthRegisterRequestDto, {
      email: 'eve@example.com',
      password: '123456789012',
    });

    const errors = validateSync(dto);

    expect(errors).toEqual([]);
  });

  it('accepts an email with a quoted name', () => {
    const dto = plainToInstance(AuthRegisterRequestDto, {
      email: '"ann smith"@example.com',
      password: 'long-enough-password',
    });

    const errors = validateSync(dto);

    expect(errors).toEqual([]);
  });

  it('trims the email before it checks it and keeps the password as sent', () => {
    const dto = plainToInstance(AuthRegisterRequestDto, {
      email: ' ann@example.com ',
      password: ' long-enough-password ',
    });

    const errors = validateSync(dto);

    expect(errors).toEqual([]);
    expect(dto).toMatchObject({ email: 'ann@example.com', password: ' long-enough-password ' });
  });

  it.each([
    ['a malformed email', { email: 'eve', password: 'long-enough-password' }, 'email', 'isEmail'],
    [
      'an email longer than 255',
      { email: `${'a'.repeat(244)}@example.com`, password: 'long-enough-password' },
      'email',
      'maxLength',
    ],
    [
      'a password shorter than 12',
      { email: 'eve@example.com', password: '12345678901' },
      'password',
      'minLength',
    ],
    [
      'a password longer than 256',
      { email: 'eve@example.com', password: 'p'.repeat(257) },
      'password',
      'maxLength',
    ],
    [
      'a password that is not a string',
      { email: 'eve@example.com', password: 123456789012 },
      'password',
      'isString',
    ],
  ])('rejects %s', (_case, body, property, constraint) => {
    const dto = plainToInstance(AuthRegisterRequestDto, body);

    const errors = validateSync(dto);

    expect(errors).toHaveLength(1);
    expect(errors[0].property).toBe(property);
    expect(Object.keys(errors[0].constraints ?? {})).toContain(constraint);
  });
});
