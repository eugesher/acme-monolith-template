export interface ILedgerAppendEntryCandidateInit {
  operationKey: string;
  subjectType: string;
  subjectId: string;
  action: string;
  actorType: string;
  actorId: string;
  payload: Record<string, unknown>;
  correlationId: string;
  occurredAt: string;
}
