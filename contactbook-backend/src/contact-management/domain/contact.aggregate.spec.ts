import { ContactAggregate } from './contact.aggregate';

describe('ContactAggregate', () => {
  describe('create', () => {
    it('creates a contact with valid name', () => {
      const contact = ContactAggregate.create({
        id: 'id-1',
        name: 'Alice',
        tags: [],
      });
      expect(contact.id).toBe('id-1');
      expect(contact.name).toBe('Alice');
      expect(contact.tags).toEqual([]);
    });

    it('throws when name is empty', () => {
      expect(() =>
        ContactAggregate.create({ id: 'id-1', name: '', tags: [] }),
      ).toThrow('Contact name must not be empty');
    });

    it('throws when name is whitespace only', () => {
      expect(() =>
        ContactAggregate.create({ id: 'id-1', name: '   ', tags: [] }),
      ).toThrow('Contact name must not be empty');
    });

    it('deduplicates tags', () => {
      const contact = ContactAggregate.create({
        id: 'id-1',
        name: 'Bob',
        tags: ['friend', 'friend', 'colleague'],
      });
      expect(contact.tags).toEqual(['friend', 'colleague']);
    });
  });

  describe('update', () => {
    const base = ContactAggregate.create({
      id: 'id-1',
      name: 'Alice',
      email: 'alice@example.com',
      tags: ['friend'],
    });

    it('updates name', () => {
      const updated = base.update({ name: 'Alicia' });
      expect(updated.name).toBe('Alicia');
      expect(updated.id).toBe('id-1');
    });

    it('throws when updating to empty name', () => {
      expect(() => base.update({ name: '' })).toThrow('Contact name must not be empty');
    });

    it('preserves unchanged fields', () => {
      const updated = base.update({ phone: '+1234567890' });
      expect(updated.name).toBe('Alice');
      expect(updated.email).toBe('alice@example.com');
      expect(updated.phone).toBe('+1234567890');
    });

    it('deduplicates tags on update', () => {
      const updated = base.update({ tags: ['a', 'a', 'b'] });
      expect(updated.tags).toEqual(['a', 'b']);
    });
  });

  describe('reconstruct', () => {
    it('reconstructs without invariant check', () => {
      const now = new Date();
      const contact = ContactAggregate.reconstruct({
        id: 'id-1',
        name: 'Legacy',
        tags: [],
        createdAt: now,
        updatedAt: now,
      });
      expect(contact.name).toBe('Legacy');
    });
  });
});
