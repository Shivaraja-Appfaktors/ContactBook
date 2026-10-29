import { Module } from '@nestjs/common';
import { ContactController } from './api/contact.controller';
import { GroupController } from './api/group.controller';
import { ContactService } from './application/contact.service';
import { GroupService } from './application/group.service';
import { GroupMembershipService } from './application/group-membership.service';
import { ContactRepository } from './infrastructure/contact.repository';
import { GroupRepository } from './infrastructure/group.repository';
import { AppLogger } from '../common/logger/app-logger.service';

@Module({
  controllers: [ContactController, GroupController],
  providers: [
    ContactService,
    GroupService,
    GroupMembershipService,
    ContactRepository,
    GroupRepository,
    AppLogger,
  ],
})
export class ContactManagementModule {}
