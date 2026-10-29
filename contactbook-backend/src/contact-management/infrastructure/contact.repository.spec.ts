import 'reflect-metadata';
import { NotFoundException } from '@nestjs/common';
import { ContactRepository, clearMockStore, addMockGroup } from './contact.repository';
import { ContactAggregate } from '../domain/contact.aggregate';

const mockPool = {
  query: jest.fn().mockResolvedValue({ rows: [], rowCount: 0 }),
};

function makeRepo(): ContactRepository {
  process.env.MOCK_INFRA = '1';
  return new ContactRepository(mockPool as never);
}

function makeContact(id: string, name: string, email?: string, phone?: string): ContactAggregate {
  return ContactAggregate.create({ id, name, email, phone, tags: [] });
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
      const contact = makeContact('uuid-1', 'Alice', 'alice@example.com');
      await repo.save(contact);
      const found = await repo.findById('uuid-1');
      expect(found).not.toBeNull();
      expect(found?.name).toBe('Alice');
      expect(found?.email).toBe('alice@example.com');
    });

    it('returns null for unknown id', async () => {
      const repo = makeRepo();
      expect(await repo.findById('does-not-exist')).toBeNull();
    });

    it('overwrites existing contact on re-save (upsert)', async () => {
      const repo = makeRepo();
      const contact = makeContact('uuid-1', 'Alice');
      await repo.save(contact);
      await repo.save(contact.update({ name: 'Alicia' }));
      expect((await repo.findById('uuid-1'))?.name).toBe('Alicia');
    });
  });

  describe('delete', () => {
    it('removes an existing contact', async () => {
      const repo = makeRepo();
      const contact = makeContact('uuid-1', 'Bob');
      await repo.save(contact);
      await repo.delete('uuid-1');
      expect(await repo.findById('uuid-1')).toBeNull();
    });

    it('throws NotFoundException for unknown id', async () => {
      const repo = makeRepo();
      await expect(repo.delete('missing')).rejects.toThrow(NotFoundException);
    });
  });

  describe('generateId', () => {
    it('returns a UUID string', () => {
      const repo = makeRepo();
      expect(repo.generateId()).toMatch(/^[0-9a-f-]{36}$/);
    });
  });

  describe('search', () => {
    it('returns all contacts when no params supplied', async () => {
      const repo = makeRepo();
      await repo.save(makeContact('u1', 'Alice'));
      await repo.save(makeContact('u2', 'Bob'));
      const result = await repo.search({});
      expect(result).not.toBeNull();
      expect(result!.length).toBe(2);
    });

    it('filters contacts by query term (case-insensitive)', async () => {
      const repo = makeRepo();
      await repo.save(makeContact('u1', 'Alice Smith', 'alice@example.com'));
      await repo.save(makeContact('u2', 'Bob Jones'));
      const result = await repo.search({ query: 'alice' });
      expect(result!.length).toBe(1);
      expect(result![0].name).toBe('Alice Smith');
    });

    it('matches query against email', async () => {
      const repo = makeRepo();
      await repo.save(makeContact('u1', 'Alice', 'anna@example.com'));
      await repo.save(makeContact('u2', 'Bob', 'bob@example.com'));
      const result = await repo.search({ query: 'anna' });
      expect(result!.length).toBe(1);
      expect(result![0].name).toBe('Alice');
    });

    it('matches query against phone', async () => {
      const repo = makeRepo();
      await repo.save(makeContact('u1', 'Alice', undefined, '+1555000'));
      await repo.save(makeContact('u2', 'Bob', undefined, '+1999000'));
      const result = await repo.search({ query: '555' });
      expect(result!.length).toBe(1);
      expect(result![0].name).toBe('Alice');
    });

    it('returns empty array when query matches nothing', async () => {
      const repo = makeRepo();
      await repo.save(makeContact('u1', 'Alice'));
      const result = await repo.search({ query: 'zzznomatch' });
      expect(result).not.toBeNull();
      expect(result!.length).toBe(0);
    });

    it('returns null when groupId does not exist in the store', async () => {
      const repo = makeRepo();
      const result = await repo.search({ groupId: 'a1b2c3d4-e5f6-4a7b-8c9d-e0f1a2b3c4d5' });
      expect(result).toBeNull();
    });

    it('returns only group members when groupId exists', async () => {
      const repo = makeRepo();
      await repo.save(makeContact('u1', 'Alice'));
      await repo.save(makeContact('u2', 'Bob'));
      addMockGroup('g1', ['u1']);
      const result = await repo.search({ groupId: 'g1' });
      expect(result!.length).toBe(1);
      expect(result![0].name).toBe('Alice');
    });

    it('combines group filter and query', async () => {
      const repo = makeRepo();
      await repo.save(makeContact('u1', 'Alice Smith'));
      await repo.save(makeContact('u2', 'Alice Jones'));
      addMockGroup('g1', ['u1']);
      const result = await repo.search({ groupId: 'g1', query: 'alice' });
      expect(result!.length).toBe(1);
      expect(result![0].name).toBe('Alice Smith');
    });

    it('sorts results by specified sort field', async () => {
      const repo = makeRepo();
      await repo.save(makeContact('u1', 'Zara'));
      await repo.save(makeContact('u2', 'Alice'));
      const result = await repo.search({ sort: 'name' });
      expect(result![0].name).toBe('Alice');
      expect(result![1].name).toBe('Zara');
    });
  });
});
