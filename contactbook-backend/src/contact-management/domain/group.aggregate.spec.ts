import { GroupAggregate } from './group.aggregate';

describe('GroupAggregate', () => {
  describe('create', () => {
    it('creates a group with valid name', () => {
      const group = GroupAggregate.create({ id: 'g-1', name: 'Clients' });
      expect(group.id).toBe('g-1');
      expect(group.name).toBe('Clients');
      expect(group.createdAt).toBeInstanceOf(Date);
    });

    it('trims whitespace from name', () => {
      const group = GroupAggregate.create({ id: 'g-1', name: '  Partners  ' });
      expect(group.name).toBe('Partners');
    });

    it('throws when name is empty', () => {
      expect(() => GroupAggregate.create({ id: 'g-1', name: '' })).toThrow(
        'Group name must not be empty',
      );
    });

    it('throws when name is whitespace only', () => {
      expect(() => GroupAggregate.create({ id: 'g-1', name: '   ' })).toThrow(
        'Group name must not be empty',
      );
    });
  });

  describe('reconstruct', () => {
    it('reconstructs without invariant check', () => {
      const now = new Date();
      const group = GroupAggregate.reconstruct({ id: 'g-1', name: 'Legacy', createdAt: now });
      expect(group.id).toBe('g-1');
      expect(group.name).toBe('Legacy');
      expect(group.createdAt).toBe(now);
    });
  });

  describe('rename', () => {
    it('renames the group and preserves id and createdAt', () => {
      const now = new Date();
      const group = GroupAggregate.reconstruct({ id: 'g-1', name: 'Old Name', createdAt: now });
      const renamed = group.rename('New Name');
      expect(renamed.id).toBe('g-1');
      expect(renamed.name).toBe('New Name');
      expect(renamed.createdAt).toBe(now);
    });

    it('trims whitespace from new name', () => {
      const group = GroupAggregate.create({ id: 'g-1', name: 'Old' });
      expect(group.rename('  Trimmed  ').name).toBe('Trimmed');
    });

    it('throws when new name is empty', () => {
      const group = GroupAggregate.create({ id: 'g-1', name: 'Old' });
      expect(() => group.rename('')).toThrow('Group name must not be empty');
    });

    it('throws when new name is whitespace only', () => {
      const group = GroupAggregate.create({ id: 'g-1', name: 'Old' });
      expect(() => group.rename('   ')).toThrow('Group name must not be empty');
    });
  });
});
