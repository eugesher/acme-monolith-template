import { NoteAggregate } from '../note.aggregate';
import type { INoteCandidateInit, INoteReconstitute } from '../../types';

describe('NoteAggregate', () => {
  let proposal: INoteCandidateInit;
  let record: INoteReconstitute;

  beforeEach(() => {
    proposal = {
      subjectType: 'order',
      subjectId: ' 600 ',
      title: ' Delivery ',
      body: ' Call before delivery ',
      authorId: '7',
    };
    record = {
      id: '1',
      subjectType: 'order',
      subjectId: '600',
      title: 'Delivery',
      body: 'Call before delivery',
      authorId: '7',
      resolved: false,
      version: 3,
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
      updatedAt: new Date('2026-01-02T00:00:00.000Z'),
    };
  });

  describe('initCandidate', () => {
    it('answers an open note with its texts trimmed', () => {
      expect(NoteAggregate.initCandidate(proposal)).toEqual({
        subjectType: 'order',
        subjectId: '600',
        title: 'Delivery',
        body: 'Call before delivery',
        authorId: '7',
        resolved: false,
      });
    });

    it.each([
      ['an absent title', undefined],
      ['a blank title', '  '],
    ])('takes the body for %s', (_case, title) => {
      const candidate = NoteAggregate.initCandidate({ ...proposal, title });

      expect(candidate.title).toBe('Call before delivery');
    });

    it('cuts the title taken from the body at 100 characters, without a space at the end', () => {
      const body = `${'🔑'.repeat(99)} and more`;

      const candidate = NoteAggregate.initCandidate({ ...proposal, title: undefined, body });

      expect(candidate.title).toBe('🔑'.repeat(99));
    });

    it.each([
      ['a subject type of 64 characters', { subjectType: 's'.repeat(64) }],
      ['a subject id of 64 characters', { subjectId: '🔑'.repeat(64) }],
      ['a title of 100 characters', { title: '🔑'.repeat(100) }],
      ['a body of 4000 characters', { body: '🔑'.repeat(4000) }],
    ])('accepts %s', (_case, change) => {
      expect(NoteAggregate.initCandidate({ ...proposal, ...change })).toMatchObject(change);
    });

    it.each([
      [
        'a subject type with a capital letter',
        { subjectType: 'Order' },
        'NOTE_SUBJECT_INVALID',
        'Note.subjectType must be 2 to 64 lowercase letters and dashes, starting with a letter',
      ],
      [
        'a blank subject id',
        { subjectId: ' ' },
        'NOTE_SUBJECT_INVALID',
        'Note.subjectId must be a non-empty string of at most 64 characters',
      ],
      [
        'a subject id of 65 characters',
        { subjectId: '6'.repeat(65) },
        'NOTE_SUBJECT_INVALID',
        'Note.subjectId must be a non-empty string of at most 64 characters',
      ],
      [
        'a title of 101 characters',
        { title: 't'.repeat(101) },
        'NOTE_TITLE_INVALID',
        'Note.title must be a non-empty string of at most 100 characters',
      ],
      [
        'a blank body',
        { body: ' ' },
        'NOTE_BODY_INVALID',
        'Note.body must be a non-empty string of at most 4000 characters',
      ],
      [
        'a body of 4001 characters',
        { body: 'b'.repeat(4001) },
        'NOTE_BODY_INVALID',
        'Note.body must be a non-empty string of at most 4000 characters',
      ],
    ])('refuses %s', (_case, change, code, message) => {
      expect(() => NoteAggregate.initCandidate({ ...proposal, ...change })).toThrow(
        expect.objectContaining({ code, message }) as Error,
      );
    });
  });

  describe('reconstitute', () => {
    it('answers the note as it was stored, with nothing to write', () => {
      const note = NoteAggregate.reconstitute(record);

      expect(note.toSnapshot()).toEqual({
        id: '1',
        subjectType: 'order',
        subjectId: '600',
        title: 'Delivery',
        body: 'Call before delivery',
        authorId: '7',
        resolved: false,
        version: 3,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-02T00:00:00.000Z',
      });
      expect(note.pendingChanges).toBeNull();
    });

    it.each([0, -1, 1.5])('refuses the version %d with NOTE_VERSION_INVALID', (version) => {
      expect(() => NoteAggregate.reconstitute({ ...record, version })).toThrow(
        expect.objectContaining({
          code: 'NOTE_VERSION_INVALID',
          message: `Note.version must be a positive integer, got ${version}`,
        }) as Error,
      );
    });

    it.each([
      ['subjectType', { subjectType: 'Order' }],
      ['subjectId', { subjectId: ' ' }],
      ['title', { title: ' ' }],
      ['body', { body: ' ' }],
    ])('refuses a stored %s the rules refuse with a fault of the server', (field, change) => {
      const reconstitute = () => NoteAggregate.reconstitute({ ...record, ...change });

      expect(reconstitute).toThrow(`Note 1 is stored with an invalid ${field}`);
      expect(reconstitute).not.toThrow(
        expect.objectContaining({ code: expect.any(String) as string }) as Error,
      );
    });
  });

  describe('update', () => {
    it('takes the new texts, keeps the version as it was read and leaves a revision to write', () => {
      const note = NoteAggregate.reconstitute(record);

      const isUpdated = note.update({ title: ' Address ', body: ' Back door ', editorId: '8' });

      expect(isUpdated).toBe(true);
      expect(note.toSnapshot()).toMatchObject({ title: 'Address', body: 'Back door', version: 3 });
      expect(note.pendingChanges).toEqual({
        titleBefore: 'Delivery',
        titleAfter: 'Address',
        bodyBefore: 'Call before delivery',
        bodyAfter: 'Back door',
        editorId: '8',
      });
    });

    it.each([
      ['an absent title', undefined],
      ['a blank title', ' '],
    ])('keeps the title for %s', (_case, title) => {
      const note = NoteAggregate.reconstitute(record);

      expect(note.update({ title, body: 'Back door', editorId: '7' })).toBe(true);
      expect(note.toSnapshot()).toMatchObject({ title: 'Delivery', body: 'Back door' });
    });

    it.each([
      ['no texts', { title: undefined, body: undefined }],
      [
        'the same texts with spaces around',
        { title: ' Delivery ', body: ' Call before delivery ' },
      ],
    ])('changes nothing for %s', (_case, texts) => {
      const note = NoteAggregate.reconstitute(record);

      expect(note.update({ ...texts, editorId: '7' })).toBe(false);
      expect(note.pendingChanges).toBeNull();
    });

    it.each([
      ['a blank body', { title: 'Address', body: ' ' }, 'NOTE_BODY_INVALID'],
      [
        'a title of 101 characters',
        { title: 't'.repeat(101), body: 'Back door' },
        'NOTE_TITLE_INVALID',
      ],
    ])('refuses %s and keeps both texts', (_case, texts, code) => {
      const note = NoteAggregate.reconstitute(record);

      expect(() => note.update({ ...texts, editorId: '7' })).toThrow(
        expect.objectContaining({ code }) as Error,
      );
      expect(note.toSnapshot()).toMatchObject({ title: 'Delivery', body: 'Call before delivery' });
      expect(note.pendingChanges).toBeNull();
    });

    it('refuses a resolved note with NOTE_RESOLVED, even when nothing would change', () => {
      const note = NoteAggregate.reconstitute({ ...record, resolved: true });

      expect(() => note.update({ title: undefined, body: undefined, editorId: '7' })).toThrow(
        expect.objectContaining({ code: 'NOTE_RESOLVED' }) as Error,
      );
    });
  });

  describe('resolve', () => {
    it('resolves an open note without a revision', () => {
      const note = NoteAggregate.reconstitute(record);

      expect(note.resolve()).toBe(true);
      expect(note.toSnapshot()).toMatchObject({ resolved: true, version: 3 });
      expect(note.pendingChanges).toBeNull();
    });

    it('changes nothing for a resolved note', () => {
      const note = NoteAggregate.reconstitute({ ...record, resolved: true });

      expect(note.resolve()).toBe(false);
    });
  });
});
