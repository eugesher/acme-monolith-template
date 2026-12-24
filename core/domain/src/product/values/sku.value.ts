import { ValueObject } from '@acme-libs/domain';
import type { Nullable } from '@acme-libs/toolkit';

export class SkuValue extends ValueObject<{ code: string }> {
  public static readonly PATTERN = /^[A-Z0-9][A-Z0-9-]{2,63}$/;

  public get code(): string {
    return this.props.code;
  }

  public static create(code: string): Nullable<SkuValue> {
    return SkuValue.PATTERN.test(code) ? new SkuValue({ code }) : null;
  }
}
