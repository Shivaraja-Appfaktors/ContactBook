import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { createContact, type ContactPayload } from '../lib/contacts';
import '../styles/forms.css';

export default function ContactCreatePage() {
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ContactPayload>({ mode: 'onSubmit' });

  const onSubmit = async (data: ContactPayload) => {
    setIsSubmitting(true);
    setServerError(null);
    try {
      const contact = await createContact(data);
      navigate(`/contacts/${contact.id}`);
    } catch (err: unknown) {
      const apiErr = err as Error & { status?: number };
      if (apiErr.status === 400) {
        setServerError('Validation failed — please check your input and try again.');
      } else {
        setServerError('An unexpected error occurred. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div data-testid="contact-create-page">
      <h1>New Contact</h1>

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
            {isSubmitting ? 'Saving…' : 'Save Contact'}
          </button>
          <button
            type="button"
            className="btn-secondary"
            disabled={isSubmitting}
            onClick={() => navigate('/contacts')}
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
