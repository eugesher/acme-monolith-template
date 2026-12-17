export interface INoteGetRevisionsSnapshot {
  readonly id: string;
  readonly noteId: string;
  readonly noteVersion: number;
  readonly titleBefore: string;
  readonly titleAfter: string;
  readonly bodyBefore: string;
  readonly bodyAfter: string;
  readonly editorId: string;
  readonly correlationId: string;
  readonly recordedAt: string;
}
