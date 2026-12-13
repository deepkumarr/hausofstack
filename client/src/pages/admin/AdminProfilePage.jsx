import React, { useState } from 'react';
import { Save, KeyRound } from 'lucide-react';
import { api } from '../../api/client';
import { useApp } from '../../context/AppContext';
import { Button } from '../../components/ui/Button';

export function AdminProfilePage() {
  const { adminUser, setAdminUser, notify } = useApp();
  const [profile, setProfile] = useState({
    name: adminUser?.name || '',
    bio: adminUser?.bio || '',
    avatarUrl: adminUser?.avatarUrl || '',
  });
  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  const saveProfile = async (e) => {
    e.preventDefault();
    try {
      const res = await api.put('/admin/auth/profile', profile);
      setAdminUser(res.data.data);
      notify('Profile updated');
    } catch (err) {
      notify(err?.response?.data?.message || 'Update failed', 'error');
    }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    if (passwords.newPassword !== passwords.confirmPassword) {
      notify('New passwords do not match', 'error');
      return;
    }
    try {
      await api.put('/admin/auth/change-password', {
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword,
      });
      notify('Password updated successfully');
      setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      notify(err?.response?.data?.message || 'Password change failed', 'error');
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl sm:text-3xl font-display font-bold">Profile &amp; Security</h1>
        <p className="text-sm opacity-70">Manage your admin profile and update your password.</p>
      </div>

      <form
        onSubmit={saveProfile}
        className="bg-white text-ink border border-line rounded-md p-6 space-y-4 text-xs"
      >
        <h2 className="font-display font-bold text-lg">Admin Profile</h2>
        <label className="block space-y-1">
          <span className="font-semibold">Display Name</span>
          <input
            required
            value={profile.name}
            onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))}
            className="w-full px-3 py-2 border border-line rounded-sm text-sm"
          />
        </label>
        <label className="block space-y-1">
          <span className="font-semibold">Bio</span>
          <textarea
            rows={2}
            value={profile.bio}
            onChange={(e) => setProfile((p) => ({ ...p, bio: e.target.value }))}
            className="w-full px-3 py-2 border border-line rounded-sm text-sm"
          />
        </label>
        <Button type="submit" size="sm">
          <Save className="w-4 h-4" /> Save Profile
        </Button>
      </form>

      <form
        onSubmit={changePassword}
        className="bg-white text-ink border border-line rounded-md p-6 space-y-4 text-xs"
      >
        <h2 className="font-display font-bold text-lg">Change Password</h2>
        <label className="block space-y-1">
          <span className="font-semibold">Current Password</span>
          <input
            type="password"
            required
            value={passwords.currentPassword}
            onChange={(e) => setPasswords((p) => ({ ...p, currentPassword: e.target.value }))}
            className="w-full px-3 py-2 border border-line rounded-sm text-sm"
          />
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="block space-y-1">
            <span className="font-semibold">New Password (min 8 chars)</span>
            <input
              type="password"
              required
              minLength={8}
              value={passwords.newPassword}
              onChange={(e) => setPasswords((p) => ({ ...p, newPassword: e.target.value }))}
              className="w-full px-3 py-2 border border-line rounded-sm text-sm"
            />
          </label>
          <label className="block space-y-1">
            <span className="font-semibold">Confirm New Password</span>
            <input
              type="password"
              required
              minLength={8}
              value={passwords.confirmPassword}
              onChange={(e) => setPasswords((p) => ({ ...p, confirmPassword: e.target.value }))}
              className="w-full px-3 py-2 border border-line rounded-sm text-sm"
            />
          </label>
        </div>
        <Button type="submit" size="sm">
          <KeyRound className="w-4 h-4" /> Update Password
        </Button>
      </form>
    </div>
  );
}
