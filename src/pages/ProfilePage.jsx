import { useState } from 'react';
import { authApi } from '../api/client';
import { Alert } from '../components/Alert';

export function ProfilePage({ user, onUserUpdated }) {
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [profileError, setProfileError] = useState('');
  const [profileSuccess, setProfileSuccess] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  const saveProfile = async (event) => {
    event.preventDefault();
    setProfileError('');
    setProfileSuccess('');
    setSavingProfile(true);
    try {
      const result = await authApi.updateProfile({ name: name.trim(), email: email.trim() });
      onUserUpdated(result.user);
      setName(result.user.name);
      setEmail(result.user.email);
      setProfileSuccess(result.message);
    } catch (error) {
      setProfileError(error.message || 'Unable to update your profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const savePassword = async (event) => {
    event.preventDefault();
    setPasswordError('');
    setPasswordSuccess('');
    if (newPassword !== confirmPassword) {
      setPasswordError('New passwords do not match.');
      return;
    }
    if (new TextEncoder().encode(newPassword).length > 72) {
      setPasswordError('New password must be 72 bytes or fewer.');
      return;
    }

    setSavingPassword(true);
    try {
      const result = await authApi.changePassword({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordSuccess(result.message);
    } catch (error) {
      setPasswordError(error.message || 'Unable to change your password.');
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">My Profile</h1>
          <p className="page-subtitle">Update your account details and password.</p>
        </div>
      </div>

      <section className="card form-card">
        <h2 className="section-title">Account details</h2>
        <p className="section-subtitle">Account role: {user?.role || 'patient'}</p>
        <Alert type="success" message={profileSuccess} />
        <Alert type="error" message={profileError} />
        <form className="auth-form" onSubmit={saveProfile}>
          <div className="field">
            <label htmlFor="profile-name">Full name</label>
            <input id="profile-name" value={name} onChange={(event) => setName(event.target.value)} required maxLength={100} />
          </div>
          <div className="field">
            <label htmlFor="profile-email">Email address</label>
            <input id="profile-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
          </div>
          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={savingProfile}>
              {savingProfile ? 'Saving...' : 'Save profile'}
            </button>
          </div>
        </form>
      </section>

      <section className="card form-card">
        <h2 className="section-title">Change password</h2>
        <p className="section-subtitle">Use at least 8 characters; passwords are never returned by the API.</p>
        <Alert type="success" message={passwordSuccess} />
        <Alert type="error" message={passwordError} />
        <form className="auth-form" onSubmit={savePassword}>
          <div className="field">
            <label htmlFor="current-password">Current password</label>
            <input id="current-password" type="password" autoComplete="current-password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} required />
          </div>
          <div className="field">
            <label htmlFor="new-password">New password</label>
            <input id="new-password" type="password" autoComplete="new-password" minLength={8} value={newPassword} onChange={(event) => setNewPassword(event.target.value)} required />
          </div>
          <div className="field">
            <label htmlFor="confirm-new-password">Confirm new password</label>
            <input id="confirm-new-password" type="password" autoComplete="new-password" minLength={8} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} required />
          </div>
          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={savingPassword}>
              {savingPassword ? 'Changing...' : 'Change password'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
