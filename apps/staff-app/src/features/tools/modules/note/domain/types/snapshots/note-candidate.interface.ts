export interface INoteCandidate {
  readonly subjectType: string;
  readonly subjectId: string;
  readonly title: string;
  readonly body: string;
  readonly authorId: string;
  readonly resolved: boolean;
}
