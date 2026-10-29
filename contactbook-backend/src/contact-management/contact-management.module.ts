import { Module } from '@nestjs/common';
import { ContactController } from './api/contact.controller';
import { ContactService } from './application/contact.service';
import { ContactRepository } from './infrastructure/contact.repository';
import { AppLogger } from '../common/logger/app-logger.service';

@Module({
  controllers: [ContactController],
  providers: [ContactService, ContactRepository, AppLogger],
})
export class ContactManagementModule {}
