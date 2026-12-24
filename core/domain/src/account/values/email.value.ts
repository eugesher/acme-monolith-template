import { isEmail } from 'class-validator';

import { ValueObject } from '@acme-libs/domain';
import type { Nullable } from '@acme-libs/toolkit';

export class EmailValue extends ValueObject<{ address: string }> {
  public static readonly MAX_LENGTH = 255;

  public get address(): string {
    return this.props.address;
  }

  public static create(raw: string): Nullable<EmailValue> {
    const address = raw.trim().toLowerCase();

    return isEmail(address) ? new EmailValue({ address }) : null;
  }
}
