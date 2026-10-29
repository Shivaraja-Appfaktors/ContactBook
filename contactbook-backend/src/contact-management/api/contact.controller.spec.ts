import 'reflect-metadata';
import { Test } from '@nestjs/testing';
import { ContactController } from './contact.controller';
import { ContactService } from '../application/contact.service';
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

  beforeEach(async () => {
    const mockService = {
      createContact: jest.fn().mockResolvedValue(mockContact),
      getContactById: jest.fn().mockResolvedValue(mockContact),
      updateContact: jest.fn().mockResolvedValue({ ...mockContact, name: 'Updated' }),
      deleteContact: jest.fn().mockResolvedValue(undefined),
    };

    const module = await Test.createTestingModule({
      controllers: [ContactController],
      providers: [{ provide: ContactService, useValue: mockService }],
    }).compile();

    controller = module.get(ContactController);
    service = module.get(ContactService) as jest.Mocked<ContactService>;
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
});
