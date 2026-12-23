export interface IIdempotencyCoreRunView<TResponse> {
  response: TResponse;
  isReplayed: boolean;
}
