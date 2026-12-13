import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { KeyRound, Plus, Trash2 } from 'lucide-react';
import { api } from '../../api/client';
import { useApp } from '../../context/AppContext';
import { Button } from '../../components/ui/Button';
import { ConfirmModal } from '../../components/ui/ConfirmModal';
import { formatDate } from '../../utils/helpers';

export function AdminUsersPage() {
  const { adminUser, notify } = useApp();
  const queryClient = useQueryClient();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [deleteTarget, setDeleteTarget] = useState(null);

  const { data: users = [] } = useQuery({
    queryKey: ['admin', 'users'],
    queryFn: async () => (await api.get('/admin/users')).data.data,
  });

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/users', form);
      notify('New admin account created');
      setForm({ name: '', email: '', password: '' });
      queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
    } catch (err) {
      notify(err?.response?.data?.message || 'Failed to add admin', 'error');
    }
  };

  const toggleActive = async (id) => {
    try {
      await api.patch(`/admin/users/${id}/toggle`);
      notify('Admin status updated');
      queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
    } catch (err) {
      notify(err?.response?.data?.message || 'Failed', 'error');
    }
  };

  const resetPwd = async (id) => {
    const newPassword = window.prompt('Enter new password (min 8 characters):');
    if (!newPassword) return;
    try {
      await api.patch(`/admin/users/${id}/reset-password`, { newPassword });
      notify('Password reset successfully');
    } catch (err) {
      notify(err?.response?.data?.message || 'Reset failed', 'error');
    }
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/admin/users/${deleteTarget._id}`);
      notify('Admin deleted');
      setDeleteTarget(null);
      queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
    } catch (err) {
      notify(err?.response?.data?.message || 'Delete failed', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-display font-bold">Admin Accounts</h1>
        <p className="text-sm opacity-70">
          Add administrators, deactivate accounts, or reset passwords. The last admin cannot be
          deleted.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleCreate}
          className="lg:col-span-4 bg-white text-ink border border-line rounded-md p-5 space-y-3 self-start text-xs"
        >
          <h2 className="font-display font-bold text-lg">Add Admin User</h2>
          <label className="block space-y-1">
            <span className="font-semibold">Name</span>
            <input
              required
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              className="w-full px-3 py-2 border border-line rounded-sm text-sm"
            />
          </label>
          <label className="block space-y-1">
            <span className="font-semibold">Email</span>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
              className="w-full px-3 py-2 border border-line rounded-sm text-sm"
            />
          </label>
          <label className="block space-y-1">
            <span className="font-semibold">Password (min 8 chars)</span>
            <input
              type="password"
              required
              minLength={8}
              value={form.password}
              onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
              className="w-full px-3 py-2 border border-line rounded-sm text-sm"
            />
          </label>
          <Button type="submit" size="sm">
            <Plus className="w-4 h-4" /> Create Admin
          </Button>
        </form>

        <div className="lg:col-span-8 bg-white text-ink border border-line rounded-md p-5 divide-y divide-line">
          {users.map((u) => {
            const isSelf = u._id === adminUser?._id;
            return (
              <div key={u._id} className="py-3.5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm">{u.name}</span>
                    {isSelf && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-lime text-ink">
                        YOU
                      </span>
                    )}
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                        u.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-700'
                      }`}
                    >
                      {u.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--grey)]">
                    {u.email} · Last login: {u.lastLoginAt ? formatDate(u.lastLoginAt) : 'Never'}
                  </p>
                </div>

                <div className="flex items-center gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => resetPwd(u._id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-line rounded-sm hover:bg-ivory"
                  >
                    <KeyRound className="w-3.5 h-3.5" /> Reset Password
                  </button>
                  {!isSelf && (
                    <>
                      <button
                        type="button"
                        onClick={() => toggleActive(u._id)}
                        className="px-2.5 py-1.5 border border-line rounded-sm hover:bg-ivory"
                      >
                        {u.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(u)}
                        className="p-1.5 text-red-600 hover:bg-red-50 rounded-sm"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title={`Delete admin ${deleteTarget?.email}?`}
        description="This removes their access permanently."
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
