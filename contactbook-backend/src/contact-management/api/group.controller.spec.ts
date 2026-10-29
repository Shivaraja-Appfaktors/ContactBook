import 'reflect-metadata';
import { Test } from '@nestjs/testing';
import { GroupController } from './group.controller';
import { GroupService } from '../application/group.service';
import { GroupResponseDto } from './dto/group-response.dto';

const mockGroup: GroupResponseDto = {
  id: 'g-1',
  name: 'Clients',
  createdAt: new Date().toISOString(),
};

describe('GroupController', () => {
  let controller: GroupController;
  let service: jest.Mocked<GroupService>;

  beforeEach(async () => {
    const mockGroupService = {
      createGroup: jest.fn().mockResolvedValue(mockGroup),
      listGroups: jest.fn().mockResolvedValue([mockGroup]),
      renameGroup: jest.fn().mockResolvedValue({ ...mockGroup, name: 'Partners' }),
      deleteGroup: jest.fn().mockResolvedValue(undefined),
    };

    const module = await Test.createTestingModule({
      controllers: [GroupController],
      providers: [{ provide: GroupService, useValue: mockGroupService }],
    }).compile();

    controller = module.get(GroupController);
    service = module.get(GroupService) as jest.Mocked<GroupService>;
  });

  it('createGroup delegates to service and returns group', async () => {
    const result = await controller.createGroup({ name: 'Clients' } as never);
    expect(service.createGroup).toHaveBeenCalledWith('Clients');
    expect(result.id).toBe('g-1');
    expect(result.name).toBe('Clients');
  });

  it('listGroups returns all groups', async () => {
    const result = await controller.listGroups();
    expect(service.listGroups).toHaveBeenCalled();
    expect(result.length).toBe(1);
    expect(result[0].name).toBe('Clients');
  });

  it('renameGroup delegates to service with id and new name', async () => {
    const result = await controller.renameGroup('g-1', { name: 'Partners' } as never);
    expect(service.renameGroup).toHaveBeenCalledWith('g-1', 'Partners');
    expect(result.name).toBe('Partners');
  });

  it('deleteGroup delegates to service', async () => {
    await controller.deleteGroup('g-1');
    expect(service.deleteGroup).toHaveBeenCalledWith('g-1');
  });
});
