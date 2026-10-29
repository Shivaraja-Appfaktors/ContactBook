import { Injectable, Inject, NotFoundException } from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';
import { ContactAggregate } from '../domain/contact.aggregate';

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

// In-memory store used when MOCK_INFRA=1
const mockStore = new Map<string, ContactRow>();
const mockTagStore = new Map<string, string[]>();

function clearMockStore(): void {
  mockStore.clear();
  mockTagStore.clear();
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

  generateId(): string {
    return uuidv4();
  }
}

export { clearMockStore };
