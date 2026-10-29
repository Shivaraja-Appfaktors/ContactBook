import 'reflect-metadata';
import { Test } from '@nestjs/testing';
import { ContactController } from './contact.controller';
import { ContactService } from '../application/contact.service';
import { GroupMembershipService } from '../application/group-membership.service';
import { ContactResponseDto } from './dto/contact-response.dto';

const mockContact: ContactResponseDto = {
  id: 'uuid-1',
  name: 'Alice',
  email: 'alice@example.com',
  phone: undefined,
  address: undefined,
  tags: [],
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

describe('ContactController', () => {
  let controller: ContactController;
  let service: jest.Mocked<ContactService>;
  let membershipService: jest.Mocked<GroupMembershipService>;

  beforeEach(async () => {
    const mockContactService = {
      createContact: jest.fn().mockResolvedValue(mockContact),
      getContactById: jest.fn().mockResolvedValue(mockContact),
      updateContact: jest.fn().mockResolvedValue({ ...mockContact, name: 'Updated' }),
      deleteContact: jest.fn().mockResolvedValue(undefined),
      searchContacts: jest.fn().mockResolvedValue([mockContact]),
      addTag: jest.fn().mockResolvedValue({ ...mockContact, tags: ['vip'] }),
      removeTag: jest.fn().mockResolvedValue(undefined),
    };

    const mockMembershipService = {
      assignContactToGroup: jest.fn().mockResolvedValue(undefined),
      removeContactFromGroup: jest.fn().mockResolvedValue(undefined),
    };

    const module = await Test.createTestingModule({
      controllers: [ContactController],
      providers: [
        { provide: ContactService, useValue: mockContactService },
        { provide: GroupMembershipService, useValue: mockMembershipService },
      ],
    }).compile();

    controller = module.get(ContactController);
    service = module.get(ContactService) as jest.Mocked<ContactService>;
    membershipService = module.get(GroupMembershipService) as jest.Mocked<GroupMembershipService>;
  });

  it('createContact delegates to service and returns result', async () => {
    const dto = { name: 'Alice', email: 'alice@example.com', tags: [] };
    const result = await controller.createContact(dto as never);
    expect(service.createContact).toHaveBeenCalledWith(dto);
    expect(result.id).toBe('uuid-1');
  });

  it('getContact delegates to service', async () => {
    const result = await controller.getContact('uuid-1');
    expect(service.getContactById).toHaveBeenCalledWith('uuid-1');
    expect(result.name).toBe('Alice');
  });

  it('updateContact delegates to service', async () => {
    const dto = { name: 'Updated' };
    const result = await controller.updateContact('uuid-1', dto as never);
    expect(service.updateContact).toHaveBeenCalledWith('uuid-1', dto);
    expect(result.name).toBe('Updated');
  });

  it('deleteContact delegates to service', async () => {
    await controller.deleteContact('uuid-1');
    expect(service.deleteContact).toHaveBeenCalledWith('uuid-1');
  });

  it('searchContacts delegates to service and returns results', async () => {
    const dto = { query: 'alice', sort: 'name' as const };
    const result = await controller.searchContacts(dto);
    expect(service.searchContacts).toHaveBeenCalledWith(dto);
    expect(result.length).toBe(1);
    expect(result[0].name).toBe('Alice');
  });

  it('searchContacts passes empty dto when no params provided', async () => {
    const dto = {};
    const result = await controller.searchContacts(dto);
    expect(service.searchContacts).toHaveBeenCalledWith(dto);
    expect(Array.isArray(result)).toBe(true);
  });

  it('assignToGroup delegates to membershipService', async () => {
    await controller.assignToGroup('c-1', 'g-1');
    expect(membershipService.assignContactToGroup).toHaveBeenCalledWith('c-1', 'g-1');
  });

  it('removeFromGroup delegates to membershipService', async () => {
    await controller.removeFromGroup('c-1', 'g-1');
    expect(membershipService.removeContactFromGroup).toHaveBeenCalledWith('c-1', 'g-1');
  });

  it('addTag delegates to service', async () => {
    const result = await controller.addTag('c-1', { tag: 'vip' } as never);
    expect(service.addTag).toHaveBeenCalledWith('c-1', 'vip');
    expect(result.tags).toContain('vip');
  });

  it('removeTag delegates to service', async () => {
    await controller.removeTag('c-1', 'vip');
    expect(service.removeTag).toHaveBeenCalledWith('c-1', 'vip');
  });
});
