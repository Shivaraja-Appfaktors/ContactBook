import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import ContactCreatePage from '../ContactCreatePage';

const mockNavigate = vi.hoisted(() => vi.fn());

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
  return { ...actual, useNavigate: () => mockNavigate };
});

vi.mock('../../lib/contacts', () => ({
  createContact: vi.fn(),
}));

import { createContact } from '../../lib/contacts';
const mockCreateContact = vi.mocked(createContact);

function renderPage() {
  return render(
    <MemoryRouter>
      <ContactCreatePage />
    </MemoryRouter>,
  );
}

describe('ContactCreatePage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders the page heading', () => {
    renderPage();
    expect(screen.getByRole('heading', { name: /new contact/i })).toBeInTheDocument();
  });

  it('renders name, email, and phone inputs', () => {
    renderPage();
    expect(screen.getByLabelText(/name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/phone/i)).toBeInTheDocument();
  });

  it('renders a submit button', () => {
    renderPage();
    expect(screen.getByTestId('submit-btn')).toBeInTheDocument();
  });

  it('shows required error when name is empty on submit', async () => {
    renderPage();
    await userEvent.click(screen.getByTestId('submit-btn'));
    expect(await screen.findByTestId('name-error')).toHaveTextContent('Name is required');
    expect(mockCreateContact).not.toHaveBeenCalled();
  });

  it('shows email format error for invalid email', async () => {
    renderPage();
    await userEvent.type(screen.getByLabelText(/name/i), 'Alice');
    await userEvent.type(screen.getByLabelText(/email/i), 'not-an-email');
    await userEvent.click(screen.getByTestId('submit-btn'));
    expect(await screen.findByTestId('email-error')).toHaveTextContent('Invalid email format');
    expect(mockCreateContact).not.toHaveBeenCalled();
  });

  it('shows phone format error for invalid phone', async () => {
    renderPage();
    await userEvent.type(screen.getByLabelText(/name/i), 'Alice');
    await userEvent.type(screen.getByLabelText(/phone/i), 'abc');
    await userEvent.click(screen.getByTestId('submit-btn'));
    expect(await screen.findByTestId('phone-error')).toHaveTextContent('Invalid phone format');
    expect(mockCreateContact).not.toHaveBeenCalled();
  });

  it('calls createContact with form data on valid submit', async () => {
    mockCreateContact.mockResolvedValueOnce({
      id: '123',
      name: 'Alice Smith',
      email: 'alice@example.com',
      phone: '1234567890',
      tags: [],
      groups: [],
    });
    renderPage();
    await userEvent.type(screen.getByLabelText(/name/i), 'Alice Smith');
    await userEvent.type(screen.getByLabelText(/email/i), 'alice@example.com');
    await userEvent.type(screen.getByLabelText(/phone/i), '1234567890');
    await userEvent.click(screen.getByTestId('submit-btn'));
    await waitFor(() => {
      expect(mockCreateContact).toHaveBeenCalledWith({
        name: 'Alice Smith',
        email: 'alice@example.com',
        phone: '1234567890',
      });
    });
  });

  it('navigates to contact detail on successful create', async () => {
    mockCreateContact.mockResolvedValueOnce({
      id: 'new-id',
      name: 'Alice',
      email: '',
      phone: '',
      tags: [],
      groups: [],
    });
    renderPage();
    await userEvent.type(screen.getByLabelText(/name/i), 'Alice');
    await userEvent.click(screen.getByTestId('submit-btn'));
    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith('/contacts/new-id');
    });
  });

  it('shows server error on 400 response', async () => {
    const err = Object.assign(new Error('Bad request'), { status: 400 });
    mockCreateContact.mockRejectedValueOnce(err);
    renderPage();
    await userEvent.type(screen.getByLabelText(/name/i), 'Alice');
    await userEvent.click(screen.getByTestId('submit-btn'));
    expect(await screen.findByTestId('server-error')).toBeInTheDocument();
  });

  it('accepts valid phone format with country code', async () => {
    mockCreateContact.mockResolvedValueOnce({
      id: '456',
      name: 'Bob',
      email: '',
      phone: '+1 (555) 123-4567',
      tags: [],
      groups: [],
    });
    renderPage();
    await userEvent.type(screen.getByLabelText(/name/i), 'Bob');
    await userEvent.type(screen.getByLabelText(/phone/i), '+15551234567');
    await userEvent.click(screen.getByTestId('submit-btn'));
    await waitFor(() => {
      expect(mockCreateContact).toHaveBeenCalled();
    });
    expect(screen.queryByTestId('phone-error')).not.toBeInTheDocument();
  });
});
