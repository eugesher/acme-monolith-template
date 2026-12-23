import { ValueObject } from '@acme-libs/domain';
import type { Nullable } from '@acme-libs/toolkit';

export class RestockQuantityValue extends ValueObject<{ units: number }> {
  public static readonly MIN = 1;
  public static readonly MAX = 100_000;

  public get units(): number {
    return this.props.units;
  }

  public static create(units: number): Nullable<RestockQuantityValue> {
    return Number.isInteger(units) &&
      units >= RestockQuantityValue.MIN &&
      units <= RestockQuantityValue.MAX
      ? new RestockQuantityValue({ units })
      : null;
  }
}
