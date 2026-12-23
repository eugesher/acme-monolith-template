export abstract class ValueObject<TProps extends Record<string, unknown>> {
  protected readonly props: TProps;

  protected constructor(props: TProps) {
    this.props = Object.freeze({ ...props });
  }

  public equals(other: ValueObject<TProps>): boolean {
    return Object.entries(this.props).every(([name, value]) => Object.is(other.props[name], value));
  }
}
