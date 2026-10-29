import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createContact, getContact, updateContact, deleteContact } from '../contacts';

vi.mock('../apiClient', () => ({
  apiRequest: vi.fn(),
}));

import { apiRequest } from '../apiClient';
const mockApiRequest = vi.mocked(apiRequest);

const contact = {
  id: '1',
  name: 'Alice',
  email: 'alice@example.com',
  phone: '1234567890',
  tags: [],
  groups: [],
};

describe('contacts API functions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('createContact calls POST /contacts', async () => {
    mockApiRequest.mockResolvedValueOnce(contact);
    const result = await createContact({ name: 'Alice', email: 'alice@example.com', phone: '1234567890' });
    expect(mockApiRequest).toHaveBeenCalledWith(
      '/contacts',
      expect.objectContaining({ method: 'POST' }),
    );
    expect(result).toEqual(contact);
  });

  it('getContact calls GET /contacts/:id', async () => {
    mockApiRequest.mockResolvedValueOnce(contact);
    const result = await getContact('1');
    expect(mockApiRequest).toHaveBeenCalledWith('/contacts/1');
    expect(result).toEqual(contact);
  });

  it('updateContact calls PUT /contacts/:id', async () => {
    mockApiRequest.mockResolvedValueOnce({ ...contact, name: 'Updated' });
    const result = await updateContact('1', { name: 'Updated', email: '', phone: '' });
    expect(mockApiRequest).toHaveBeenCalledWith(
      '/contacts/1',
      expect.objectContaining({ method: 'PUT' }),
    );
    expect(result.name).toBe('Updated');
  });

  it('deleteContact calls DELETE /contacts/:id', async () => {
    mockApiRequest.mockResolvedValueOnce(undefined);
    await deleteContact('1');
    expect(mockApiRequest).toHaveBeenCalledWith(
      '/contacts/1',
      expect.objectContaining({ method: 'DELETE' }),
    );
  });

  it('createContact propagates errors from apiRequest', async () => {
    const err = Object.assign(new Error('Bad request'), { status: 400 });
    mockApiRequest.mockRejectedValueOnce(err);
    await expect(createContact({ name: '', email: '', phone: '' })).rejects.toMatchObject({ status: 400 });
  });

  it('getContact propagates 404 errors from apiRequest', async () => {
    const err = Object.assign(new Error('Not found'), { status: 404 });
    mockApiRequest.mockRejectedValueOnce(err);
    await expect(getContact('nonexistent')).rejects.toMatchObject({ status: 404 });
  });
});
