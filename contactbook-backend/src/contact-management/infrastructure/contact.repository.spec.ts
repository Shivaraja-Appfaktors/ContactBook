import 'reflect-metadata';
import { NotFoundException } from '@nestjs/common';
import { ContactRepository, clearMockStore } from './contact.repository';
import { ContactAggregate } from '../domain/contact.aggregate';

const mockPool = {
  query: jest.fn().mockResolvedValue({ rows: [], rowCount: 0 }),
};

function makeRepo(): ContactRepository {
  // Force MOCK_INFRA=1 so tests don't need a real DB
  process.env.MOCK_INFRA = '1';
  const repo = new ContactRepository(mockPool as never);
  return repo;
}

beforeEach(() => {
  clearMockStore();
  jest.clearAllMocks();
});

afterAll(() => {
  delete process.env.MOCK_INFRA;
});

describe('ContactRepository (mock mode)', () => {
  describe('save + findById', () => {
    it('stores a contact and retrieves it by id', async () => {
      const repo = makeRepo();
      const contact = ContactAggregate.create({
        id: 'uuid-1',
        name: 'Alice',
        email: 'alice@example.com',
        tags: ['friend'],
      });
      await repo.save(contact);
      const found = await repo.findById('uuid-1');
      expect(found).not.toBeNull();
      expect(found?.name).toBe('Alice');
      expect(found?.email).toBe('alice@example.com');
      expect(found?.tags).toContain('friend');
    });

    it('returns null for unknown id', async () => {
      const repo = makeRepo();
      const found = await repo.findById('does-not-exist');
      expect(found).toBeNull();
    });

    it('overwrites existing contact on re-save (upsert)', async () => {
      const repo = makeRepo();
      const contact = ContactAggregate.create({ id: 'uuid-1', name: 'Alice', tags: [] });
      await repo.save(contact);
      const updated = contact.update({ name: 'Alicia' });
      await repo.save(updated);
      const found = await repo.findById('uuid-1');
      expect(found?.name).toBe('Alicia');
    });
  });

  describe('delete', () => {
    it('removes an existing contact', async () => {
      const repo = makeRepo();
      const contact = ContactAggregate.create({ id: 'uuid-1', name: 'Bob', tags: [] });
      await repo.save(contact);
      await repo.delete('uuid-1');
      const found = await repo.findById('uuid-1');
      expect(found).toBeNull();
    });

    it('throws NotFoundException for unknown id', async () => {
      const repo = makeRepo();
      await expect(repo.delete('missing')).rejects.toThrow(NotFoundException);
    });
  });

  describe('generateId', () => {
    it('returns a UUID string', () => {
      const repo = makeRepo();
      const id = repo.generateId();
      expect(typeof id).toBe('string');
      expect(id).toMatch(/^[0-9a-f-]{36}$/);
    });
  });
});
