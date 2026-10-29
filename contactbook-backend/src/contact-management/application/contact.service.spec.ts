import 'reflect-metadata';
import { NotFoundException, BadRequestException } from '@nestjs/common';
import { ContactService } from './contact.service';
import { ContactRepository } from '../infrastructure/contact.repository';
import { ContactAggregate } from '../domain/contact.aggregate';
import { AppLogger } from '../../common/logger/app-logger.service';

function makeContact(overrides: Partial<Parameters<typeof ContactAggregate.create>[0]> = {}) {
  return ContactAggregate.create({
    id: 'uuid-1',
    name: 'Alice',
    email: 'alice@example.com',
    tags: [],
    ...overrides,
  });
}

function makeRepo(overrides: Partial<ContactRepository> = {}): jest.Mocked<ContactRepository> {
  return {
    save: jest.fn().mockImplementation((c) => Promise.resolve(c)),
    findById: jest.fn().mockResolvedValue(null),
    delete: jest.fn().mockResolvedValue(undefined),
    generateId: jest.fn().mockReturnValue('uuid-1'),
    search: jest.fn().mockResolvedValue([]),
    ...overrides,
  } as unknown as jest.Mocked<ContactRepository>;
}

function makeLogger(): jest.Mocked<AppLogger> {
  return {
    log: jest.fn(),
    error: jest.fn(),
    warn: jest.fn(),
    debug: jest.fn(),
    verbose: jest.fn(),
  } as unknown as jest.Mocked<AppLogger>;
}

