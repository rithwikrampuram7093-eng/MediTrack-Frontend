import { useState } from 'react';
import { authApi } from '../api/client';
import { Alert } from '../components/Alert';
import { LogoIcon } from '../components/Icons';

export function LoginPage({ notice, onClearNotice, onLoginSuccess, onGoRegister }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    if (onClearNotice) onClearNotice();

    if (!email.trim() || !password) {
      setError('Please enter your email address and password.');
      return;
    }

    setSubmitting(true);
    try {
      const data = await authApi.login({
        email: email.trim(),
        password,
      });
      onLoginSuccess(data.token, data.user);
    } catch (err) {
      setError(err.message || 'Login failed. Please try again.');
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
          <h1>Clinical patient records, organized simply.</h1>
          <p className="auth-brand-copy">
            Securely sign in to manage patient profiles, review medical histories,
            and keep clinic records up to date.
          </p>
          <ul className="auth-feature-list">
            <li>Protected with JWT authentication</li>
            <li>Live patient directory backed by MongoDB</li>
            <li>Fast creation, editing, and record search</li>
          </ul>
        </section>

        <section className="auth-form-panel">
          <div className="auth-form-header">
            <h2>Sign in</h2>
            <p>Enter your account details to access MediTrack.</p>
          </div>

          <Alert type="warning" message={notice} onClose={onClearNotice} />
          <Alert type="error" message={error} onClose={() => setError('')} />

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <div className="field">
              <label htmlFor="login-email">Email Address</label>
              <input
                id="login-email"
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
              <label htmlFor="login-password">Password</label>
              <input
                id="login-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                autoComplete="current-password"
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
              <span>{submitting ? 'Signing in...' : 'Sign in'}</span>
            </button>
          </form>

          <p className="auth-switch">
            New patient account?{' '}
            <button
              type="button"
              className="link-button"
              onClick={onGoRegister}
            >
              Create an account
            </button>
          </p>
        </section>
      </div>
    </div>
  );
}
