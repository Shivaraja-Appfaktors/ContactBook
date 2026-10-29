import { apiRequest } from './apiClient';

export interface Group {
  id: string;
  name: string;
}

export function getGroups(): Promise<Group[]> {
  return apiRequest<Group[]>('/groups');
}

export function createGroup(name: string): Promise<Group> {
  return apiRequest<Group>('/groups', { method: 'POST', body: JSON.stringify({ name }) });
}

export function renameGroup(id: string, name: string): Promise<Group> {
  return apiRequest<Group>(`/groups/${id}`, { method: 'PUT', body: JSON.stringify({ name }) });
}

export function deleteGroup(id: string): Promise<void> {
  return apiRequest<void>(`/groups/${id}`, { method: 'DELETE' });
}