describe('ContactService', () => {
  describe('createContact', () => {
    it('saves and returns a new contact', async () => {
      const repo = makeRepo();
      const service = new ContactService(repo, makeLogger());
      const result = await service.createContact({ name: 'Alice', email: 'alice@example.com', tags: [] });
      expect(repo.save).toHaveBeenCalledTimes(1);
      expect(result.id).toBe('uuid-1');
      expect(result.name).toBe('Alice');
    });

    it('throws when name is empty (aggregate invariant)', async () => {
      const repo = makeRepo();
      const service = new ContactService(repo, makeLogger());
      await expect(service.createContact({ name: '' })).rejects.toThrow('Contact name must not be empty');
    });
  });

  describe('getContactById', () => {
    it('returns contact when found', async () => {
      const contact = makeContact();
      const repo = makeRepo({ findById: jest.fn().mockResolvedValue(contact) });
      const service = new ContactService(repo, makeLogger());
      const result = await service.getContactById('uuid-1');
      expect(result.id).toBe('uuid-1');
    });

    it('throws NotFoundException when not found', async () => {
      const repo = makeRepo({ findById: jest.fn().mockResolvedValue(null) });
      const service = new ContactService(repo, makeLogger());
      await expect(service.getContactById('missing')).rejects.toThrow(NotFoundException);
    });
  });

  describe('updateContact', () => {
    it('updates and returns the contact', async () => {
      const contact = makeContact();
      const repo = makeRepo({ findById: jest.fn().mockResolvedValue(contact) });
      const service = new ContactService(repo, makeLogger());
      const result = await service.updateContact('uuid-1', { name: 'Alicia' });
      expect(result.name).toBe('Alicia');
      expect(repo.save).toHaveBeenCalledTimes(1);
    });

    it('throws NotFoundException when contact not found', async () => {
      const repo = makeRepo({ findById: jest.fn().mockResolvedValue(null) });
      const service = new ContactService(repo, makeLogger());
      await expect(service.updateContact('missing', { name: 'X' })).rejects.toThrow(NotFoundException);
    });
  });

  describe('deleteContact', () => {
    it('deletes the contact', async () => {
      const contact = makeContact();
      const repo = makeRepo({ findById: jest.fn().mockResolvedValue(contact) });
      const service = new ContactService(repo, makeLogger());
      await service.deleteContact('uuid-1');
      expect(repo.delete).toHaveBeenCalledWith('uuid-1');
    });

    it('throws NotFoundException when contact not found', async () => {
      const repo = makeRepo({ findById: jest.fn().mockResolvedValue(null) });
      const service = new ContactService(repo, makeLogger());
      await expect(service.deleteContact('missing')).rejects.toThrow(NotFoundException);
    });
  });

  describe('addTag', () => {
    it('adds tag to contact and returns updated contact', async () => {
      const contact = makeContact({ tags: [] });
      const repo = makeRepo({ findById: jest.fn().mockResolvedValue(contact) });
      const service = new ContactService(repo, makeLogger());
      const result = await service.addTag('uuid-1', 'vip');
      expect(result.tags).toContain('vip');
      expect(repo.save).toHaveBeenCalledTimes(1);
    });

    it('ignores duplicate tag (deduplication in aggregate)', async () => {
      const contact = makeContact({ tags: ['vip'] });
      const repo = makeRepo({ findById: jest.fn().mockResolvedValue(contact) });
      const service = new ContactService(repo, makeLogger());
      const result = await service.addTag('uuid-1', 'vip');
      expect(result.tags.filter((t) => t === 'vip').length).toBe(1);
    });

    it('throws NotFoundException when contact not found', async () => {
      const repo = makeRepo({ findById: jest.fn().mockResolvedValue(null) });
      const service = new ContactService(repo, makeLogger());
      await expect(service.addTag('missing', 'vip')).rejects.toThrow(NotFoundException);
    });
  });

  describe('removeTag', () => {
    it('removes tag from contact', async () => {
      const contact = makeContact({ tags: ['vip', 'friend'] });
      const repo = makeRepo({ findById: jest.fn().mockResolvedValue(contact) });
      const service = new ContactService(repo, makeLogger());
      await service.removeTag('uuid-1', 'vip');
      expect(repo.save).toHaveBeenCalledWith(
        expect.objectContaining({ tags: expect.not.arrayContaining(['vip']) }),
      );
    });

    it('is idempotent when tag does not exist', async () => {
      const contact = makeContact({ tags: ['friend'] });
      const repo = makeRepo({ findById: jest.fn().mockResolvedValue(contact) });
      const service = new ContactService(repo, makeLogger());
      await expect(service.removeTag('uuid-1', 'nonexistent')).resolves.toBeUndefined();
    });

    it('throws NotFoundException when contact not found', async () => {
      const repo = makeRepo({ findById: jest.fn().mockResolvedValue(null) });
      const service = new ContactService(repo, makeLogger());
      await expect(service.removeTag('missing', 'vip')).rejects.toThrow(NotFoundException);
    });
  });

  describe('searchContacts', () => {
    it('returns mapped DTOs from repository results', async () => {
      const contact = makeContact();
      const repo = makeRepo({ search: jest.fn().mockResolvedValue([contact]) });
      const service = new ContactService(repo, makeLogger());
      const result = await service.searchContacts({ query: 'alice' });
      expect(result.length).toBe(1);
      expect(result[0].id).toBe('uuid-1');
      expect(result[0].name).toBe('Alice');
    });

    it('returns empty array when repository returns empty list', async () => {
      const repo = makeRepo({ search: jest.fn().mockResolvedValue([]) });
      const service = new ContactService(repo, makeLogger());
      const result = await service.searchContacts({});
      expect(result).toEqual([]);
    });

    it('throws BadRequestException when repository returns null (group not found)', async () => {
      const repo = makeRepo({ search: jest.fn().mockResolvedValue(null) });
      const service = new ContactService(repo, makeLogger());
      await expect(
        service.searchContacts({ groupId: 'a1b2c3d4-e5f6-4a7b-8c9d-e0f1a2b3c4d5' }),
      ).rejects.toThrow(BadRequestException);
    });

    it('passes all dto fields through to the repository', async () => {
      const repo = makeRepo({ search: jest.fn().mockResolvedValue([]) });
      const service = new ContactService(repo, makeLogger());
      await service.searchContacts({ query: 'anna', groupId: 'gid', sort: 'email' });
      expect(repo.search).toHaveBeenCalledWith({ query: 'anna', groupId: 'gid', sort: 'email' });
    });
  });
});
