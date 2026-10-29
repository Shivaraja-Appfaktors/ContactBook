import { Module } from '@nestjs/common';
import { ContactController } from './api/contact.controller';
import { ContactService } from './application/contact.service';
import { ContactRepository } from './infrastructure/contact.repository';

@Module({
  controllers: [ContactController],
  providers: [ContactService, ContactRepository],
})
export class ContactManagementModule {}
