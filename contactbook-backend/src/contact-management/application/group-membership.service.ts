import { Injectable, NotFoundException } from '@nestjs/common';
import { GroupRepository } from '../infrastructure/group.repository';
import { ContactRepository } from '../infrastructure/contact.repository';
import { AppLogger } from '../../common/logger/app-logger.service';

@Injectable()
export class GroupMembershipService {
  constructor(
    private readonly groupRepository: GroupRepository,
    private readonly contactRepository: ContactRepository,
    private readonly logger: AppLogger,
  ) {}

  async assignContactToGroup(contactId: string, groupId: string): Promise<void> {
    const contact = await this.contactRepository.findById(contactId);
    if (!contact) throw new NotFoundException(`Contact ${contactId} not found`);

    const group = await this.groupRepository.findById(groupId);
    if (!group) throw new NotFoundException(`Group ${groupId} not found`);

    await this.groupRepository.assignContact(contactId, groupId);
    this.logger.log(`Contact ${contactId} assigned to group ${groupId}`, 'GroupMembershipService');
  }

  async removeContactFromGroup(contactId: string, groupId: string): Promise<void> {
    const contact = await this.contactRepository.findById(contactId);
    if (!contact) throw new NotFoundException(`Contact ${contactId} not found`);

    const group = await this.groupRepository.findById(groupId);
    if (!group) throw new NotFoundException(`Group ${groupId} not found`);

    await this.groupRepository.removeContact(contactId, groupId);
    this.logger.log(
      `Contact ${contactId} removed from group ${groupId}`,
      'GroupMembershipService',
    );
  }
}
