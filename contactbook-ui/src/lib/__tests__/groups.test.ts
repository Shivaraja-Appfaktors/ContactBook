import { describe, it, expect, vi, beforeEach } from 'vitest';
import { getGroups } from '../groups';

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
