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
  assignGroup: vi.fn(),
  removeGroup: vi.fn(),
  addTag: vi.fn(),
  removeTag: vi.fn(),
}));

vi.mock('../../lib/groups', () => ({
  getGroups: vi.fn(),
}));

import { getContact, deleteContact, assignGroup, removeGroup, addTag, removeTag } from '../../lib/contacts';
import { getGroups } from '../../lib/groups';
const mockGetContact = vi.mocked(getContact);
const mockDeleteContact = vi.mocked(deleteContact);
const mockAssignGroup = vi.mocked(assignGroup);
const mockRemoveGroup = vi.mocked(removeGroup);
const mockAddTag = vi.mocked(addTag);
const mockRemoveTag = vi.mocked(removeTag);
const mockGetGroups = vi.mocked(getGroups);

const mockContact = {
  id: 'test-001',
  name: 'Alice Smith',
  email: 'alice@example.com',
  phone: '1234567890',
  tags: ['friend', 'work'],
  groups: [{ id: 'g1', name: 'Coworkers' }],
};

const mockAllGroups = [
  { id: 'g1', name: 'Coworkers' },
  { id: 'g2', name: 'Friends' },
];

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
    mockGetGroups.mockResolvedValue(mockAllGroups);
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

  it('renders tags with remove buttons', async () => {
    mockGetContact.mockResolvedValueOnce(mockContact);
    renderPage();
    await screen.findByTestId('contact-name');
    expect(screen.getByTestId('contact-tags')).toBeInTheDocument();
    expect(screen.getByTestId('remove-tag-friend')).toBeInTheDocument();
    expect(screen.getByTestId('remove-tag-work')).toBeInTheDocument();
  });

  it('renders groups with remove buttons', async () => {
    mockGetContact.mockResolvedValueOnce(mockContact);
    renderPage();
    await screen.findByTestId('contact-name');
    expect(screen.getByTestId('contact-groups')).toBeInTheDocument();
    expect(screen.getByText('Coworkers')).toBeInTheDocument();
    expect(screen.getByTestId('remove-group-g1')).toBeInTheDocument();
  });

  it('shows edit link pointing to edit route', async () => {
    mockGetContact.mockResolvedValueOnce(mockContact);
    renderPage();
    await screen.findByTestId('contact-name');
    const editLink = screen.getByTestId('edit-link');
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

  it('removes a tag when remove button clicked', async () => {
    mockGetContact.mockResolvedValueOnce(mockContact);
    mockRemoveTag.mockResolvedValueOnce(undefined);
    renderPage();
    await screen.findByTestId('contact-name');
    await userEvent.click(screen.getByTestId('remove-tag-friend'));
    await waitFor(() => {
      expect(mockRemoveTag).toHaveBeenCalledWith('test-001', 'friend');
    });
    expect(screen.queryByTestId('remove-tag-friend')).not.toBeInTheDocument();
  });

  it('adds a new tag', async () => {
    mockGetContact.mockResolvedValueOnce({ ...mockContact, tags: [] });
    mockAddTag.mockResolvedValueOnce(undefined);
    renderPage();
    await screen.findByTestId('contact-name');
    await userEvent.type(screen.getByTestId('new-tag-input'), 'vip');
    await userEvent.click(screen.getByTestId('add-tag-btn'));
    await waitFor(() => {
      expect(mockAddTag).toHaveBeenCalledWith('test-001', 'vip');
    });
    expect(await screen.findByTestId('remove-tag-vip')).toBeInTheDocument();
  });

  it('shows tag error on add failure', async () => {
    mockGetContact.mockResolvedValueOnce(mockContact);
    mockAddTag.mockRejectedValueOnce(new Error('Server error'));
    renderPage();
    await screen.findByTestId('contact-name');
    await userEvent.type(screen.getByTestId('new-tag-input'), 'newtag');
    await userEvent.click(screen.getByTestId('add-tag-btn'));
    expect(await screen.findByTestId('tag-error')).toBeInTheDocument();
  });

  it('removes a group when remove button clicked', async () => {
    mockGetContact.mockResolvedValueOnce(mockContact);
    mockRemoveGroup.mockResolvedValueOnce(undefined);
    renderPage();
    await screen.findByTestId('contact-name');
    await userEvent.click(screen.getByTestId('remove-group-g1'));
    await waitFor(() => {
      expect(mockRemoveGroup).toHaveBeenCalledWith('test-001', 'g1');
    });
    expect(screen.queryByTestId('remove-group-g1')).not.toBeInTheDocument();
  });

  it('assigns a group from dropdown', async () => {
    mockGetContact.mockResolvedValueOnce({ ...mockContact, groups: [] });
    mockAssignGroup.mockResolvedValueOnce(undefined);
    renderPage();
    await screen.findByTestId('contact-name');
    const select = screen.getByTestId('group-select');
    await userEvent.selectOptions(select, 'g1');
    await userEvent.click(screen.getByTestId('assign-group-btn'));
    await waitFor(() => {
      expect(mockAssignGroup).toHaveBeenCalledWith('test-001', 'g1');
    });
    expect(await screen.findByTestId('remove-group-g1')).toBeInTheDocument();
  });

  it('shows group error on remove failure', async () => {
    mockGetContact.mockResolvedValueOnce(mockContact);
    mockRemoveGroup.mockRejectedValueOnce(new Error('Server error'));
    renderPage();
    await screen.findByTestId('contact-name');
    await userEvent.click(screen.getByTestId('remove-group-g1'));
    expect(await screen.findByTestId('group-error')).toBeInTheDocument();
  });

  it('hides assign dropdown when all groups are already assigned', async () => {
    const allAssigned = { ...mockContact, groups: mockAllGroups };
    mockGetContact.mockResolvedValueOnce(allAssigned);
    renderPage();
    await screen.findByTestId('contact-name');
    expect(screen.queryByTestId('assign-group-form')).not.toBeInTheDocument();
  });
});
