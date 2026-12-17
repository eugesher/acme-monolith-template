export interface INoteSnapshot {
  readonly id: string;
  readonly subjectType: string;
  readonly subjectId: string;
  readonly title: string;
  readonly body: string;
  readonly authorId: string;
  readonly resolved: boolean;
  readonly version: number;
  readonly createdAt: string;
  readonly updatedAt: string;
}
