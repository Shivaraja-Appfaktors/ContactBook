import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { getContact, updateContact, type ContactPayload } from '../lib/contacts';
import '../styles/forms.css';

export default function ContactEditPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ContactPayload>({ mode: 'onSubmit' });

  useEffect(() => {
    if (!id) return;
    setIsLoading(true);
    setNotFound(false);
    getContact(id)
      .then((contact) => {
        reset({ name: contact.name, email: contact.email, phone: contact.phone });
      })
      .catch((err: Error & { status?: number }) => {
        if (err.status === 404) setNotFound(true);
        else setServerError('Failed to load contact. Please try again.');
      })
      .finally(() => setIsLoading(false));
  }, [id, reset]);

  const onSubmit = async (data: ContactPayload) => {
    if (!id) return;
    setIsSubmitting(true);
    setServerError(null);
    try {
      await updateContact(id, data);
      navigate(`/contacts/${id}`);
    } catch (err: unknown) {
      const apiErr = err as Error & { status?: number };
      if (apiErr.status === 400) {
        setServerError('Validation failed — please check your input and try again.');
      } else if (apiErr.status === 404) {
        setServerError('Contact not found.');
      } else {
        setServerError('An unexpected error occurred. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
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

  return (
    <div data-testid="contact-edit-page">
      <h1>Edit Contact</h1>

      {serverError && (
        <p role="alert" className="server-error" data-testid="server-error">
          {serverError}
        </p>
      )}

      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <div className="form-field">
          <label htmlFor="name">Name *</label>
          <input
            id="name"
            type="text"
            data-testid="name-input"
            aria-invalid={!!errors.name}
            aria-describedby={errors.name ? 'name-error' : undefined}
            {...register('name', { required: 'Name is required' })}
          />
          {errors.name && (
            <span id="name-error" role="alert" className="field-error" data-testid="name-error">
              {errors.name.message}
            </span>
          )}
        </div>

        <div className="form-field">
          <label htmlFor="email">Email</label>
          <input
            id="email"
            type="email"
            data-testid="email-input"
            aria-invalid={!!errors.email}
            aria-describedby={errors.email ? 'email-error' : undefined}
            {...register('email', {
              pattern: {
                value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                message: 'Invalid email format',
              },
            })}
          />
          {errors.email && (
            <span id="email-error" role="alert" className="field-error" data-testid="email-error">
              {errors.email.message}
            </span>
          )}
        </div>

        <div className="form-field">
          <label htmlFor="phone">Phone</label>
          <input
            id="phone"
            type="tel"
            data-testid="phone-input"
            aria-invalid={!!errors.phone}
            aria-describedby={errors.phone ? 'phone-error' : undefined}
            {...register('phone', {
              pattern: {
                value: /^[+\d][\d\s\-(). ]{6,20}$/,
                message: 'Invalid phone format',
              },
            })}
          />
          {errors.phone && (
            <span id="phone-error" role="alert" className="field-error" data-testid="phone-error">
              {errors.phone.message}
            </span>
          )}
        </div>

        <div className="form-actions">
          <button
            type="submit"
            className="btn-primary"
            disabled={isSubmitting}
            data-testid="submit-btn"
          >
            {isSubmitting ? 'Saving…' : 'Save Changes'}
          </button>
          <button
            type="button"
            className="btn-secondary"
            disabled={isSubmitting}
            onClick={() => navigate(`/contacts/${id}`)}
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
