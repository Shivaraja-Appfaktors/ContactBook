import { apiRequest } from './apiClient';

export interface ContactGroup {
  id: string;
  name: string;
}

export interface Contact {
  id: string;
  name: string;
  email: string;
  phone: string;
  tags: string[];
  groups: ContactGroup[];
}

export interface ContactPayload {
  name: string;
  email: string;
  phone: string;
}

export function createContact(payload: ContactPayload): Promise<Contact> {
  return apiRequest<Contact>('/contacts', { method: 'POST', body: JSON.stringify(payload) });
}

export function getContact(id: string): Promise<Contact> {
  return apiRequest<Contact>(`/contacts/${id}`);
}

export function updateContact(id: string, payload: ContactPayload): Promise<Contact> {
  return apiRequest<Contact>(`/contacts/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
}

export function deleteContact(id: string): Promise<void> {
  return apiRequest<void>(`/contacts/${id}`, { method: 'DELETE' });
}
