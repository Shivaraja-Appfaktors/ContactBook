import { describe, it, expect, vi, beforeEach } from 'vitest';
import { getGroups, createGroup, renameGroup, deleteGroup } from '../groups';

vi.mock('../apiClient', () => ({
  apiRequest: vi.fn(),
}));

import { apiRequest } from '../apiClient';
const mockApiRequest = vi.mocked(apiRequest);

describe('getGroups', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('calls GET /groups', async () => {
    mockApiRequest.mockResolvedValueOnce([{ id: 'g1', name: 'Friends' }]);
    const result = await getGroups();
    expect(mockApiRequest).toHaveBeenCalledWith('/groups');
    expect(result).toEqual([{ id: 'g1', name: 'Friends' }]);
  });

  it('returns empty array when no groups exist', async () => {
    mockApiRequest.mockResolvedValueOnce([]);
    const result = await getGroups();
    expect(result).toEqual([]);
  });

  it('propagates errors from apiRequest', async () => {
    const err = Object.assign(new Error('Network error'), { status: 500 });
    mockApiRequest.mockRejectedValueOnce(err);
    await expect(getGroups()).rejects.toMatchObject({ status: 500 });
  });
});

describe('createGroup', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('calls POST /groups with name', async () => {
    mockApiRequest.mockResolvedValueOnce({ id: 'g2', name: 'Work' });
    const result = await createGroup('Work');
    expect(mockApiRequest).toHaveBeenCalledWith('/groups', {
      method: 'POST',
      body: JSON.stringify({ name: 'Work' }),
    });
    expect(result).toEqual({ id: 'g2', name: 'Work' });
  });

  it('propagates 409 for duplicate name', async () => {
    const err = Object.assign(new Error('Conflict'), { status: 409 });
    mockApiRequest.mockRejectedValueOnce(err);
    await expect(createGroup('Duplicate')).rejects.toMatchObject({ status: 409 });
  });
});

describe('renameGroup', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('calls PUT /groups/{id} with name', async () => {
    mockApiRequest.mockResolvedValueOnce({ id: 'g1', name: 'Renamed' });
    const result = await renameGroup('g1', 'Renamed');
    expect(mockApiRequest).toHaveBeenCalledWith('/groups/g1', {
      method: 'PUT',
      body: JSON.stringify({ name: 'Renamed' }),
    });
    expect(result).toEqual({ id: 'g1', name: 'Renamed' });
  });

  it('propagates 409 for duplicate name', async () => {
    const err = Object.assign(new Error('Conflict'), { status: 409 });
    mockApiRequest.mockRejectedValueOnce(err);
    await expect(renameGroup('g1', 'Duplicate')).rejects.toMatchObject({ status: 409 });
  });
});

describe('deleteGroup', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('calls DELETE /groups/{id}', async () => {
    mockApiRequest.mockResolvedValueOnce(undefined);
    await deleteGroup('g1');
    expect(mockApiRequest).toHaveBeenCalledWith('/groups/g1', { method: 'DELETE' });
  });

  it('propagates errors', async () => {
    const err = Object.assign(new Error('Server error'), { status: 500 });
    mockApiRequest.mockRejectedValueOnce(err);
    await expect(deleteGroup('g1')).rejects.toMatchObject({ status: 500 });
  });
});
