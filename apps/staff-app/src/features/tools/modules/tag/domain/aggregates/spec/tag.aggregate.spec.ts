import { TagAggregate } from '../tag.aggregate';
import type { ITagReconstitute } from '../../types';

describe('TagAggregate', () => {
  let record: ITagReconstitute;

  beforeEach(() => {
    record = {
      id: '300',
      name: 'fragile',
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
      updatedAt: new Date('2026-01-02T00:00:00.000Z'),
    };
  });

  describe('initCandidate', () => {
    it('answers the name trimmed', () => {
      expect(TagAggregate.initCandidate({ name: ' fragile ' })).toEqual({ name: 'fragile' });
    });

    it.each([
      ['a name of 64 characters', 'n'.repeat(64)],
      ['a name of 64 characters outside the basic plane', '🏷'.repeat(64)],
    ])('accepts %s', (_case, name) => {
      expect(TagAggregate.initCandidate({ name })).toEqual({ name });
    });

    it.each([
      ['a blank name', '  '],
      ['a name of 65 characters', 'n'.repeat(65)],
      ['a name of 65 characters outside the basic plane', '🏷'.repeat(65)],
    ])('refuses %s with TAG_NAME_INVALID', (_case, name) => {
      expect(() => TagAggregate.initCandidate({ name })).toThrow(
        expect.objectContaining({
          code: 'TAG_NAME_INVALID',
          message: 'Tag.name must be a non-empty string of at most 64 characters',
        }) as Error,
      );
    });
  });

  describe('reconstitute', () => {
    it('answers the tag as it was stored', () => {
      const tag = TagAggregate.reconstitute(record);

      expect(tag.toSnapshot()).toEqual({
        id: '300',
        name: 'fragile',
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-02T00:00:00.000Z',
      });
    });

    it.each([['name', { name: ' ' }]])(
      'refuses a stored %s the rules refuse with a fault of the server',
      (field, change) => {
        const reconstitute = () => TagAggregate.reconstitute({ ...record, ...change });

        expect(reconstitute).toThrow(`Tag 300 is stored with an invalid ${field}`);
        expect(reconstitute).not.toThrow(
          expect.objectContaining({ code: expect.any(String) as string }) as Error,
        );
      },
    );
  });

  describe('update', () => {
    it('renames the tag', () => {
      const tag = TagAggregate.reconstitute(record);

      expect(tag.update({ name: ' heavy ' })).toBe(true);
      expect(tag.toSnapshot().name).toBe('heavy');
    });

    it.each([
      ['an absent name', undefined],
      ['the same name', 'fragile'],
      ['the same name with spaces around it', ' fragile '],
    ])('changes nothing for %s', (_case, name) => {
      const tag = TagAggregate.reconstitute(record);

      expect(tag.update({ name })).toBe(false);
      expect(tag.toSnapshot().name).toBe('fragile');
    });

    it('refuses a blank name with TAG_NAME_INVALID and keeps the name', () => {
      const tag = TagAggregate.reconstitute(record);

      expect(() => tag.update({ name: ' ' })).toThrow(
        expect.objectContaining({ code: 'TAG_NAME_INVALID' }) as Error,
      );
      expect(tag.toSnapshot().name).toBe('fragile');
    });
  });
});
