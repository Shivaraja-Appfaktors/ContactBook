import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import ContactEditPage from '../ContactEditPage';

const mockNavigate = vi.hoisted(() => vi.fn());

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
  return { ...actual, useNavigate: () => mockNavigate };
});

vi.mock('../../lib/contacts', () => ({
  getContact: vi.fn(),
  updateContact: vi.fn(),
}));

import { getContact, updateContact } from '../../lib/contacts';
const mockGetContact = vi.mocked(getContact);
const mockUpdateContact = vi.mocked(updateContact);

const mockContact = {
  id: 'test-002',
  name: 'Bob Jones',
  email: 'bob@example.com',
  phone: '9876543210',
  tags: [],
  groups: [],
};

function renderPage(id = 'test-002') {
  return render(
    <MemoryRouter initialEntries={[`/contacts/${id}/edit`]}>
      <Routes>
        <Route path="/contacts/:id/edit" element={<ContactEditPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('ContactEditPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows loading state initially', () => {
    mockGetContact.mockReturnValue(new Promise(() => {}));
    renderPage();
    expect(screen.getByTestId('loading')).toBeInTheDocument();
  });

  it('pre-populates name field from loaded contact', async () => {
    mockGetContact.mockResolvedValueOnce(mockContact);
    renderPage();
    const nameInput = await screen.findByTestId('name-input');
    expect(nameInput).toHaveValue('Bob Jones');
  });

  it('pre-populates email field from loaded contact', async () => {
    mockGetContact.mockResolvedValueOnce(mockContact);
    renderPage();
    await screen.findByTestId('name-input');
    expect(screen.getByTestId('email-input')).toHaveValue('bob@example.com');
  });

  it('pre-populates phone field from loaded contact', async () => {
    mockGetContact.mockResolvedValueOnce(mockContact);
    renderPage();
    await screen.findByTestId('name-input');
    expect(screen.getByTestId('phone-input')).toHaveValue('9876543210');
  });

  it('shows name required error when name is cleared and form submitted', async () => {
    mockGetContact.mockResolvedValueOnce(mockContact);
    renderPage();
    const nameInput = await screen.findByTestId('name-input');
    await userEvent.clear(nameInput);
    await userEvent.click(screen.getByTestId('submit-btn'));
    expect(await screen.findByTestId('name-error')).toHaveTextContent('Name is required');
    expect(mockUpdateContact).not.toHaveBeenCalled();
  });

  it('shows email format error for invalid email', async () => {
    mockGetContact.mockResolvedValueOnce(mockContact);
    renderPage();
    const emailInput = await screen.findByTestId('email-input');
    await userEvent.clear(emailInput);
    await userEvent.type(emailInput, 'not-valid');
    await userEvent.click(screen.getByTestId('submit-btn'));
    expect(await screen.findByTestId('email-error')).toHaveTextContent('Invalid email format');
  });

  it('calls updateContact with form data on valid submit', async () => {
    mockGetContact.mockResolvedValueOnce(mockContact);
    mockUpdateContact.mockResolvedValueOnce({ ...mockContact, name: 'Bob Updated' });
    renderPage();
    await screen.findByTestId('name-input');
    await userEvent.click(screen.getByTestId('submit-btn'));
    await waitFor(() => {
      expect(mockUpdateContact).toHaveBeenCalledWith(
        'test-002',
        expect.objectContaining({ name: 'Bob Jones', email: 'bob@example.com' }),
      );
    });
  });

  it('navigates to contact detail on successful save', async () => {
    mockGetContact.mockResolvedValueOnce(mockContact);
    mockUpdateContact.mockResolvedValueOnce(mockContact);
    renderPage();
    await screen.findByTestId('name-input');
    await userEvent.click(screen.getByTestId('submit-btn'));
    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith('/contacts/test-002');
    });
  });

  it('shows server error on 400 response', async () => {
    mockGetContact.mockResolvedValueOnce(mockContact);
    const err = Object.assign(new Error('Bad request'), { status: 400 });
    mockUpdateContact.mockRejectedValueOnce(err);
    renderPage();
    await screen.findByTestId('name-input');
    await userEvent.click(screen.getByTestId('submit-btn'));
    expect(await screen.findByTestId('server-error')).toBeInTheDocument();
  });

  it('shows server error on 404 response from update', async () => {
    mockGetContact.mockResolvedValueOnce(mockContact);
    const err = Object.assign(new Error('Not found'), { status: 404 });
    mockUpdateContact.mockRejectedValueOnce(err);
    renderPage();
    await screen.findByTestId('name-input');
    await userEvent.click(screen.getByTestId('submit-btn'));
    expect(await screen.findByTestId('server-error')).toHaveTextContent(/not found/i);
  });

  it('shows not-found state for 404 on load', async () => {
    const err = Object.assign(new Error('Not found'), { status: 404 });
    mockGetContact.mockRejectedValueOnce(err);
    renderPage();
    expect(await screen.findByTestId('not-found')).toBeInTheDocument();
  });

  it('renders edit page heading', async () => {
    mockGetContact.mockResolvedValueOnce(mockContact);
    renderPage();
    await screen.findByTestId('name-input');
    expect(screen.getByRole('heading', { name: /edit contact/i })).toBeInTheDocument();
  });
});
