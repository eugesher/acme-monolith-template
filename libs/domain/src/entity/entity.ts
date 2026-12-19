export abstract class Entity<TId = string> {
  protected readonly _id: TId;

  public get id(): TId {
    return this._id;
  }

  protected constructor(id: TId) {
    this._id = id;
  }
}
