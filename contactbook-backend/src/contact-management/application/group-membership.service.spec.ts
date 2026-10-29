import 'reflect-metadata';
import { NotFoundException } from '@nestjs/common';
import { GroupMembershipService } from './group-membership.service';
import { GroupRepository } from '../infrastructure/group.repository';
import { ContactRepository } from '../infrastructure/contact.repository';
import { ContactAggregate } from '../domain/contact.aggregate';
import { GroupAggregate } from '../domain/group.aggregate';
import { AppLogger } from '../../common/logger/app-logger.service';

function makeContact(id = 'c-1'): ContactAggregate {
  return ContactAggregate.create({ id, name: 'Alice', tags: [] });
}

function makeGroup(id = 'g-1'): GroupAggregate {
  return GroupAggregate.reconstruct({ id, name: 'Clients', createdAt: new Date() });
}

function makeContactRepo(overrides: Partial<ContactRepository> = {}): jest.Mocked<ContactRepository> {
  return {
    findById: jest.fn().mockResolvedValue(makeContact()),
    save: jest.fn().mockImplementation((c) => Promise.resolve(c)),
    delete: jest.fn().mockResolvedValue(undefined),
    generateId: jest.fn().mockReturnValue('c-1'),
    search: jest.fn().mockResolvedValue([]),
    ...overrides,
  } as unknown as jest.Mocked<ContactRepository>;
}

function makeGroupRepo(overrides: Partial<GroupRepository> = {}): jest.Mocked<GroupRepository> {
  return {
    findById: jest.fn().mockResolvedValue(makeGroup()),
    assignContact: jest.fn().mockResolvedValue(undefined),
    removeContact: jest.fn().mockResolvedValue(undefined),
    isMember: jest.fn().mockResolvedValue(false),
    generateId: jest.fn().mockReturnValue('g-1'),
    create: jest.fn().mockResolvedValue(makeGroup()),
    findAll: jest.fn().mockResolvedValue([]),
    update: jest.fn().mockResolvedValue(makeGroup()),
    delete: jest.fn().mockResolvedValue(undefined),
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

describe('GroupMembershipService', () => {
  describe('assignContactToGroup', () => {
    it('assigns contact to group when both exist', async () => {
      const groupRepo = makeGroupRepo();
      const contactRepo = makeContactRepo();
      const service = new GroupMembershipService(groupRepo, contactRepo, makeLogger());
      await service.assignContactToGroup('c-1', 'g-1');
      expect(groupRepo.assignContact).toHaveBeenCalledWith('c-1', 'g-1');
    });

    it('is idempotent — second call still assigns without error', async () => {
      const groupRepo = makeGroupRepo();
      const contactRepo = makeContactRepo();
      const service = new GroupMembershipService(groupRepo, contactRepo, makeLogger());
      await service.assignContactToGroup('c-1', 'g-1');
      await service.assignContactToGroup('c-1', 'g-1');
      expect(groupRepo.assignContact).toHaveBeenCalledTimes(2);
    });

    it('throws NotFoundException when contact not found', async () => {
      const contactRepo = makeContactRepo({ findById: jest.fn().mockResolvedValue(null) });
      const groupRepo = makeGroupRepo();
      const service = new GroupMembershipService(groupRepo, contactRepo, makeLogger());
      await expect(service.assignContactToGroup('missing', 'g-1')).rejects.toThrow(NotFoundException);
      expect(groupRepo.assignContact).not.toHaveBeenCalled();
    });

    it('throws NotFoundException when group not found', async () => {
      const contactRepo = makeContactRepo();
      const groupRepo = makeGroupRepo({ findById: jest.fn().mockResolvedValue(null) });
      const service = new GroupMembershipService(groupRepo, contactRepo, makeLogger());
      await expect(service.assignContactToGroup('c-1', 'missing')).rejects.toThrow(NotFoundException);
      expect(groupRepo.assignContact).not.toHaveBeenCalled();
    });
  });

  describe('removeContactFromGroup', () => {
    it('removes contact from group when both exist', async () => {
      const groupRepo = makeGroupRepo();
      const contactRepo = makeContactRepo();
      const service = new GroupMembershipService(groupRepo, contactRepo, makeLogger());
      await service.removeContactFromGroup('c-1', 'g-1');
      expect(groupRepo.removeContact).toHaveBeenCalledWith('c-1', 'g-1');
    });

    it('throws NotFoundException when contact not found', async () => {
      const contactRepo = makeContactRepo({ findById: jest.fn().mockResolvedValue(null) });
      const groupRepo = makeGroupRepo();
      const service = new GroupMembershipService(groupRepo, contactRepo, makeLogger());
      await expect(service.removeContactFromGroup('missing', 'g-1')).rejects.toThrow(NotFoundException);
    });

    it('throws NotFoundException when group not found', async () => {
      const contactRepo = makeContactRepo();
      const groupRepo = makeGroupRepo({ findById: jest.fn().mockResolvedValue(null) });
      const service = new GroupMembershipService(groupRepo, contactRepo, makeLogger());
      await expect(service.removeContactFromGroup('c-1', 'missing')).rejects.toThrow(NotFoundException);
    });
  });
});
