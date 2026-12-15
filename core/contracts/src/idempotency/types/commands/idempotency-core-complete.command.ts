export interface IIdempotencyCoreCompleteCommand {
  scope: string;
  key: string;
  claimId: string;
  response: object;
}
