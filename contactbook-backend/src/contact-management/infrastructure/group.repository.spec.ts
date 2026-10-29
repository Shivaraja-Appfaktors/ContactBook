import 'reflect-metadata';
import { NotFoundException, ConflictException } from '@nestjs/common';
import { GroupRepository, clearGroupMockStore } from './group.repository';
import { clearMockStore } from './contact.repository';
import { GroupAggregate } from '../domain/group.aggregate';

const mockPool = {
  query: jest.fn().mockResolvedValue({ rows: [], rowCount: 0 }),
};

function makeRepo(): GroupRepository {
  process.env.MOCK_INFRA = '1';
  return new GroupRepository(mockPool as never);
}

function makeGroup(id: string, name: string): GroupAggregate {
  return GroupAggregate.create({ id, name });
}

beforeEach(() => {
  clearGroupMockStore();
  clearMockStore();
  jest.clearAllMocks();
});

afterAll(() => {
  delete process.env.MOCK_INFRA;
});

describe('GroupRepository (mock mode)', () => {
  describe('create', () => {
    it('stores a group', async () => {
      const repo = makeRepo();
      const group = makeGroup('g-1', 'Clients');
      await repo.create(group);
      const found = await repo.findById('g-1');
      expect(found?.name).toBe('Clients');
    });

    it('throws ConflictException on duplicate name (case-insensitive)', async () => {
      const repo = makeRepo();
      await repo.create(makeGroup('g-1', 'Clients'));
      await expect(repo.create(makeGroup('g-2', 'CLIENTS'))).rejects.toThrow(ConflictException);
    });
  });

  describe('findById', () => {
    it('returns null for unknown id', async () => {
      const repo = makeRepo();
      expect(await repo.findById('does-not-exist')).toBeNull();
    });
  });

  describe('findAll', () => {
    it('returns all groups sorted by name', async () => {
      const repo = makeRepo();
      await repo.create(makeGroup('g-2', 'Zara'));
      await repo.create(makeGroup('g-1', 'Alpha'));
      const groups = await repo.findAll();
      expect(groups.length).toBe(2);
      expect(groups[0].name).toBe('Alpha');
      expect(groups[1].name).toBe('Zara');
    });
  });

  describe('update', () => {
    it('renames the group', async () => {
      const repo = makeRepo();
      const group = makeGroup('g-1', 'Old');
      await repo.create(group);
      const renamed = group.rename('New');
      await repo.update(renamed);
      expect((await repo.findById('g-1'))?.name).toBe('New');
    });

    it('throws NotFoundException for unknown id', async () => {
      const repo = makeRepo();
      const group = makeGroup('missing', 'Name');
      await expect(repo.update(group)).rejects.toThrow(NotFoundException);
    });

    it('throws ConflictException when renaming to an existing name', async () => {
      const repo = makeRepo();
      await repo.create(makeGroup('g-1', 'Alpha'));
      const g2 = makeGroup('g-2', 'Beta');
      await repo.create(g2);
      await expect(repo.update(g2.rename('Alpha'))).rejects.toThrow(ConflictException);
    });
  });

  describe('delete', () => {
    it('removes an existing group', async () => {
      const repo = makeRepo();
      await repo.create(makeGroup('g-1', 'Temp'));
      await repo.delete('g-1');
      expect(await repo.findById('g-1')).toBeNull();
    });

    it('throws NotFoundException for unknown id', async () => {
      const repo = makeRepo();
      await expect(repo.delete('missing')).rejects.toThrow(NotFoundException);
    });
  });

  describe('membership', () => {
    it('assignContact and isMember', async () => {
      const repo = makeRepo();
      await repo.create(makeGroup('g-1', 'Clients'));
      await repo.assignContact('c-1', 'g-1');
      expect(await repo.isMember('c-1', 'g-1')).toBe(true);
    });

    it('removeContact removes membership', async () => {
      const repo = makeRepo();
      await repo.create(makeGroup('g-1', 'Clients'));
      await repo.assignContact('c-1', 'g-1');
      await repo.removeContact('c-1', 'g-1');
      expect(await repo.isMember('c-1', 'g-1')).toBe(false);
    });

    it('assignContact is idempotent', async () => {
      const repo = makeRepo();
      await repo.create(makeGroup('g-1', 'Clients'));
      await repo.assignContact('c-1', 'g-1');
      await expect(repo.assignContact('c-1', 'g-1')).resolves.toBeUndefined();
      expect(await repo.isMember('c-1', 'g-1')).toBe(true);
    });
  });
});
