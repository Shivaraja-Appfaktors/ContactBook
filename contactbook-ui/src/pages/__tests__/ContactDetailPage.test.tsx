import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import ContactDetailPage from '../ContactDetailPage';

const mockNavigate = vi.hoisted(() => vi.fn());

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
  return { ...actual, useNavigate: () => mockNavigate };
});

vi.mock('../../lib/contacts', () => ({
  getContact: vi.fn(),
  deleteContact: vi.fn(),
}));

import { getContact, deleteContact } from '../../lib/contacts';
const mockGetContact = vi.mocked(getContact);
const mockDeleteContact = vi.mocked(deleteContact);

const mockContact = {
  id: 'test-001',
  name: 'Alice Smith',
  email: 'alice@example.com',
  phone: '1234567890',
  tags: ['friend', 'work'],
  groups: [{ id: 'g1', name: 'Coworkers' }],
};

function renderPage(id = 'test-001') {
  return render(
    <MemoryRouter initialEntries={[`/contacts/${id}`]}>
      <Routes>
        <Route path="/contacts/:id" element={<ContactDetailPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('ContactDetailPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows loading state initially', () => {
    mockGetContact.mockReturnValue(new Promise(() => {}));
    renderPage();
    expect(screen.getByTestId('loading')).toBeInTheDocument();
  });

  it('renders contact name after load', async () => {
    mockGetContact.mockResolvedValueOnce(mockContact);
    renderPage();
    expect(await screen.findByTestId('contact-name')).toHaveTextContent('Alice Smith');
  });

  it('renders email and phone', async () => {
    mockGetContact.mockResolvedValueOnce(mockContact);
    renderPage();
    await screen.findByTestId('contact-name');
    expect(screen.getByTestId('contact-email')).toHaveTextContent('alice@example.com');
    expect(screen.getByTestId('contact-phone')).toHaveTextContent('1234567890');
  });

  it('renders tags section', async () => {
    mockGetContact.mockResolvedValueOnce(mockContact);
    renderPage();
    await screen.findByTestId('contact-name');
    expect(screen.getByTestId('contact-tags')).toBeInTheDocument();
    expect(screen.getByText('friend')).toBeInTheDocument();
    expect(screen.getByText('work')).toBeInTheDocument();
  });

  it('renders groups section', async () => {
    mockGetContact.mockResolvedValueOnce(mockContact);
    renderPage();
    await screen.findByTestId('contact-name');
    expect(screen.getByTestId('contact-groups')).toBeInTheDocument();
    expect(screen.getByText('Coworkers')).toBeInTheDocument();
  });

  it('shows edit link pointing to edit route', async () => {
    mockGetContact.mockResolvedValueOnce(mockContact);
    renderPage();
    await screen.findByTestId('contact-name');
    const editLink = screen.getByTestId('edit-link');
    expect(editLink).toBeInTheDocument();
    expect(editLink).toHaveAttribute('href', '/contacts/test-001/edit');
  });

  it('shows delete button', async () => {
    mockGetContact.mockResolvedValueOnce(mockContact);
    renderPage();
    await screen.findByTestId('contact-name');
    expect(screen.getByTestId('delete-btn')).toBeInTheDocument();
  });

  it('shows confirmation dialog when delete button is clicked', async () => {
    mockGetContact.mockResolvedValueOnce(mockContact);
    renderPage();
    await screen.findByTestId('delete-btn');
    await userEvent.click(screen.getByTestId('delete-btn'));
    expect(screen.getByTestId('confirm-dialog')).toBeInTheDocument();
  });

  it('hides confirmation dialog on cancel', async () => {
    mockGetContact.mockResolvedValueOnce(mockContact);
    renderPage();
    await screen.findByTestId('delete-btn');
    await userEvent.click(screen.getByTestId('delete-btn'));
    await userEvent.click(screen.getByTestId('cancel-delete-btn'));
    expect(screen.queryByTestId('confirm-dialog')).not.toBeInTheDocument();
  });

  it('calls deleteContact and navigates to /contacts on confirm', async () => {
    mockGetContact.mockResolvedValueOnce(mockContact);
    mockDeleteContact.mockResolvedValueOnce(undefined);
    renderPage();
    await screen.findByTestId('delete-btn');
    await userEvent.click(screen.getByTestId('delete-btn'));
    await userEvent.click(screen.getByTestId('confirm-delete-btn'));
    await waitFor(() => {
      expect(mockDeleteContact).toHaveBeenCalledWith('test-001');
      expect(mockNavigate).toHaveBeenCalledWith('/contacts');
    });
  });

  it('shows not-found state for 404 error', async () => {
    const err = Object.assign(new Error('Not found'), { status: 404 });
    mockGetContact.mockRejectedValueOnce(err);
    renderPage();
    expect(await screen.findByTestId('not-found')).toBeInTheDocument();
  });

  it('shows error state for other errors', async () => {
    mockGetContact.mockRejectedValueOnce(new Error('Network error'));
    renderPage();
    expect(await screen.findByTestId('load-error')).toBeInTheDocument();
  });

  it('hides tags section when contact has no tags', async () => {
    mockGetContact.mockResolvedValueOnce({ ...mockContact, tags: [] });
    renderPage();
    await screen.findByTestId('contact-name');
    expect(screen.queryByTestId('contact-tags')).not.toBeInTheDocument();
  });

  it('hides groups section when contact has no groups', async () => {
    mockGetContact.mockResolvedValueOnce({ ...mockContact, groups: [] });
    renderPage();
    await screen.findByTestId('contact-name');
    expect(screen.queryByTestId('contact-groups')).not.toBeInTheDocument();
  });
});
