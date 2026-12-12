import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { useAuth } from '../context/AuthContext';
import api, { apiError } from '../lib/api';
import type { User } from '../types';

export function SettingsPage() {
  const { user, logout, updateUser } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [profileBusy, setProfileBusy] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordBusy, setPasswordBusy] = useState(false);

  async function saveProfile(e: FormEvent) {
    e.preventDefault();
    setProfileBusy(true);
    try {
      const { data } = await api.put<User>('/profile', { name: name.trim() });
      updateUser(data);
      toast.success(`Profile saved for ${data.name}`);
    } catch (err) {
      toast.error(apiError(err));
    } finally {
      setProfileBusy(false);
    }
  }

  async function changePassword(e: FormEvent) {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      toast.error('New passwords do not match');
      return;
    }
    setPasswordBusy(true);
    try {
      await api.put('/profile/password', { currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      toast.success('Password updated successfully');
    } catch (err) {
      toast.error(apiError(err));
    } finally {
      setPasswordBusy(false);
    }
  }

  return (
    <div className="page">
      <div className="page-intro">
        <div>
          <p className="eyebrow">ACCOUNT</p>
          <h2>Settings</h2>
          <p>Manage your profile, password, and session.</p>
        </div>
      </div>

      <section className="card settings-card">
        <h3>Profile</h3>
        <form onSubmit={saveProfile}>
          <label>
            Display name
            <input
              required
              minLength={2}
              maxLength={100}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          <label>
            Email address
            <input value={user?.email || ''} disabled />
          </label>
          <button type="submit" disabled={profileBusy} className="button primary">
            {profileBusy ? 'Saving…' : 'Save changes'}
          </button>
        </form>
      </section>

      <section className="card settings-card">
        <h3>Change password</h3>
        <form onSubmit={changePassword}>
          <label>
            Current password
            <input
              required
              type="password"
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
            />
          </label>
          <label>
            New password
            <input
              required
              type="password"
              minLength={8}
              maxLength={100}
              autoComplete="new-password"
              placeholder="At least 8 characters"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
          </label>
          <label>
            Confirm new password
            <input
              required
              type="password"
              minLength={8}
              maxLength={100}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
          </label>
          <button type="submit" disabled={passwordBusy} className="button primary">
            {passwordBusy ? 'Updating…' : 'Update password'}
          </button>
        </form>
      </section>

      <section className="card settings-card danger-zone">
        <h3>Sign out</h3>
        <p>End your active SpendWise session on this device.</p>
        <button type="button" className="button ghost" onClick={logout}>
          Sign out
        </button>
      </section>
    </div>
  );
}
