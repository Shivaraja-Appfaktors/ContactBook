import { useEffect, useState } from 'react';
import { getGroups, createGroup, renameGroup, deleteGroup, type Group } from '../lib/groups';
import '../styles/forms.css';
import './GroupsPage.css';

export default function GroupsPage() {
  const [groups, setGroups] = useState<Group[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [newName, setNewName] = useState('');
  const [createError, setCreateError] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  const [editId, setEditId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editError, setEditError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    loadGroups();
  }, []);

  function loadGroups() {
    setIsLoading(true);
    setLoadError(null);
    getGroups()
      .then(setGroups)
      .catch(() => setLoadError('Failed to load groups. Please try again.'))
      .finally(() => setIsLoading(false));
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const name = newName.trim();
    if (!name) return;
    setIsCreating(true);
    setCreateError(null);
    try {
      const group = await createGroup(name);
      setGroups((prev) => [...prev, group]);
      setNewName('');
    } catch (err: unknown) {
      const e = err as { status?: number; message?: string };
      if (e.status === 409) {
        setCreateError(`A group named "${name}" already exists.`);
      } else {
        setCreateError('Failed to create group. Please try again.');
      }
    } finally {
      setIsCreating(false);
    }
  }

  function startEdit(group: Group) {
    setEditId(group.id);
    setEditName(group.name);
    setEditError(null);
  }

  function cancelEdit() {
    setEditId(null);
    setEditName('');
    setEditError(null);
  }

  async function handleRename(e: React.FormEvent) {
    e.preventDefault();
    if (!editId) return;
    const name = editName.trim();
    if (!name) return;
    setIsSaving(true);
    setEditError(null);
    try {
      const updated = await renameGroup(editId, name);
      setGroups((prev) => prev.map((g) => (g.id === editId ? updated : g)));
      setEditId(null);
      setEditName('');
    } catch (err: unknown) {
      const e = err as { status?: number };
      if (e.status === 409) {
        setEditError(`A group named "${name}" already exists.`);
      } else {
        setEditError('Failed to rename group. Please try again.');
      }
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDelete(group: Group) {
    setDeleteError(null);
    try {
      await deleteGroup(group.id);
      setGroups((prev) => prev.filter((g) => g.id !== group.id));
    } catch {
      setDeleteError(`Failed to delete group "${group.name}". Please try again.`);
    }
  }

  return (
    <div data-testid="groups-page">
      <h1>Groups</h1>

      <section className="groups-create-section" aria-label="Create group">
        <form onSubmit={handleCreate} className="groups-create-form" data-testid="create-group-form">
          <div className="form-field">
            <label htmlFor="new-group-name">New group name</label>
            <input
              id="new-group-name"
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Enter group name"
              data-testid="new-group-name-input"
              disabled={isCreating}
              aria-invalid={createError ? 'true' : undefined}
            />
            {createError && (
              <span className="field-error" data-testid="create-group-error" role="alert">
                {createError}
              </span>
            )}
          </div>
          <button
            type="submit"
            className="btn-primary"
            data-testid="create-group-btn"
            disabled={isCreating || !newName.trim()}
          >
            {isCreating ? 'Creating…' : 'Create Group'}
          </button>
        </form>
      </section>

      {deleteError && (
        <p role="alert" className="server-error" data-testid="delete-group-error">
          {deleteError}
        </p>
      )}

      {isLoading && (
        <div data-testid="groups-loading" aria-live="polite">
          Loading…
        </div>
      )}

      {loadError && (
        <p role="alert" className="server-error" data-testid="groups-load-error">
          {loadError}
        </p>
      )}

      {!isLoading && !loadError && (
        <ul className="groups-list" data-testid="groups-list" aria-label="Groups">
          {groups.length === 0 && (
            <li className="groups-empty" data-testid="groups-empty">
              No groups yet. Create one above.
            </li>
          )}
          {groups.map((group) => (
            <li key={group.id} className="group-item" data-testid={`group-item-${group.id}`}>
              {editId === group.id ? (
                <form onSubmit={handleRename} className="group-edit-form" data-testid={`edit-form-${group.id}`}>
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    data-testid={`edit-name-input-${group.id}`}
                    disabled={isSaving}
                    aria-label="Edit group name"
                    aria-invalid={editError ? 'true' : undefined}
                  />
                  {editError && (
                    <span className="field-error" data-testid={`edit-group-error-${group.id}`} role="alert">
                      {editError}
                    </span>
                  )}
                  <div className="group-edit-actions">
                    <button
                      type="submit"
                      className="btn-primary"
                      data-testid={`save-group-btn-${group.id}`}
                      disabled={isSaving || !editName.trim()}
                    >
                      {isSaving ? 'Saving…' : 'Save'}
                    </button>
                    <button
                      type="button"
                      className="btn-secondary"
                      data-testid={`cancel-edit-btn-${group.id}`}
                      onClick={cancelEdit}
                      disabled={isSaving}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <div className="group-row">
                  <span className="group-name" data-testid={`group-name-${group.id}`}>
                    {group.name}
                  </span>
                  <div className="group-actions">
                    <button
                      type="button"
                      className="btn-secondary"
                      data-testid={`rename-group-btn-${group.id}`}
                      onClick={() => startEdit(group)}
                    >
                      Rename
                    </button>
                    <button
                      type="button"
                      className="btn-danger"
                      data-testid={`delete-group-btn-${group.id}`}
                      onClick={() => handleDelete(group)}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
