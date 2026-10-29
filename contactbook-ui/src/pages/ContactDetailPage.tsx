import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  getContact,
  deleteContact,
  assignGroup,
  removeGroup,
  addTag,
  removeTag,
  type Contact,
} from '../lib/contacts';
import { getGroups, type Group } from '../lib/groups';
import '../styles/forms.css';

export default function ContactDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [contact, setContact] = useState<Contact | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [showConfirm, setShowConfirm] = useState(false);

  const [allGroups, setAllGroups] = useState<Group[]>([]);
  const [groupError, setGroupError] = useState<string | null>(null);
  const [selectedGroupId, setSelectedGroupId] = useState('');
  const [isAssigning, setIsAssigning] = useState(false);

  const [newTag, setNewTag] = useState('');
  const [tagError, setTagError] = useState<string | null>(null);
  const [isAddingTag, setIsAddingTag] = useState(false);

  useEffect(() => {
    if (!id) return;
    setIsLoading(true);
    setNotFound(false);
    setLoadError(null);
    Promise.all([getContact(id), getGroups()])
      .then(([contactData, groupData]) => {
        setContact(contactData);
        setAllGroups(groupData);
      })
      .catch((err: Error & { status?: number }) => {
        if (err.status === 404) setNotFound(true);
        else setLoadError('Failed to load contact. Please try again.');
      })
      .finally(() => setIsLoading(false));
  }, [id]);

  const handleDelete = async () => {
    if (!id) return;
    setIsDeleting(true);
    setDeleteError(null);
    try {
      await deleteContact(id);
      navigate('/contacts');
    } catch {
      setDeleteError('Failed to delete contact. Please try again.');
      setIsDeleting(false);
      setShowConfirm(false);
    }
  };

  const assignedGroupIds = new Set(contact?.groups.map((g) => g.id) ?? []);
  const availableGroups = allGroups.filter((g) => !assignedGroupIds.has(g.id));

  async function handleAssignGroup(e: React.FormEvent) {
    e.preventDefault();
    if (!id || !selectedGroupId) return;
    setIsAssigning(true);
    setGroupError(null);
    try {
      await assignGroup(id, selectedGroupId);
      const group = allGroups.find((g) => g.id === selectedGroupId);
      if (group) {
        setContact((prev) =>
          prev ? { ...prev, groups: [...prev.groups, group] } : prev,
        );
      }
      setSelectedGroupId('');
    } catch {
      setGroupError('Failed to assign group. Please try again.');
    } finally {
      setIsAssigning(false);
    }
  }

  async function handleRemoveGroup(groupId: string) {
    if (!id) return;
    setGroupError(null);
    try {
      await removeGroup(id, groupId);
      setContact((prev) =>
        prev ? { ...prev, groups: prev.groups.filter((g) => g.id !== groupId) } : prev,
      );
    } catch {
      setGroupError('Failed to remove group. Please try again.');
    }
  }

  async function handleAddTag(e: React.FormEvent) {
    e.preventDefault();
    const tag = newTag.trim();
    if (!id || !tag) return;
    setIsAddingTag(true);
    setTagError(null);
    try {
      await addTag(id, tag);
      setContact((prev) =>
        prev && !prev.tags.includes(tag)
          ? { ...prev, tags: [...prev.tags, tag] }
          : prev,
      );
      setNewTag('');
    } catch {
      setTagError('Failed to add tag. Please try again.');
    } finally {
      setIsAddingTag(false);
    }
  }

  async function handleRemoveTag(tag: string) {
    if (!id) return;
    setTagError(null);
    try {
      await removeTag(id, tag);
      setContact((prev) =>
        prev ? { ...prev, tags: prev.tags.filter((t) => t !== tag) } : prev,
      );
    } catch {
      setTagError('Failed to remove tag. Please try again.');
    }
  }

  if (isLoading) {
    return (
      <div data-testid="loading" aria-live="polite">
        Loading…
      </div>
    );
  }

  if (notFound) {
    return <div data-testid="not-found">Contact not found.</div>;
  }

  if (loadError) {
    return (
      <div role="alert" data-testid="load-error">
        {loadError}
      </div>
    );
  }

  if (!contact) return null;

  return (
    <div data-testid="contact-detail-page">
      <h1 data-testid="contact-name">{contact.name}</h1>

      <dl className="contact-fields">
        {contact.email && (
          <>
            <dt>Email</dt>
            <dd data-testid="contact-email">{contact.email}</dd>
          </>
        )}
        {contact.phone && (
          <>
            <dt>Phone</dt>
            <dd data-testid="contact-phone">{contact.phone}</dd>
          </>
        )}
      </dl>

      {/* Tags section */}
      <div data-testid="contact-tags-section">
        <h2 className="section-title">Tags</h2>
        {tagError && (
          <p role="alert" className="server-error" data-testid="tag-error">
            {tagError}
          </p>
        )}
        {contact.tags.length > 0 && (
          <ul className="tag-list" data-testid="contact-tags">
            {contact.tags.map((tag) => (
              <li key={tag} className="tag tag-removable">
                <span>{tag}</span>
                <button
                  type="button"
                  className="tag-remove-btn"
                  data-testid={`remove-tag-${tag}`}
                  aria-label={`Remove tag ${tag}`}
                  onClick={() => handleRemoveTag(tag)}
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        )}
        <form onSubmit={handleAddTag} className="tag-add-form" data-testid="add-tag-form">
          <input
            type="text"
            value={newTag}
            onChange={(e) => setNewTag(e.target.value)}
            placeholder="Add a tag"
            aria-label="New tag"
            data-testid="new-tag-input"
            disabled={isAddingTag}
          />
          <button
            type="submit"
            className="btn-secondary"
            data-testid="add-tag-btn"
            disabled={isAddingTag || !newTag.trim()}
          >
            {isAddingTag ? 'Adding…' : 'Add Tag'}
          </button>
        </form>
      </div>

      {/* Groups section */}
      <div data-testid="contact-groups-section">
        <h2 className="section-title">Groups</h2>
        {groupError && (
          <p role="alert" className="server-error" data-testid="group-error">
            {groupError}
          </p>
        )}
        {contact.groups.length > 0 && (
          <ul className="group-list" data-testid="contact-groups">
            {contact.groups.map((group) => (
              <li key={group.id} className="group-list-item">
                <span>{group.name}</span>
                <button
                  type="button"
                  className="btn-danger group-remove-btn"
                  data-testid={`remove-group-${group.id}`}
                  aria-label={`Remove from group ${group.name}`}
                  onClick={() => handleRemoveGroup(group.id)}
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}
        {availableGroups.length > 0 && (
          <form onSubmit={handleAssignGroup} className="group-assign-form" data-testid="assign-group-form">
            <select
              value={selectedGroupId}
              onChange={(e) => setSelectedGroupId(e.target.value)}
              aria-label="Select group to assign"
              data-testid="group-select"
              disabled={isAssigning}
            >
              <option value="">Select a group…</option>
              {availableGroups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="btn-secondary"
              data-testid="assign-group-btn"
              disabled={isAssigning || !selectedGroupId}
            >
              {isAssigning ? 'Assigning…' : 'Assign to Group'}
            </button>
          </form>
        )}
      </div>

      {deleteError && (
        <p role="alert" className="server-error" data-testid="delete-error">
          {deleteError}
        </p>
      )}

      <div className="contact-actions">
        <Link to={`/contacts/${id}/edit`} className="btn-edit" data-testid="edit-link">
          Edit
        </Link>
        <button
          type="button"
          className="btn-danger"
          data-testid="delete-btn"
          onClick={() => setShowConfirm(true)}
          disabled={isDeleting}
        >
          Delete
        </button>
      </div>

      {showConfirm && (
        <div className="confirm-overlay" data-testid="confirm-overlay">
          <div role="dialog" aria-modal="true" className="confirm-dialog" data-testid="confirm-dialog">
            <p>Delete <strong>{contact.name}</strong>? This cannot be undone.</p>
            <div className="confirm-actions">
              <button
                type="button"
                className="btn-secondary"
                data-testid="cancel-delete-btn"
                onClick={() => setShowConfirm(false)}
                disabled={isDeleting}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn-danger"
                data-testid="confirm-delete-btn"
                onClick={handleDelete}
                disabled={isDeleting}
              >
                {isDeleting ? 'Deleting…' : 'Yes, Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
