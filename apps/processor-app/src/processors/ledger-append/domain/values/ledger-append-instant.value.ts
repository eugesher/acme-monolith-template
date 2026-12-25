import { ValueObject } from '@acme-libs/domain';
import type { Nullable } from '@acme-libs/toolkit';

export class LedgerAppendInstantValue extends ValueObject<{ time: number }> {
  public static readonly EXPLICIT_ZONE = /(?:Z|[+-]\d{2}:?\d{2})$/;

  public get date(): Date {
    return new Date(this.props.time);
  }

  public static create(raw: string): Nullable<LedgerAppendInstantValue> {
    const time = Date.parse(raw);

    return LedgerAppendInstantValue.EXPLICIT_ZONE.test(raw) && !Number.isNaN(time)
      ? new LedgerAppendInstantValue({ time })
      : null;
  }
}
