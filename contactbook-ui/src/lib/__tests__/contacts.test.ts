import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  createContact,
  getContact,
  updateContact,
  deleteContact,
  searchContacts,
  assignGroup,
  removeGroup,
  addTag,
  removeTag,
} from '../contacts';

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

  it('searchContacts calls GET /contacts with query params', async () => {
    mockApiRequest.mockResolvedValueOnce([contact]);
    const result = await searchContacts({ query: 'alice', groupId: 'g1' });
    expect(mockApiRequest).toHaveBeenCalledWith('/contacts?query=alice&groupId=g1');
    expect(result).toEqual([contact]);
  });

  it('searchContacts calls GET /contacts with no params', async () => {
    mockApiRequest.mockResolvedValueOnce([contact]);
    await searchContacts();
    expect(mockApiRequest).toHaveBeenCalledWith('/contacts');
  });

  it('assignGroup calls PUT /contacts/{id}/groups/{groupId}', async () => {
    mockApiRequest.mockResolvedValueOnce(undefined);
    await assignGroup('c1', 'g1');
    expect(mockApiRequest).toHaveBeenCalledWith('/contacts/c1/groups/g1', { method: 'PUT' });
  });

  it('removeGroup calls DELETE /contacts/{id}/groups/{groupId}', async () => {
    mockApiRequest.mockResolvedValueOnce(undefined);
    await removeGroup('c1', 'g1');
    expect(mockApiRequest).toHaveBeenCalledWith('/contacts/c1/groups/g1', { method: 'DELETE' });
  });

  it('addTag calls POST /contacts/{id}/tags', async () => {
    mockApiRequest.mockResolvedValueOnce(undefined);
    await addTag('c1', 'vip');
    expect(mockApiRequest).toHaveBeenCalledWith('/contacts/c1/tags', {
      method: 'POST',
      body: JSON.stringify({ tag: 'vip' }),
    });
  });

  it('removeTag calls DELETE /contacts/{id}/tags/{tag}', async () => {
    mockApiRequest.mockResolvedValueOnce(undefined);
    await removeTag('c1', 'vip');
    expect(mockApiRequest).toHaveBeenCalledWith('/contacts/c1/tags/vip', { method: 'DELETE' });
  });

  it('assignGroup propagates errors', async () => {
    const err = Object.assign(new Error('Server error'), { status: 500 });
    mockApiRequest.mockRejectedValueOnce(err);
    await expect(assignGroup('c1', 'g1')).rejects.toMatchObject({ status: 500 });
  });
});
