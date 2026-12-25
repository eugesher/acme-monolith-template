import { Entity } from '../entity';

describe('Entity', () => {
  describe('id', () => {
    it('returns the id it was created with', () => {
      class ItemEntity extends Entity<number> {
        public constructor(id: number) {
          super(id);
        }
      }

      const item = new ItemEntity(7);

      expect(item.id).toBe(7);
    });
  });

  describe('stored', () => {
    class ItemEntity extends Entity {
      public readonly name: string;
      public readonly status: string;

      public constructor(name: string | null, status: string) {
        super('7');

        this.name = ItemEntity.stored('Item 7', 'name', name);
        this.status = ItemEntity.storedOneOf('Item 7', 'status', { OPEN: 'open' }, status);
      }
    }

    it('answers the value of the row', () => {
      const item = new ItemEntity('', 'open');

      expect(item.name).toBe('');
      expect(item.status).toBe('open');
    });

    it.each([
      ['name', null, 'open'],
      ['status', 'Lamp', 'Open'],
    ])('names the row and the field for an invalid %s', (field, name, status) => {
      expect(() => new ItemEntity(name, status)).toThrow(
        `Item 7 is stored with an invalid ${field}`,
      );
    });
  });
});
