import { ValueObject } from '@acme-libs/domain';
import type { Nullable } from '@acme-libs/toolkit';

export class PasswordValue extends ValueObject<{ text: string }> {
  public static readonly MIN_LENGTH = 12;
  public static readonly MAX_LENGTH = 256;

  private static readonly VARIATION_SELECTORS = /[\uFE0E\uFE0F]/g;

  public get text(): string {
    return this.props.text;
  }

  public static create(text: string): Nullable<PasswordValue> {
    const { length } = Array.from(text.replace(PasswordValue.VARIATION_SELECTORS, ''));

    return length >= PasswordValue.MIN_LENGTH && length <= PasswordValue.MAX_LENGTH
      ? new PasswordValue({ text })
      : null;
  }
}
