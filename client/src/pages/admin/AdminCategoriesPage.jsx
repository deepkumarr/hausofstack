import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Edit3, Plus, Trash2 } from 'lucide-react';
import { api } from '../../api/client';
import { useApp } from '../../context/AppContext';
import { Button } from '../../components/ui/Button';
import { ConfirmModal } from '../../components/ui/ConfirmModal';
import { slugifyText } from '../../utils/helpers';

export function AdminCategoriesPage() {
  const { notify } = useApp();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState('categories');
  const [q, setQ] = useState('');
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [form, setForm] = useState({ name: '', slug: '', description: '', color: '#6B46E5' });

  const endpoint = tab === 'categories' ? '/admin/categories' : '/admin/tags';

  const { data: items } = useQuery({
    queryKey: ['admin', tab, q],
    queryFn: async () => (await api.get(`${endpoint}?q=${encodeURIComponent(q)}`)).data.data,
  });

  const reset = () => {
    setEditing(null);
    setForm({ name: '', slug: '', description: '', color: '#6B46E5' });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (editing) {
        await api.put(`${endpoint}/${editing._id}`, form);
        notify(`${tab === 'categories' ? 'Category' : 'Tag'} updated`);
      } else {
        await api.post(endpoint, form);
        notify(`${tab === 'categories' ? 'Category' : 'Tag'} created`);
      }
      reset();
      queryClient.invalidateQueries({ queryKey: ['admin', tab] });
    } catch (err) {
      notify(err?.response?.data?.message || 'Save failed', 'error');
    }
  };

  const handleDelete = async () => {
    try {
      await api.delete(`${endpoint}/${deleteTarget._id}`);
      notify('Deleted');
      setDeleteTarget(null);
      queryClient.invalidateQueries({ queryKey: ['admin', tab] });
    } catch (err) {
      notify(err?.response?.data?.message || 'Delete failed', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold">Categories &amp; Tags</h1>
          <p className="text-sm opacity-70">Organize reviews, setup guides, and blog posts.</p>
        </div>
        <div className="flex gap-2">
          {['categories', 'tags'].map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => {
                setTab(t);
                reset();
              }}
              className={`px-4 py-2 rounded-sm text-xs font-semibold capitalize ${
                tab === t ? 'bg-ink text-lime' : 'bg-white text-ink border border-line'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleSave}
          className="lg:col-span-4 bg-white text-ink border border-line rounded-md p-5 space-y-4 self-start"
        >
          <h2 className="font-display font-bold text-lg">
            {editing ? 'Edit' : 'Add'} {tab === 'categories' ? 'Category' : 'Tag'}
          </h2>
          <label className="block space-y-1 text-xs">
            <span className="font-semibold">Name</span>
            <input
              required
              value={form.name}
              onChange={(e) =>
                setForm((p) => ({
                  ...p,
                  name: e.target.value,
                  slug: editing ? p.slug : slugifyText(e.target.value),
                }))
              }
              className="w-full px-3 py-2 border border-line rounded-sm text-sm"
            />
          </label>
          <label className="block space-y-1 text-xs">
            <span className="font-semibold">Slug</span>
            <input
              value={form.slug}
              onChange={(e) => setForm((p) => ({ ...p, slug: slugifyText(e.target.value) }))}
              className="w-full px-3 py-2 border border-line rounded-sm text-sm font-mono"
            />
          </label>
          <label className="block space-y-1 text-xs">
            <span className="font-semibold">Description</span>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              className="w-full px-3 py-2 border border-line rounded-sm text-sm"
            />
          </label>
          <label className="block space-y-1 text-xs">
            <span className="font-semibold">Accent Color</span>
            <input
              type="color"
              value={form.color}
              onChange={(e) => setForm((p) => ({ ...p, color: e.target.value }))}
              className="h-9 w-20 border border-line rounded-sm cursor-pointer"
            />
          </label>
          <div className="flex gap-2">
            <Button type="submit" size="sm">
              <Plus className="w-4 h-4" /> {editing ? 'Update' : 'Create'}
            </Button>
            {editing && (
              <Button type="button" variant="ghost" size="sm" onClick={reset}>
                Cancel
              </Button>
            )}
          </div>
        </form>

        <div className="lg:col-span-8 bg-white text-ink border border-line rounded-md p-5 space-y-4">
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={`Search ${tab}...`}
            className="w-full px-3 py-2 border border-line rounded-sm text-sm"
          />

          <div className="divide-y divide-line">
            {(items || []).map((item) => (
              <div key={item._id} className="py-3 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className="w-3.5 h-3.5 rounded-full shrink-0"
                    style={{ backgroundColor: item.color || '#6B46E5' }}
                  />
                  <div className="min-w-0">
                    <p className="font-semibold text-sm truncate">{item.name}</p>
                    <p className="text-xs font-mono text-[var(--grey)]">/{item.slug}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setEditing(item);
                      setForm({
                        name: item.name,
                        slug: item.slug,
                        description: item.description || '',
                        color: item.color || '#6B46E5',
                      });
                    }}
                    className="p-1.5 rounded-sm hover:bg-black/5"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(item)}
                    className="p-1.5 rounded-sm text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title={`Delete "${deleteTarget?.name}"?`}
        description="Posts using this taxonomy will be unlinked."
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
