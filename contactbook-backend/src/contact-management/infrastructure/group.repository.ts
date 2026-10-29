import { Injectable, Inject, NotFoundException, ConflictException } from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';
import { GroupAggregate } from '../domain/group.aggregate';
import {
  mockRegisterGroup,
  mockUnregisterGroup,
  mockAssignToGroup,
  mockRemoveFromGroup,
  mockIsGroupMember,
} from './contact.repository';

interface GroupRow {
  id: string;
  name: string;
  created_at: Date;
}

interface Pool {
  query(sql: string, params?: unknown[]): Promise<{ rows: unknown[]; rowCount: number }>;
}

// Module-level mock store for group entities (independent of membership store in contact.repository)
const mockGroupRows = new Map<string, GroupRow>();
const mockGroupNameIndex = new Map<string, string>(); // lowercased name → id

export function clearGroupMockStore(): void {
  mockGroupRows.clear();
  mockGroupNameIndex.clear();
}

@Injectable()
export class GroupRepository {
  private readonly isMock: boolean;

  constructor(@Inject('PG_POOL') private readonly pool: Pool) {
    this.isMock = process.env.MOCK_INFRA === '1';
  }

  generateId(): string {
    return uuidv4();
  }

  async create(group: GroupAggregate): Promise<GroupAggregate> {
    if (this.isMock) {
      const nameKey = group.name.toLowerCase();
      if (mockGroupNameIndex.has(nameKey)) {
        throw new ConflictException('groupNameUnique');
      }
      const row: GroupRow = { id: group.id, name: group.name, created_at: group.createdAt };
      mockGroupRows.set(group.id, row);
      mockGroupNameIndex.set(nameKey, group.id);
      mockRegisterGroup(group.id);
      return group;
    }

    try {
      await this.pool.query(
        `INSERT INTO contact_groups (id, name, created_at) VALUES ($1, $2, $3)`,
        [group.id, group.name, group.createdAt],
      );
    } catch (err: unknown) {
      if ((err as { code?: string }).code === '23505') {
        throw new ConflictException('groupNameUnique');
      }
      throw err;
    }
    return group;
  }

  async findById(id: string): Promise<GroupAggregate | null> {
    if (this.isMock) {
      const row = mockGroupRows.get(id);
      if (!row) return null;
      return GroupAggregate.reconstruct({ id: row.id, name: row.name, createdAt: row.created_at });
    }

    const result = await this.pool.query(
      `SELECT id, name, created_at FROM contact_groups WHERE id = $1`,
      [id],
    );
    if (result.rowCount === 0) return null;
    const row = result.rows[0] as GroupRow;
    return GroupAggregate.reconstruct({ id: row.id, name: row.name, createdAt: row.created_at });
  }

  async findAll(): Promise<GroupAggregate[]> {
    if (this.isMock) {
      return Array.from(mockGroupRows.values())
        .sort((a, b) => a.name.localeCompare(b.name))
        .map((row) =>
          GroupAggregate.reconstruct({ id: row.id, name: row.name, createdAt: row.created_at }),
        );
    }

    const result = await this.pool.query(
      `SELECT id, name, created_at FROM contact_groups ORDER BY name`,
    );
    return (result.rows as GroupRow[]).map((row) =>
      GroupAggregate.reconstruct({ id: row.id, name: row.name, createdAt: row.created_at }),
    );
  }

  async update(group: GroupAggregate): Promise<GroupAggregate> {
    if (this.isMock) {
      const existing = mockGroupRows.get(group.id);
      if (!existing) throw new NotFoundException(`Group ${group.id} not found`);
      const nameKey = group.name.toLowerCase();
      const existingNameId = mockGroupNameIndex.get(nameKey);
      if (existingNameId && existingNameId !== group.id) {
        throw new ConflictException('groupNameUnique');
      }
      mockGroupNameIndex.delete(existing.name.toLowerCase());
      existing.name = group.name;
      mockGroupNameIndex.set(nameKey, group.id);
      return group;
    }

    try {
      const result = await this.pool.query(
        `UPDATE contact_groups SET name = $1 WHERE id = $2`,
        [group.name, group.id],
      );
      if ((result as { rowCount: number }).rowCount === 0) {
        throw new NotFoundException(`Group ${group.id} not found`);
      }
    } catch (err: unknown) {
      if ((err as { code?: string }).code === '23505') {
        throw new ConflictException('groupNameUnique');
      }
      throw err;
    }
    return group;
  }

  async delete(id: string): Promise<void> {
    if (this.isMock) {
      const row = mockGroupRows.get(id);
      if (!row) throw new NotFoundException(`Group ${id} not found`);
      mockGroupNameIndex.delete(row.name.toLowerCase());
      mockGroupRows.delete(id);
      mockUnregisterGroup(id);
      return;
    }

    const result = await this.pool.query(
      `DELETE FROM contact_groups WHERE id = $1`,
      [id],
    );
    if ((result as { rowCount: number }).rowCount === 0) {
      throw new NotFoundException(`Group ${id} not found`);
    }
  }

  async assignContact(contactId: string, groupId: string): Promise<void> {
    if (this.isMock) {
      mockAssignToGroup(contactId, groupId);
      return;
    }
    await this.pool.query(
      `INSERT INTO contact_group_memberships (contact_id, group_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
      [contactId, groupId],
    );
  }

  async removeContact(contactId: string, groupId: string): Promise<void> {
    if (this.isMock) {
      mockRemoveFromGroup(contactId, groupId);
      return;
    }
    await this.pool.query(
      `DELETE FROM contact_group_memberships WHERE contact_id = $1 AND group_id = $2`,
      [contactId, groupId],
    );
  }

  async isMember(contactId: string, groupId: string): Promise<boolean> {
    if (this.isMock) {
      return mockIsGroupMember(contactId, groupId);
    }
    const result = await this.pool.query(
      `SELECT 1 FROM contact_group_memberships WHERE contact_id = $1 AND group_id = $2`,
      [contactId, groupId],
    );
    return result.rowCount > 0;
  }
}
