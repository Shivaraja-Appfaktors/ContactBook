import { Injectable, NotFoundException } from '@nestjs/common';
import { GroupRepository } from '../infrastructure/group.repository';
import { GroupAggregate } from '../domain/group.aggregate';
import { GroupResponseDto } from '../api/dto/group-response.dto';
import { AppLogger } from '../../common/logger/app-logger.service';

@Injectable()
export class GroupService {
  constructor(
    private readonly groupRepository: GroupRepository,
    private readonly logger: AppLogger,
  ) {}

  async createGroup(name: string): Promise<GroupResponseDto> {
    const id = this.groupRepository.generateId();
    const group = GroupAggregate.create({ id, name });
    const saved = await this.groupRepository.create(group);
    this.logger.log(`Group created: ${id}`, 'GroupService');
    return this.toDto(saved);
  }

  async listGroups(): Promise<GroupResponseDto[]> {
    const groups = await this.groupRepository.findAll();
    return groups.map((g) => this.toDto(g));
  }

  async renameGroup(id: string, newName: string): Promise<GroupResponseDto> {
    const existing = await this.groupRepository.findById(id);
    if (!existing) throw new NotFoundException(`Group ${id} not found`);
    const renamed = existing.rename(newName);
    const saved = await this.groupRepository.update(renamed);
    this.logger.log(`Group renamed: ${id}`, 'GroupService');
    return this.toDto(saved);
  }

  async deleteGroup(id: string): Promise<void> {
    await this.groupRepository.delete(id);
    this.logger.log(`Group deleted: ${id}`, 'GroupService');
  }

  private toDto(group: GroupAggregate): GroupResponseDto {
    return {
      id: group.id,
      name: group.name,
      createdAt: group.createdAt.toISOString(),
    };
  }
}
