import { Injectable, Inject, NotFoundException } from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';
import { ContactAggregate } from '../domain/contact.aggregate';
import { SortField } from '../api/dto/search-contacts.dto';

interface ContactRow {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  address: string | null;
  created_at: Date;
  updated_at: Date;
}

interface Pool {
  query(sql: string, params?: unknown[]): Promise<{ rows: unknown[]; rowCount: number }>;
}

// Column names are hardcoded constants — user input is never interpolated into SQL
const SORT_COL_MAP: Record<SortField, string> = {
  name: 'c.name',
  email: 'c.email',
  phone: 'c.phone',
};

// In-memory stores used when MOCK_INFRA=1
const mockStore = new Map<string, ContactRow>();
const mockTagStore = new Map<string, string[]>();
const mockGroupStore = new Map<string, Set<string>>(); // groupId → Set<contactId>

function clearMockStore(): void {
  mockStore.clear();
  mockTagStore.clear();
  mockGroupStore.clear();
}

function addMockGroup(groupId: string, contactIds: string[]): void {
  mockGroupStore.set(groupId, new Set(contactIds));
}

function mockRegisterGroup(groupId: string): void {
  if (!mockGroupStore.has(groupId)) {
    mockGroupStore.set(groupId, new Set<string>());
  }
}

function mockUnregisterGroup(groupId: string): void {
  mockGroupStore.delete(groupId);
}

function mockAssignToGroup(contactId: string, groupId: string): void {
  const members = mockGroupStore.get(groupId);
  if (members) members.add(contactId);
}

function mockRemoveFromGroup(contactId: string, groupId: string): void {
  const members = mockGroupStore.get(groupId);
  if (members) members.delete(contactId);
}

function mockIsGroupMember(contactId: string, groupId: string): boolean {
  return mockGroupStore.get(groupId)?.has(contactId) ?? false;
}

function mockGroupExistsInStore(groupId: string): boolean {
  return mockGroupStore.has(groupId);
}

@Injectable()
export class ContactRepository {
  private readonly isMock: boolean;

  constructor(@Inject('PG_POOL') private readonly pool: Pool) {
    this.isMock = process.env.MOCK_INFRA === '1';
  }

