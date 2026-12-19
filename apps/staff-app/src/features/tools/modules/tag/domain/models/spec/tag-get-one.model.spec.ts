import { TagGetOneModel } from '../tag-get-one.model';

describe('TagGetOneModel', () => {
  describe('toSnapshot', () => {
    it('answers a stored tag with ISO instants', () => {
      const tag = TagGetOneModel.reconstitute({
        id: '300',
        name: 'fragile',
        createdAt: new Date('2026-01-01T00:00:00.000Z'),
        updatedAt: new Date('2026-01-02T00:00:00.000Z'),
      });

      expect(tag.toSnapshot()).toEqual({
        id: '300',
        name: 'fragile',
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-02T00:00:00.000Z',
      });
    });
  });
});
