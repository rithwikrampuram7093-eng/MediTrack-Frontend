import { useState } from 'react';
import { authApi } from '../api/client';
import { Alert } from '../components/Alert';
import { LogoIcon } from '../components/Icons';

export function RegisterPage({ onRegisterSuccess, onGoLogin }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    if (!name.trim() || !email.trim() || !password || !confirmPassword) {
      setError('Please complete all fields.');
      return;
    }

    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    if (new TextEncoder().encode(password).length > 72) {
      setError('Password must be 72 bytes or fewer.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const data = await authApi.register({
        name: name.trim(),
        email: email.trim(),
        password,
      });
      onRegisterSuccess(data.token, data.user);
    } catch (err) {
      setError(err.message || 'Registration failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-shell">
        <section className="auth-brand-panel" aria-label="About MediTrack">
          <div className="auth-logo">
            <span className="brand-mark brand-mark-inverse">
              <LogoIcon className="icon" />
            </span>
            <span className="auth-logo-text">MediTrack</span>
          </div>
          <h1>Create your patient account.</h1>
          <p className="auth-brand-copy">
            Register to access the MediTrack portal. Public registration creates
            standard <strong>Patient</strong> accounts only.
          </p>
          <ul className="auth-feature-list">
            <li>Passwords hashed securely on the server</li>
            <li>Minimum 8-character password protection</li>
            <li>Instant sign-in after registration</li>
          </ul>
        </section>

        <section className="auth-form-panel">
          <div className="auth-form-header">
            <h2>Patient Registration</h2>
            <p>Fill in your details to get started with MediTrack.</p>
          </div>

          <Alert type="error" message={error} onClose={() => setError('')} />

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <div className="field">
              <label htmlFor="register-name">Full Name</label>
              <input
                id="register-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Arjun Mehta"
                autoComplete="name"
                disabled={submitting}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="register-email">Email Address</label>
              <input
                id="register-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
                disabled={submitting}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="register-password">Password</label>
              <input
                id="register-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
                autoComplete="new-password"
                disabled={submitting}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="register-confirm">Confirm Password</label>
              <input
                id="register-confirm"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter your password"
                autoComplete="new-password"
                disabled={submitting}
                required
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-block"
              disabled={submitting}
            >
              {submitting && (
                <span className="spinner spinner-light" aria-hidden="true" />
              )}
              <span>{submitting ? 'Creating account...' : 'Create account'}</span>
            </button>
          </form>

          <p className="auth-switch">
            Already have an account?{' '}
            <button
              type="button"
              className="link-button"
              onClick={onGoLogin}
            >
              Sign in
            </button>
          </p>
        </section>
      </div>
    </div>
  );
}
