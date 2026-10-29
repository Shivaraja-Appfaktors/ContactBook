import { describe, it, expect, vi, beforeEach } from 'vitest';
import { searchContacts } from '../contacts';

vi.mock('../apiClient', () => ({
  apiRequest: vi.fn(),
}));

import { apiRequest } from '../apiClient';
const mockApiRequest = vi.mocked(apiRequest);

const mockContacts = [
  { id: '1', name: 'Alice', email: 'alice@test.com', phone: '123', tags: [], groups: [] },
];

describe('searchContacts', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('calls GET /contacts with no query string when called with empty params', async () => {
    mockApiRequest.mockResolvedValueOnce(mockContacts);
    await searchContacts({});
    expect(mockApiRequest).toHaveBeenCalledWith('/contacts');
  });

  it('calls GET /contacts with no query string when called with no args', async () => {
    mockApiRequest.mockResolvedValueOnce(mockContacts);
    await searchContacts();
    expect(mockApiRequest).toHaveBeenCalledWith('/contacts');
  });

  it('appends query param when query is provided', async () => {
    mockApiRequest.mockResolvedValueOnce(mockContacts);
    await searchContacts({ query: 'alice' });
    expect(mockApiRequest).toHaveBeenCalledWith('/contacts?query=alice');
  });

  it('appends groupId param when groupId is provided', async () => {
    mockApiRequest.mockResolvedValueOnce(mockContacts);
    await searchContacts({ groupId: 'g1' });
    expect(mockApiRequest).toHaveBeenCalledWith('/contacts?groupId=g1');
  });

  it('appends sort param when sort is provided', async () => {
    mockApiRequest.mockResolvedValueOnce(mockContacts);
    await searchContacts({ sort: 'email' });
    expect(mockApiRequest).toHaveBeenCalledWith('/contacts?sort=email');
  });

  it('builds a combined query string with all params', async () => {
    mockApiRequest.mockResolvedValueOnce(mockContacts);
    await searchContacts({ query: 'anna', groupId: 'g2', sort: 'name' });
    const calledPath = mockApiRequest.mock.calls[0][0] as string;
    expect(calledPath).toContain('query=anna');
    expect(calledPath).toContain('groupId=g2');
    expect(calledPath).toContain('sort=name');
    expect(calledPath).toMatch(/^\/contacts\?/);
  });

  it('propagates 400 error from apiRequest', async () => {
    const err = Object.assign(new Error('Bad request'), { status: 400 });
    mockApiRequest.mockRejectedValueOnce(err);
    await expect(searchContacts({ sort: 'invalid' })).rejects.toMatchObject({ status: 400 });
  });

  it('propagates network errors from apiRequest', async () => {
    mockApiRequest.mockRejectedValueOnce(new Error('Network error'));
    await expect(searchContacts({ query: 'test' })).rejects.toThrow('Network error');
  });

  it('returns the contacts array from the API response', async () => {
    mockApiRequest.mockResolvedValueOnce(mockContacts);
    const result = await searchContacts({ query: 'alice' });
    expect(result).toEqual(mockContacts);
  });
});
