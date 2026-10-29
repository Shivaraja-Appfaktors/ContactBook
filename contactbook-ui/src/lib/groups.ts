import { apiRequest } from './apiClient';

export interface Group {
  id: string;
  name: string;
}

export function getGroups(): Promise<Group[]> {
  return apiRequest<Group[]>('/groups');
}
