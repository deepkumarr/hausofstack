import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Copy, Download, Edit3, Plus, Trash2 } from 'lucide-react';
import { api } from '../../api/client';
import { useApp } from '../../context/AppContext';
import { Button } from '../../components/ui/Button';
import { Pagination } from '../../components/ui/Pagination';
import { ConfirmModal } from '../../components/ui/ConfirmModal';
import { formatDate, slugifyText } from '../../utils/helpers';

export function AdminAffiliatesPage() {
  const { notify } = useApp();
  const queryClient = useQueryClient();

  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [slugFilter, setSlugFilter] = useState('');
  const [marketFilter, setMarketFilter] = useState('');
  const [logPage, setLogPage] = useState(1);

  const [form, setForm] = useState({
    slug: '',
    name: '',
    product: '',
    destinations: { us: '', in: '' },
    isActive: true,
  });

  const { data: linksRes } = useQuery({
    queryKey: ['admin', 'affiliate-links'],
    queryFn: async () => (await api.get('/admin/affiliate-links')).data.data,
  });

  const { data: clicksRes } = useQuery({
    queryKey: ['admin', 'affiliate-clicks', { slugFilter, marketFilter, logPage }],
    queryFn: async () => {
      const params = new URLSearchParams({ page: String(logPage), limit: '20' });
      if (slugFilter) params.set('slug', slugFilter);
      if (marketFilter) params.set('market', marketFilter);
      return (await api.get(`/admin/affiliate-links/clicks?${params.toString()}`)).data;
    },
  });

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['admin', 'affiliate-links'] });
    queryClient.invalidateQueries({ queryKey: ['admin', 'affiliate-clicks'] });
  };

  const resetForm = () => {
    setEditing(null);
    setForm({ slug: '', name: '', product: '', destinations: { us: '', in: '' }, isActive: true });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (editing) {
        await api.put(`/admin/affiliate-links/${editing._id}`, form);
        notify('Affiliate link updated');
      } else {
        await api.post('/admin/affiliate-links', form);
        notify('Affiliate link created');
      }
      resetForm();
      refresh();
    } catch (err) {
      notify(err?.response?.data?.message || 'Save failed', 'error');
    }
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/admin/affiliate-links/${deleteTarget._id}`);
      notify('Affiliate link deleted');
      setDeleteTarget(null);
      refresh();
    } catch (err) {
      notify(err?.response?.data?.message || 'Delete failed', 'error');
    }
  };

  const copyGoLink = async (slug) => {
    const full = `${window.location.origin}/go/${slug}`;
    await navigator.clipboard.writeText(full);
    notify(`Copied ${full}`);
  };

  const clickLogs = clicksRes?.data || [];
  const pagination = clicksRes?.pagination || { page: 1, totalPages: 1 };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-display font-bold">Affiliate Links Manager</h1>
        <p className="text-sm opacity-70">
          Destination URLs remain hidden from public APIs and route safely through{' '}
          <code>/go/:slug</code>.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleSave}
          className="lg:col-span-5 bg-white text-ink border border-line rounded-md p-5 space-y-3 self-start"
        >
          <h2 className="font-display font-bold text-lg">
            {editing ? 'Edit Affiliate Link' : 'Add Affiliate Link'}
          </h2>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <label className="space-y-1">
              <span className="font-semibold">Display Name</span>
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
                placeholder="Hostinger Deal"
                className="w-full px-3 py-2 border border-line rounded-sm"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold">Redirect Slug (/go/...)</span>
              <input
                required
                value={form.slug}
                onChange={(e) => setForm((p) => ({ ...p, slug: slugifyText(e.target.value) }))}
                className="w-full px-3 py-2 border border-line rounded-sm font-mono"
              />
            </label>
          </div>
          <label className="block space-y-1 text-xs">
            <span className="font-semibold">Product Label</span>
            <input
              value={form.product}
              onChange={(e) => setForm((p) => ({ ...p, product: e.target.value }))}
              className="w-full px-3 py-2 border border-line rounded-sm"
            />
          </label>
          <label className="block space-y-1 text-xs">
            <span className="font-semibold">US Destination URL</span>
            <input
              type="url"
              required
              value={form.destinations.us}
              onChange={(e) =>
                setForm((p) => ({
                  ...p,
                  destinations: { ...p.destinations, us: e.target.value },
                }))
              }
              placeholder="https://www.hostinger.com/..."
              className="w-full px-3 py-2 border border-line rounded-sm"
            />
          </label>
          <label className="block space-y-1 text-xs">
            <span className="font-semibold">India Destination URL (optional fallback to US)</span>
            <input
              type="url"
              value={form.destinations.in}
              onChange={(e) =>
                setForm((p) => ({
                  ...p,
                  destinations: { ...p.destinations, in: e.target.value },
                }))
              }
              placeholder="https://www.hostinger.in/..."
              className="w-full px-3 py-2 border border-line rounded-sm"
            />
          </label>
          <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => setForm((p) => ({ ...p, isActive: e.target.checked }))}
            />
            Active redirect
          </label>
          <div className="flex gap-2">
            <Button type="submit" size="sm">
              <Plus className="w-4 h-4" /> {editing ? 'Update Link' : 'Create Link'}
            </Button>
            {editing && (
              <Button type="button" variant="ghost" size="sm" onClick={resetForm}>
                Cancel
              </Button>
            )}
          </div>
        </form>

        <div className="lg:col-span-7 bg-white text-ink border border-line rounded-md p-5 space-y-3">
          <h2 className="font-display font-bold text-lg">Configured Links</h2>
          <div className="divide-y divide-line">
            {(linksRes || []).map((link) => (
              <div key={link._id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm">{link.name}</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                        link.isActive ? 'bg-lime/40 text-ink' : 'bg-red-100 text-red-700'
                      }`}
                    >
                      {link.isActive ? 'Active' : 'Paused'}
                    </span>
                  </div>
                  <p className="text-xs font-mono text-violet">/go/{link.slug}</p>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-ivory">
                    {link.clicksCount} clicks
                  </span>
                  <button
                    type="button"
                    onClick={() => copyGoLink(link.slug)}
                    title="Copy /go/ link"
                    className="p-1.5 hover:bg-black/5 rounded-sm"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditing(link);
                      setForm({
                        slug: link.slug,
                        name: link.name,
                        product: link.product || '',
                        destinations: {
                          us: link.destinations?.us || '',
                          in: link.destinations?.in || '',
                        },
                        isActive: link.isActive,
                      });
                    }}
                    className="p-1.5 hover:bg-black/5 rounded-sm"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(link)}
                    className="p-1.5 text-red-600 hover:bg-red-50 rounded-sm"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Click Logs Table */}
      <div className="bg-white text-ink border border-line rounded-md p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display font-bold text-lg">Click Logs</h2>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={slugFilter}
              onChange={(e) => {
                setSlugFilter(e.target.value);
                setLogPage(1);
              }}
              className="px-3 py-1.5 text-xs border border-line rounded-sm bg-white"
            >
              <option value="">All links</option>
              {(linksRes || []).map((l) => (
                <option key={l._id} value={l.slug}>
                  /go/{l.slug}
                </option>
              ))}
            </select>
            <select
              value={marketFilter}
              onChange={(e) => {
                setMarketFilter(e.target.value);
                setLogPage(1);
              }}
              className="px-3 py-1.5 text-xs border border-line rounded-sm bg-white"
            >
              <option value="">All markets</option>
              <option value="us">US</option>
              <option value="in">IN</option>
            </select>
            <a
              href={`/api/admin/affiliate-links/clicks/export.csv?slug=${encodeURIComponent(
                slugFilter
              )}&market=${encodeURIComponent(marketFilter)}`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-ink text-white text-xs font-semibold hover:bg-ink-2"
            >
              <Download className="w-3.5 h-3.5" /> Export CSV
            </a>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse min-w-[680px]">
            <thead>
              <tr className="border-b border-line font-mono uppercase text-[var(--grey)]">
                <th className="py-2 pr-3">Time</th>
                <th className="py-2 px-3">Slug</th>
                <th className="py-2 px-3">Market</th>
                <th className="py-2 px-3">Placement</th>
                <th className="py-2 px-3">Offer / Plan</th>
                <th className="py-2 pl-3">Page Path</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line/60">
              {clickLogs.map((log) => (
                <tr key={log._id}>
                  <td className="py-2 pr-3 text-[var(--grey)]">{formatDate(log.createdAt)}</td>
                  <td className="py-2 px-3 font-mono text-violet">/go/{log.slug}</td>
                  <td className="py-2 px-3 uppercase font-mono">{log.market}</td>
                  <td className="py-2 px-3">{log.placement}</td>
                  <td className="py-2 px-3">
                    {log.offer} {log.plan ? `(${log.plan})` : ''}
                  </td>
                  <td className="py-2 pl-3 font-mono text-[11px]">{log.pagePath}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <Pagination page={pagination.page} totalPages={pagination.totalPages} onPageChange={setLogPage} />
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title={`Delete /go/${deleteTarget?.slug}?`}
        description="Public links pointing to this slug will redirect to /compare."
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
