export abstract class Entity<TId = string> {
  protected readonly _id: TId;

  public get id(): TId {
    return this._id;
  }

  protected constructor(id: TId) {
    this._id = id;
  }

  protected static stored<T>(row: string, field: string, value: T | null): T {
    if (value === null) {
      throw new Error(`${row} is stored with an invalid ${field}`);
    }

    return value;
  }

  protected static storedOneOf<T extends string>(
    row: string,
    field: string,
    words: Record<string, T>,
    value: T,
  ): T {
    return Entity.stored(row, field, Object.values(words).includes(value) ? value : null);
  }
}
