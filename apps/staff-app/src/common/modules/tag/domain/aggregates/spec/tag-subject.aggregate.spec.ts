import { TagSubjectAggregate } from '../tag-subject.aggregate';

describe('TagSubjectAggregate', () => {
  let tagSubject: TagSubjectAggregate;

  beforeEach(() => {
    tagSubject = TagSubjectAggregate.reconstitute({
      subjectType: 'product',
      subjectId: '100',
      tagIds: ['300', '301'],
    });
  });

  describe('reconstitute', () => {
    it('answers the tags as they were stored, with nothing to write', () => {
      expect(tagSubject.id).toEqual({ subjectType: 'product', subjectId: '100' });
      expect(tagSubject.toSnapshot()).toEqual({
        subjectType: 'product',
        subjectId: '100',
        tagIds: ['300', '301'],
      });
      expect(tagSubject.pendingChanges).toEqual({ addedTagIds: [], removedTagIds: [] });
    });
  });

  describe('replace', () => {
    it('takes the new tags once each and leaves only the difference to write', () => {
      const isReplaced = tagSubject.replace({
        tagIds: ['302', '301', '302'],
        knownTagIds: ['301', '302'],
      });

      expect(isReplaced).toBe(true);
      expect(tagSubject.toSnapshot().tagIds).toEqual(['302', '301']);
      expect(tagSubject.pendingChanges).toEqual({ addedTagIds: ['302'], removedTagIds: ['300'] });
    });

    it('answers false and changes nothing for the same tags in another order', () => {
      const isReplaced = tagSubject.replace({
        tagIds: ['301', '300', '301'],
        knownTagIds: ['300', '301'],
      });

      expect(isReplaced).toBe(false);
      expect(tagSubject.pendingChanges).toEqual({ addedTagIds: [], removedTagIds: [] });
    });

    it('removes every tag for an empty list', () => {
      expect(tagSubject.replace({ tagIds: [], knownTagIds: [] })).toBe(true);
      expect(tagSubject.pendingChanges).toEqual({
        addedTagIds: [],
        removedTagIds: ['300', '301'],
      });
    });

    it('refuses tags that do not exist, names each once in the order given and keeps the tags', () => {
      expect(() =>
        tagSubject.replace({ tagIds: ['999', '300', '998', '999'], knownTagIds: ['300'] }),
      ).toThrow(
        expect.objectContaining({
          code: 'TAG_SUBJECT_TAG_NOT_FOUND',
          message: 'Some of the tags do not exist',
          missingTagIds: ['999', '998'],
        }) as Error,
      );
      expect(tagSubject.pendingChanges).toEqual({ addedTagIds: [], removedTagIds: [] });
    });
  });
});