  async save(contact: ContactAggregate): Promise<ContactAggregate> {
    if (this.isMock) {
      const row: ContactRow = {
        id: contact.id,
        name: contact.name,
        email: contact.email ?? null,
        phone: contact.phone ?? null,
        address: contact.address ?? null,
        created_at: contact.createdAt,
        updated_at: contact.updatedAt,
      };
      mockStore.set(contact.id, row);
      mockTagStore.set(contact.id, [...contact.tags]);
      return contact;
    }

    await this.pool.query('BEGIN');
    try {
      await this.pool.query(
        `INSERT INTO contacts (id, name, email, phone, address, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         ON CONFLICT (id) DO UPDATE
           SET name = EXCLUDED.name,
               email = EXCLUDED.email,
               phone = EXCLUDED.phone,
               address = EXCLUDED.address,
               updated_at = EXCLUDED.updated_at`,
        [
          contact.id,
          contact.name,
          contact.email ?? null,
          contact.phone ?? null,
          contact.address ?? null,
          contact.createdAt,
          contact.updatedAt,
        ],
      );
      await this.pool.query(`DELETE FROM contact_tags WHERE contact_id = $1`, [contact.id]);
      for (const tag of contact.tags) {
        await this.pool.query(
          `INSERT INTO contact_tags (contact_id, tag) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
          [contact.id, tag],
        );
      }
      await this.pool.query('COMMIT');
    } catch (err) {
      await this.pool.query('ROLLBACK');
      throw err;
    }
    return contact;
  }

  async findById(id: string): Promise<ContactAggregate | null> {
    if (this.isMock) {
      const row = mockStore.get(id);
      if (!row) return null;
      const tags = mockTagStore.get(id) ?? [];
      return ContactAggregate.reconstruct({
        id: row.id,
        name: row.name,
        email: row.email ?? undefined,
        phone: row.phone ?? undefined,
        address: row.address ?? undefined,
        tags,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      });
    }

    const result = await this.pool.query(
      `SELECT id, name, email, phone, address, created_at, updated_at FROM contacts WHERE id = $1`,
      [id],
    );
    if (result.rowCount === 0) return null;
    const row = result.rows[0] as ContactRow;
    const tagsResult = await this.pool.query(
      `SELECT tag FROM contact_tags WHERE contact_id = $1`,
      [id],
    );
    const tags = (tagsResult.rows as { tag: string }[]).map((r) => r.tag);
    return ContactAggregate.reconstruct({
      id: row.id,
      name: row.name,
      email: row.email ?? undefined,
      phone: row.phone ?? undefined,
      address: row.address ?? undefined,
      tags,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    });
  }

  async delete(id: string): Promise<void> {
    if (this.isMock) {
      if (!mockStore.has(id)) throw new NotFoundException(`Contact ${id} not found`);
      mockStore.delete(id);
      mockTagStore.delete(id);
      return;
    }

    await this.pool.query('BEGIN');
    try {
      const result = await this.pool.query(`DELETE FROM contacts WHERE id = $1`, [id]);
      if ((result as { rowCount: number }).rowCount === 0) {
        await this.pool.query('ROLLBACK');
        throw new NotFoundException(`Contact ${id} not found`);
      }
      await this.pool.query('COMMIT');
    } catch (err) {
      await this.pool.query('ROLLBACK');
      throw err;
    }
  }

  /**
   * Returns null when groupId is provided but the group does not exist.
   * Returns an empty array when no contacts match.
   */
  async search(params: {
    query?: string;
    groupId?: string;
    sort?: SortField;
  }): Promise<ContactAggregate[] | null> {
    if (this.isMock) {
      return this.mockSearch(params);
    }
    return this.pgSearch(params);
  }

  private mockSearch(params: {
    query?: string;
    groupId?: string;
    sort?: SortField;
  }): ContactAggregate[] | null {
    const { query, groupId, sort } = params;

    if (groupId !== undefined && !mockGroupStore.has(groupId)) {
      return null;
    }

    let contacts: ContactAggregate[] = Array.from(mockStore.values()).map((row) => {
      const tags = mockTagStore.get(row.id) ?? [];
      return ContactAggregate.reconstruct({
        id: row.id,
        name: row.name,
        email: row.email ?? undefined,
        phone: row.phone ?? undefined,
        address: row.address ?? undefined,
        tags,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      });
    });

    if (groupId !== undefined) {
      const members = mockGroupStore.get(groupId)!;
      contacts = contacts.filter((c) => members.has(c.id));
    }

    if (query) {
      const lq = query.toLowerCase();
      contacts = contacts.filter(
        (c) =>
          c.name.toLowerCase().includes(lq) ||
          (c.email?.toLowerCase().includes(lq) ?? false) ||
          (c.phone?.toLowerCase().includes(lq) ?? false),
      );
    }

    const sortField: SortField = sort ?? 'name';
    contacts.sort((a, b) => {
      const av = (a[sortField] as string | undefined) ?? '';
      const bv = (b[sortField] as string | undefined) ?? '';
      return av.localeCompare(bv);
    });

    return contacts;
  }

  private async pgSearch(params: {
    query?: string;
    groupId?: string;
    sort?: SortField;
  }): Promise<ContactAggregate[] | null> {
    const { query, groupId, sort } = params;
    const sqlParams: unknown[] = [];

    // Verify group existence — fail fast before the main query
    if (groupId !== undefined) {
      const gResult = await this.pool.query(
        `SELECT 1 FROM contact_groups WHERE id = $1`,
        [groupId],
      );
      if (gResult.rowCount === 0) return null;
    }

    let sql = `SELECT DISTINCT c.id, c.name, c.email, c.phone, c.address, c.created_at, c.updated_at FROM contacts c`;

    if (groupId !== undefined) {
      sqlParams.push(groupId);
      sql += ` JOIN contact_group_memberships cgm ON cgm.contact_id = c.id AND cgm.group_id = $${sqlParams.length}`;
    }

    if (query) {
      sqlParams.push(`%${query}%`);
      const p = sqlParams.length;
      sql += ` WHERE (c.name ILIKE $${p} OR c.email ILIKE $${p} OR c.phone ILIKE $${p})`;
    }

    // Sort column is chosen from a hardcoded map — user input is never written into the SQL string
    const orderCol = SORT_COL_MAP[sort ?? 'name'] ?? 'c.name';
    sql += ` ORDER BY ${orderCol} NULLS LAST`;

    const result = await this.pool.query(sql, sqlParams);
    const contacts: ContactAggregate[] = [];
    for (const row of result.rows as ContactRow[]) {
      const tagsResult = await this.pool.query(
        `SELECT tag FROM contact_tags WHERE contact_id = $1`,
        [row.id],
      );
      const tags = (tagsResult.rows as { tag: string }[]).map((r) => r.tag);
      contacts.push(
        ContactAggregate.reconstruct({
          id: row.id,
          name: row.name,
          email: row.email ?? undefined,
          phone: row.phone ?? undefined,
          address: row.address ?? undefined,
          tags,
          createdAt: row.created_at,
          updatedAt: row.updated_at,
        }),
      );
    }
    return contacts;
  }

  generateId(): string {
    return uuidv4();
  }
}

export {
  clearMockStore,
  addMockGroup,
  mockRegisterGroup,
  mockUnregisterGroup,
  mockAssignToGroup,
  mockRemoveFromGroup,
  mockIsGroupMember,
  mockGroupExistsInStore,
};
