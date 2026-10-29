import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import ContactsPage from '../ContactsPage';

// Mock the debounce hook to return value immediately (no timer delays in most tests)
vi.mock('../../hooks/useDebounce', () => ({
  useDebounce: <T,>(value: T) => value,
}));

vi.mock('../../lib/contacts', () => ({
  searchContacts: vi.fn(),
}));

vi.mock('../../lib/groups', () => ({
  getGroups: vi.fn(),
}));

import { searchContacts } from '../../lib/contacts';
import { getGroups } from '../../lib/groups';
const mockSearchContacts = vi.mocked(searchContacts);
const mockGetGroups = vi.mocked(getGroups);

const mockContacts = [
  { id: '1', name: 'Alice Smith', email: 'alice@test.com', phone: '1234', tags: [], groups: [] },
  { id: '2', name: 'Bob Jones', email: 'bob@test.com', phone: '5678', tags: [], groups: [] },
];

const mockGroups = [
  { id: 'g1', name: 'Friends' },
  { id: 'g2', name: 'Work' },
];

function renderPage(initialRoute = '/contacts') {
  return render(
    <MemoryRouter initialEntries={[initialRoute]}>
      <ContactsPage />
    </MemoryRouter>,
  );
}

describe('ContactsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders search input and sort dropdown', async () => {
    mockSearchContacts.mockResolvedValueOnce([]);
    mockGetGroups.mockResolvedValueOnce([]);
    renderPage();
    expect(screen.getByTestId('contacts-search')).toBeInTheDocument();
    expect(screen.getByTestId('contacts-sort')).toBeInTheDocument();
  });

  it('shows loading state while fetching contacts', () => {
    mockSearchContacts.mockReturnValue(new Promise(() => {}));
    mockGetGroups.mockResolvedValueOnce([]);
    renderPage();
    expect(screen.getByTestId('contacts-loading')).toBeInTheDocument();
  });

  it('renders contacts list after successful load', async () => {
    mockSearchContacts.mockResolvedValueOnce(mockContacts);
    mockGetGroups.mockResolvedValueOnce([]);
    renderPage();
    expect(await screen.findByTestId('contacts-list')).toBeInTheDocument();
    expect(screen.getByText('Alice Smith')).toBeInTheDocument();
    expect(screen.getByText('Bob Jones')).toBeInTheDocument();
  });

  it('each contact row links to the detail page', async () => {
    mockSearchContacts.mockResolvedValueOnce(mockContacts);
    mockGetGroups.mockResolvedValueOnce([]);
    renderPage();
    await screen.findByTestId('contacts-list');
    expect(screen.getByTestId('contact-link-1')).toHaveAttribute('href', '/contacts/1');
    expect(screen.getByTestId('contact-link-2')).toHaveAttribute('href', '/contacts/2');
  });

  it('shows contact email and phone in each row', async () => {
    mockSearchContacts.mockResolvedValueOnce(mockContacts);
    mockGetGroups.mockResolvedValueOnce([]);
    renderPage();
    await screen.findByTestId('contacts-list');
    expect(screen.getByText('alice@test.com')).toBeInTheDocument();
    expect(screen.getByText('1234')).toBeInTheDocument();
  });

  it('shows empty state when no contacts found', async () => {
    mockSearchContacts.mockResolvedValueOnce([]);
    mockGetGroups.mockResolvedValueOnce([]);
    renderPage();
    expect(await screen.findByTestId('contacts-empty')).toBeInTheDocument();
  });

  it('shows error message for 400 API response', async () => {
    const err = Object.assign(new Error('Bad request'), { status: 400 });
    mockSearchContacts.mockRejectedValueOnce(err);
    mockGetGroups.mockResolvedValueOnce([]);
    renderPage();
    const errEl = await screen.findByTestId('contacts-error');
    expect(errEl).toHaveTextContent('Invalid search parameters');
  });

  it('shows error message for network error', async () => {
    mockSearchContacts.mockRejectedValueOnce(new Error('Network error'));
    mockGetGroups.mockResolvedValueOnce([]);
    renderPage();
    const errEl = await screen.findByTestId('contacts-error');
    expect(errEl).toHaveTextContent('Failed to load contacts');
  });

  it('shows group filter sidebar with groups from the API', async () => {
    mockSearchContacts.mockResolvedValueOnce([]);
    mockGetGroups.mockResolvedValueOnce(mockGroups);
    renderPage();
    const list = await screen.findByTestId('group-filter-list');
    expect(list).toBeInTheDocument();
    expect(screen.getByText('Friends')).toBeInTheDocument();
    expect(screen.getByText('Work')).toBeInTheDocument();
  });

  it('shows groups loading state while fetching groups', () => {
    mockSearchContacts.mockReturnValue(new Promise(() => {}));
    mockGetGroups.mockReturnValue(new Promise(() => {}));
    renderPage();
    expect(screen.getByTestId('groups-loading')).toBeInTheDocument();
  });

  it('shows groups error when groups API call fails', async () => {
    mockSearchContacts.mockResolvedValueOnce([]);
    mockGetGroups.mockRejectedValueOnce(new Error('Network error'));
    renderPage();
    expect(await screen.findByTestId('groups-error')).toBeInTheDocument();
  });

  it('shows empty groups message when no groups exist', async () => {
    mockSearchContacts.mockResolvedValueOnce([]);
    mockGetGroups.mockResolvedValueOnce([]);
    renderPage();
    await screen.findByTestId('group-filter-list');
    expect(screen.getByTestId('groups-empty')).toBeInTheDocument();
  });

  it('includes All Contacts button in the group sidebar', async () => {
    mockSearchContacts.mockResolvedValueOnce([]);
    mockGetGroups.mockResolvedValueOnce(mockGroups);
    renderPage();
    await screen.findByTestId('group-filter-list');
    expect(screen.getByTestId('group-filter-all')).toBeInTheDocument();
  });

  it('calls searchContacts with groupId when a group is selected', async () => {
    mockSearchContacts.mockResolvedValue([]);
    mockGetGroups.mockResolvedValueOnce(mockGroups);
    const user = userEvent.setup();
    renderPage();
    await screen.findByTestId('group-filter-list');
    await user.click(screen.getByTestId('group-filter-g1'));
    await waitFor(() => {
      expect(mockSearchContacts).toHaveBeenCalledWith(
        expect.objectContaining({ groupId: 'g1' }),
      );
    });
  });

  it('clears group filter when All Contacts is clicked', async () => {
    mockSearchContacts.mockResolvedValue([]);
    mockGetGroups.mockResolvedValueOnce(mockGroups);
    const user = userEvent.setup();
    renderPage();
    await screen.findByTestId('group-filter-list');
    await user.click(screen.getByTestId('group-filter-g1'));
    await user.click(screen.getByTestId('group-filter-all'));
    await waitFor(() => {
      const calls = mockSearchContacts.mock.calls;
      const lastCall = calls[calls.length - 1][0];
      expect(lastCall).not.toHaveProperty('groupId');
    });
  });

  it('calls searchContacts with sort when sort selection changes', async () => {
    mockSearchContacts.mockResolvedValue([]);
    mockGetGroups.mockResolvedValueOnce([]);
    const user = userEvent.setup();
    renderPage();
    await screen.findByTestId('contacts-sort');
    await user.selectOptions(screen.getByTestId('contacts-sort'), 'email');
    await waitFor(() => {
      expect(mockSearchContacts).toHaveBeenCalledWith(
        expect.objectContaining({ sort: 'email' }),
      );
    });
  });

  it('initializes search from URL search param', async () => {
    mockSearchContacts.mockResolvedValueOnce([]);
    mockGetGroups.mockResolvedValueOnce([]);
    renderPage('/contacts?search=alice');
    const searchInput = screen.getByTestId('contacts-search') as HTMLInputElement;
    expect(searchInput.value).toBe('alice');
  });

  it('calls searchContacts with query when user types in search input', async () => {
    mockSearchContacts.mockResolvedValue([]);
    mockGetGroups.mockResolvedValueOnce([]);
    const user = userEvent.setup();
    renderPage();

    const searchInput = screen.getByTestId('contacts-search');
    await user.type(searchInput, 'alice');

    await waitFor(() => {
      expect(mockSearchContacts).toHaveBeenCalledWith(
        expect.objectContaining({ query: 'alice' }),
      );
    });
  });
});
