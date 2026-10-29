import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import GroupsPage from '../GroupsPage';

vi.mock('../../lib/groups', () => ({
  getGroups: vi.fn(),
  createGroup: vi.fn(),
  renameGroup: vi.fn(),
  deleteGroup: vi.fn(),
}));

import { getGroups, createGroup, renameGroup, deleteGroup } from '../../lib/groups';
const mockGetGroups = vi.mocked(getGroups);
const mockCreateGroup = vi.mocked(createGroup);
const mockRenameGroup = vi.mocked(renameGroup);
const mockDeleteGroup = vi.mocked(deleteGroup);

function renderPage() {
  return render(
    <MemoryRouter>
      <GroupsPage />
    </MemoryRouter>,
  );
}

describe('GroupsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows loading state initially', () => {
    mockGetGroups.mockReturnValue(new Promise(() => {}));
    renderPage();
    expect(screen.getByTestId('groups-loading')).toBeInTheDocument();
  });

  it('renders groups list after load', async () => {
    mockGetGroups.mockResolvedValueOnce([
      { id: 'g1', name: 'Friends' },
      { id: 'g2', name: 'Work' },
    ]);
    renderPage();
    expect(await screen.findByTestId('group-name-g1')).toHaveTextContent('Friends');
    expect(screen.getByTestId('group-name-g2')).toHaveTextContent('Work');
  });

  it('shows empty message when no groups', async () => {
    mockGetGroups.mockResolvedValueOnce([]);
    renderPage();
    expect(await screen.findByTestId('groups-empty')).toBeInTheDocument();
  });

  it('shows load error on fetch failure', async () => {
    mockGetGroups.mockRejectedValueOnce(new Error('Network error'));
    renderPage();
    expect(await screen.findByTestId('groups-load-error')).toBeInTheDocument();
  });

  it('creates a group and adds it to the list', async () => {
    mockGetGroups.mockResolvedValueOnce([]);
    mockCreateGroup.mockResolvedValueOnce({ id: 'g3', name: 'New Group' });
    renderPage();
    await screen.findByTestId('groups-empty');
    await userEvent.type(screen.getByTestId('new-group-name-input'), 'New Group');
    await userEvent.click(screen.getByTestId('create-group-btn'));
    await waitFor(() => {
      expect(mockCreateGroup).toHaveBeenCalledWith('New Group');
    });
    expect(await screen.findByTestId('group-name-g3')).toHaveTextContent('New Group');
  });

  it('shows 409 duplicate error inline on create', async () => {
    mockGetGroups.mockResolvedValueOnce([]);
    const err = Object.assign(new Error('Conflict'), { status: 409 });
    mockCreateGroup.mockRejectedValueOnce(err);
    renderPage();
    await screen.findByTestId('groups-empty');
    await userEvent.type(screen.getByTestId('new-group-name-input'), 'Clients');
    await userEvent.click(screen.getByTestId('create-group-btn'));
    expect(await screen.findByTestId('create-group-error')).toHaveTextContent(
      'A group named "Clients" already exists.',
    );
  });

  it('renames a group', async () => {
    mockGetGroups.mockResolvedValueOnce([{ id: 'g1', name: 'Friends' }]);
    mockRenameGroup.mockResolvedValueOnce({ id: 'g1', name: 'BFFs' });
    renderPage();
    await screen.findByTestId('group-name-g1');
    await userEvent.click(screen.getByTestId('rename-group-btn-g1'));
    const input = screen.getByTestId('edit-name-input-g1');
    await userEvent.clear(input);
    await userEvent.type(input, 'BFFs');
    await userEvent.click(screen.getByTestId('save-group-btn-g1'));
    await waitFor(() => {
      expect(mockRenameGroup).toHaveBeenCalledWith('g1', 'BFFs');
    });
    expect(await screen.findByTestId('group-name-g1')).toHaveTextContent('BFFs');
  });

  it('shows 409 duplicate error inline on rename', async () => {
    mockGetGroups.mockResolvedValueOnce([{ id: 'g1', name: 'Friends' }]);
    const err = Object.assign(new Error('Conflict'), { status: 409 });
    mockRenameGroup.mockRejectedValueOnce(err);
    renderPage();
    await screen.findByTestId('group-name-g1');
    await userEvent.click(screen.getByTestId('rename-group-btn-g1'));
    const input = screen.getByTestId('edit-name-input-g1');
    await userEvent.clear(input);
    await userEvent.type(input, 'Work');
    await userEvent.click(screen.getByTestId('save-group-btn-g1'));
    expect(await screen.findByTestId('edit-group-error-g1')).toHaveTextContent(
      'A group named "Work" already exists.',
    );
  });

  it('cancels edit without saving', async () => {
    mockGetGroups.mockResolvedValueOnce([{ id: 'g1', name: 'Friends' }]);
    renderPage();
    await screen.findByTestId('group-name-g1');
    await userEvent.click(screen.getByTestId('rename-group-btn-g1'));
    expect(screen.getByTestId('edit-name-input-g1')).toBeInTheDocument();
    await userEvent.click(screen.getByTestId('cancel-edit-btn-g1'));
    expect(screen.queryByTestId('edit-name-input-g1')).not.toBeInTheDocument();
    expect(screen.getByTestId('group-name-g1')).toHaveTextContent('Friends');
  });

  it('deletes a group and removes it from the list', async () => {
    mockGetGroups.mockResolvedValueOnce([{ id: 'g1', name: 'Friends' }]);
    mockDeleteGroup.mockResolvedValueOnce(undefined);
    renderPage();
    await screen.findByTestId('group-name-g1');
    await userEvent.click(screen.getByTestId('delete-group-btn-g1'));
    await waitFor(() => {
      expect(mockDeleteGroup).toHaveBeenCalledWith('g1');
    });
    expect(screen.queryByTestId('group-name-g1')).not.toBeInTheDocument();
  });

  it('shows delete error on failure', async () => {
    mockGetGroups.mockResolvedValueOnce([{ id: 'g1', name: 'Friends' }]);
    mockDeleteGroup.mockRejectedValueOnce(new Error('Server error'));
    renderPage();
    await screen.findByTestId('group-name-g1');
    await userEvent.click(screen.getByTestId('delete-group-btn-g1'));
    expect(await screen.findByTestId('delete-group-error')).toBeInTheDocument();
  });

  it('does not submit create form when name is empty', async () => {
    mockGetGroups.mockResolvedValueOnce([]);
    renderPage();
    await screen.findByTestId('groups-empty');
    expect(screen.getByTestId('create-group-btn')).toBeDisabled();
  });
});
