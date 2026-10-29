import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { getContact, deleteContact, type Contact } from '../lib/contacts';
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

  useEffect(() => {
    if (!id) return;
    setIsLoading(true);
    setNotFound(false);
    setLoadError(null);
    getContact(id)
      .then((data) => setContact(data))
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

      {contact.tags.length > 0 && (
        <div data-testid="contact-tags">
          <h2 className="section-title">Tags</h2>
          <ul className="tag-list">
            {contact.tags.map((tag) => (
              <li key={tag} className="tag">
                {tag}
              </li>
            ))}
          </ul>
        </div>
      )}

      {contact.groups.length > 0 && (
        <div data-testid="contact-groups">
          <h2 className="section-title">Groups</h2>
          <ul className="group-list">
            {contact.groups.map((group) => (
              <li key={group.id}>{group.name}</li>
            ))}
          </ul>
        </div>
      )}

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
