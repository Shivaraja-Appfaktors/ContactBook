import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { ContactRepository } from '../infrastructure/contact.repository';
import { ContactAggregate } from '../domain/contact.aggregate';
import { CreateContactDto } from '../api/dto/create-contact.dto';
import { UpdateContactDto } from '../api/dto/update-contact.dto';
import { ContactResponseDto } from '../api/dto/contact-response.dto';
import { SearchContactsDto } from '../api/dto/search-contacts.dto';
import { AppLogger } from '../../common/logger/app-logger.service';

@Injectable()
export class ContactService {
  constructor(
    private readonly contactRepository: ContactRepository,
    private readonly logger: AppLogger,
  ) {}

  async createContact(dto: CreateContactDto): Promise<ContactResponseDto> {
    const id = this.contactRepository.generateId();
    const contact = ContactAggregate.create({
      id,
      name: dto.name.trim(),
      email: dto.email,
      phone: dto.phone,
      address: dto.address,
      tags: dto.tags ?? [],
    });

    await this.contactRepository.save(contact);
    this.logger.log(`Contact created: ${id}`, 'ContactService');
    return this.toDto(contact);
  }

  async getContactById(id: string): Promise<ContactResponseDto> {
    const contact = await this.contactRepository.findById(id);
    if (!contact) throw new NotFoundException(`Contact ${id} not found`);
    return this.toDto(contact);
  }

  async updateContact(id: string, dto: UpdateContactDto): Promise<ContactResponseDto> {
    const existing = await this.contactRepository.findById(id);
    if (!existing) throw new NotFoundException(`Contact ${id} not found`);

    const updated = existing.update({
      name: dto.name !== undefined ? dto.name.trim() : undefined,
      email: dto.email,
      phone: dto.phone,
      address: dto.address,
      tags: dto.tags,
    });

    await this.contactRepository.save(updated);
    this.logger.log(`Contact updated: ${id}`, 'ContactService');
    return this.toDto(updated);
  }

  async deleteContact(id: string): Promise<void> {
    const existing = await this.contactRepository.findById(id);
    if (!existing) throw new NotFoundException(`Contact ${id} not found`);

    await this.contactRepository.delete(id);
    this.logger.log(`Contact deleted: ${id}`, 'ContactService');
  }

  async addTag(contactId: string, tag: string): Promise<ContactResponseDto> {
    const contact = await this.contactRepository.findById(contactId);
    if (!contact) throw new NotFoundException(`Contact ${contactId} not found`);
    const updated = contact.update({ tags: [...contact.tags, tag] });
    await this.contactRepository.save(updated);
    this.logger.log(`Tag "${tag}" added to contact ${contactId}`, 'ContactService');
    return this.toDto(updated);
  }

  async removeTag(contactId: string, tag: string): Promise<void> {
    const contact = await this.contactRepository.findById(contactId);
    if (!contact) throw new NotFoundException(`Contact ${contactId} not found`);
    const updated = contact.update({ tags: contact.tags.filter((t) => t !== tag) });
    await this.contactRepository.save(updated);
    this.logger.log(`Tag "${tag}" removed from contact ${contactId}`, 'ContactService');
  }

  async searchContacts(dto: SearchContactsDto): Promise<ContactResponseDto[]> {
    const contacts = await this.contactRepository.search({
      query: dto.query,
      groupId: dto.groupId,
      sort: dto.sort,
    });

    if (contacts === null) {
      throw new BadRequestException('groupIdValidWhenProvided');
    }

    this.logger.log(
      `Contact search: query="${dto.query ?? ''}" groupId="${dto.groupId ?? ''}" sort="${dto.sort ?? 'name'}" → ${contacts.length} result(s)`,
      'ContactService',
    );
    return contacts.map((c) => this.toDto(c));
  }

  private toDto(contact: ContactAggregate): ContactResponseDto {
    return {
      id: contact.id,
      name: contact.name,
      email: contact.email,
      phone: contact.phone,
      address: contact.address,
      tags: contact.tags,
      createdAt: contact.createdAt.toISOString(),
      updatedAt: contact.updatedAt.toISOString(),
    };
  }
}
