export interface ILedgerAppendProcessCommand {
  operationKey: string;
  subjectType: string;
  subjectId: string;
  action: string;
  actorType: string;
  actorId: string;
  payload: Record<string, unknown>;
  occurredAt: string;
}
