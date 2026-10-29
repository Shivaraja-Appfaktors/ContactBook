import 'reflect-metadata';
import { NotFoundException, ConflictException } from '@nestjs/common';
import { GroupService } from './group.service';
import { GroupRepository } from '../infrastructure/group.repository';
import { GroupAggregate } from '../domain/group.aggregate';
import { AppLogger } from '../../common/logger/app-logger.service';

function makeGroup(id = 'g-1', name = 'Clients'): GroupAggregate {
  return GroupAggregate.reconstruct({ id, name, createdAt: new Date() });
}

function makeRepo(overrides: Partial<GroupRepository> = {}): jest.Mocked<GroupRepository> {
  return {
    generateId: jest.fn().mockReturnValue('g-1'),
    create: jest.fn().mockImplementation((g) => Promise.resolve(g)),
    findById: jest.fn().mockResolvedValue(null),
    findAll: jest.fn().mockResolvedValue([]),
    update: jest.fn().mockImplementation((g) => Promise.resolve(g)),
    delete: jest.fn().mockResolvedValue(undefined),
    assignContact: jest.fn().mockResolvedValue(undefined),
    removeContact: jest.fn().mockResolvedValue(undefined),
    isMember: jest.fn().mockResolvedValue(false),
    ...overrides,
  } as unknown as jest.Mocked<GroupRepository>;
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

describe('GroupService', () => {
  describe('createGroup', () => {
    it('creates and returns a group', async () => {
      const repo = makeRepo();
      const service = new GroupService(repo, makeLogger());
      const result = await service.createGroup('Clients');
      expect(repo.create).toHaveBeenCalledTimes(1);
      expect(result.id).toBe('g-1');
      expect(result.name).toBe('Clients');
    });

    it('throws when name is empty (aggregate invariant)', async () => {
      const repo = makeRepo();
      const service = new GroupService(repo, makeLogger());
      await expect(service.createGroup('')).rejects.toThrow('Group name must not be empty');
    });

    it('propagates ConflictException from repository', async () => {
      const repo = makeRepo({ create: jest.fn().mockRejectedValue(new ConflictException('groupNameUnique')) });
      const service = new GroupService(repo, makeLogger());
      await expect(service.createGroup('Clients')).rejects.toThrow(ConflictException);
    });
  });

  describe('listGroups', () => {
    it('returns mapped DTOs', async () => {
      const repo = makeRepo({ findAll: jest.fn().mockResolvedValue([makeGroup('g-1', 'A'), makeGroup('g-2', 'B')]) });
      const service = new GroupService(repo, makeLogger());
      const result = await service.listGroups();
      expect(result.length).toBe(2);
      expect(result[0].name).toBe('A');
    });

    it('returns empty array when no groups', async () => {
      const repo = makeRepo();
      const service = new GroupService(repo, makeLogger());
      const result = await service.listGroups();
      expect(result).toEqual([]);
    });
  });

  describe('renameGroup', () => {
    it('renames and returns the group', async () => {
      const group = makeGroup('g-1', 'Old');
      const repo = makeRepo({ findById: jest.fn().mockResolvedValue(group) });
      const service = new GroupService(repo, makeLogger());
      const result = await service.renameGroup('g-1', 'New');
      expect(repo.update).toHaveBeenCalledTimes(1);
      expect(result.name).toBe('New');
    });

    it('throws NotFoundException when group not found', async () => {
      const repo = makeRepo({ findById: jest.fn().mockResolvedValue(null) });
      const service = new GroupService(repo, makeLogger());
      await expect(service.renameGroup('missing', 'New')).rejects.toThrow(NotFoundException);
    });

    it('propagates ConflictException on duplicate name', async () => {
      const group = makeGroup();
      const repo = makeRepo({
        findById: jest.fn().mockResolvedValue(group),
        update: jest.fn().mockRejectedValue(new ConflictException('groupNameUnique')),
      });
      const service = new GroupService(repo, makeLogger());
      await expect(service.renameGroup('g-1', 'Taken')).rejects.toThrow(ConflictException);
    });
  });

  describe('deleteGroup', () => {
    it('deletes the group', async () => {
      const repo = makeRepo();
      const service = new GroupService(repo, makeLogger());
      await service.deleteGroup('g-1');
      expect(repo.delete).toHaveBeenCalledWith('g-1');
    });

    it('propagates NotFoundException when group not found', async () => {
      const repo = makeRepo({ delete: jest.fn().mockRejectedValue(new NotFoundException()) });
      const service = new GroupService(repo, makeLogger());
      await expect(service.deleteGroup('missing')).rejects.toThrow(NotFoundException);
    });
  });
});
