import { ValueObject } from '@acme-libs/domain';
import type { Nullable } from '@acme-libs/toolkit';

export class ProductNameValue extends ValueObject<{ text: string }> {
  public static readonly MIN_LENGTH = 1;
  public static readonly MAX_LENGTH = 255;

  public get text(): string {
    return this.props.text;
  }

  public static create(raw: string): Nullable<ProductNameValue> {
    const text = raw.trim();
    const { length } = Array.from(text);

    return length >= ProductNameValue.MIN_LENGTH && length <= ProductNameValue.MAX_LENGTH
      ? new ProductNameValue({ text })
      : null;
  }
}
