import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Edit3, Plus, Save, Trash2 } from 'lucide-react';
import { api } from '../../api/client';
import { useApp } from '../../context/AppContext';
import { Button } from '../../components/ui/Button';
import { ConfirmModal } from '../../components/ui/ConfirmModal';
import { RichTextEditor } from './RichTextEditor';
import { slugifyText } from '../../utils/helpers';

const EMPTY_PAGE = {
  title: '',
  slug: '',
  pageType: 'standard',
  status: 'published',
  contentHtml: '',
  seo: { title: '', description: '', ogImage: '', canonical: '', noindex: false },
};

export function AdminStaticPagesPage() {
  const { notify } = useApp();
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_PAGE);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const { data: pages = [] } = useQuery({
    queryKey: ['admin', 'pages'],
    queryFn: async () => (await api.get('/admin/pages')).data.data,
  });

  const reset = () => {
    setEditing(null);
    setForm(EMPTY_PAGE);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (editing) {
        await api.put(`/admin/pages/${editing._id}`, form);
        notify('Page updated');
      } else {
        await api.post('/admin/pages', form);
        notify('Page created');
      }
      reset();
      queryClient.invalidateQueries({ queryKey: ['admin', 'pages'] });
    } catch (err) {
      notify(err?.response?.data?.message || 'Save failed', 'error');
    }
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/admin/pages/${deleteTarget._id}`);
      notify('Page deleted');
      setDeleteTarget(null);
      queryClient.invalidateQueries({ queryKey: ['admin', 'pages'] });
    } catch (err) {
      notify(err?.response?.data?.message || 'Delete failed', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-display font-bold">Static Pages</h1>
        <p className="text-sm opacity-70">
          Manage About, Contact, Affiliate Disclosure, Privacy Policy, Terms, and custom pages.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 bg-white text-ink border border-line rounded-md p-4 space-y-2 self-start">
          <div className="flex items-center justify-between pb-2 border-b border-line">
            <h2 className="font-display font-bold text-base">All Pages ({pages.length})</h2>
            <Button size="sm" variant="outline" onClick={reset}>
              <Plus className="w-3.5 h-3.5" /> New
            </Button>
          </div>
          <div className="divide-y divide-line">
            {pages.map((pg) => (
              <div key={pg._id} className="py-2.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-semibold text-sm truncate">{pg.title}</p>
                  <p className="text-xs font-mono text-[var(--grey)]">/{pg.slug}</p>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setEditing(pg);
                      setForm({
                        title: pg.title,
                        slug: pg.slug,
                        pageType: pg.pageType || 'standard',
                        status: pg.status || 'published',
                        contentHtml: pg.contentHtml || '',
                        seo: { ...EMPTY_PAGE.seo, ...(pg.seo || {}) },
                      });
                    }}
                    className="p-1.5 hover:bg-black/5 rounded-sm"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(pg)}
                    className="p-1.5 text-red-600 hover:bg-red-50 rounded-sm"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <form
          onSubmit={handleSave}
          className="lg:col-span-8 bg-white text-ink border border-line rounded-md p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-lg">
              {editing ? `Edit "/${editing.slug}"` : 'Create Static Page'}
            </h2>
            <Button type="submit" size="sm">
              <Save className="w-4 h-4" /> {editing ? 'Update Page' : 'Create Page'}
            </Button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <label className="space-y-1">
              <span className="font-semibold">Title</span>
              <input
                required
                value={form.title}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    title: e.target.value,
                    slug: editing ? p.slug : slugifyText(e.target.value),
                  }))
                }
                className="w-full px-3 py-2 border border-line rounded-sm text-sm"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold">Slug</span>
              <input
                value={form.slug}
                onChange={(e) => setForm((p) => ({ ...p, slug: slugifyText(e.target.value) }))}
                className="w-full px-3 py-2 border border-line rounded-sm text-sm font-mono"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold">Page Type &amp; Status</span>
              <div className="flex gap-2">
                <select
                  value={form.pageType}
                  onChange={(e) => setForm((p) => ({ ...p, pageType: e.target.value }))}
                  className="flex-1 px-2 py-2 border border-line rounded-sm bg-white"
                >
                  <option value="standard">Standard</option>
                  <option value="contact">Contact Form</option>
                </select>
                <select
                  value={form.status}
                  onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
                  className="flex-1 px-2 py-2 border border-line rounded-sm bg-white"
                >
                  <option value="published">Published</option>
                  <option value="draft">Draft</option>
                </select>
              </div>
            </label>
          </div>

          <RichTextEditor
            value={form.contentHtml}
            onChange={(html) => setForm((p) => ({ ...p, contentHtml: html }))}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-2 border-t border-line">
            <label className="space-y-1">
              <span className="font-semibold">SEO Title</span>
              <input
                value={form.seo.title}
                onChange={(e) =>
                  setForm((p) => ({ ...p, seo: { ...p.seo, title: e.target.value } }))
                }
                className="w-full px-3 py-2 border border-line rounded-sm"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold">SEO Description</span>
              <input
                value={form.seo.description}
                onChange={(e) =>
                  setForm((p) => ({ ...p, seo: { ...p.seo, description: e.target.value } }))
                }
                className="w-full px-3 py-2 border border-line rounded-sm"
              />
            </label>
          </div>
        </form>
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title={`Delete page "${deleteTarget?.title}"?`}
        description="This removes the static page permanently."
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
