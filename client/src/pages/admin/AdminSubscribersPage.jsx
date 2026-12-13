import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Download, Trash2 } from 'lucide-react';
import { api } from '../../api/client';
import { useApp } from '../../context/AppContext';
import { Pagination } from '../../components/ui/Pagination';
import { ConfirmModal } from '../../components/ui/ConfirmModal';
import { formatDate } from '../../utils/helpers';

export function AdminSubscribersPage() {
  const { notify } = useApp();
  const queryClient = useQueryClient();
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const { data: resData } = useQuery({
    queryKey: ['admin', 'subscribers', { q, page }],
    queryFn: async () =>
      (await api.get(`/admin/subscribers?q=${encodeURIComponent(q)}&page=${page}&limit=25`)).data,
  });

  const items = resData?.data || [];
  const pagination = resData?.pagination || { page: 1, totalPages: 1 };

  const handleDelete = async () => {
    try {
      await api.delete(`/admin/subscribers/${deleteTarget._id}`);
      notify('Subscriber removed');
      setDeleteTarget(null);
      queryClient.invalidateQueries({ queryKey: ['admin', 'subscribers'] });
    } catch {
      notify('Delete failed', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold">Newsletter Subscribers</h1>
          <p className="text-sm opacity-70">Search, manage, or export subscriber emails as CSV.</p>
        </div>
        <a
          href="/api/admin/subscribers/export.csv"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-sm bg-lime text-ink text-xs font-semibold hover:bg-lime-2"
        >
          <Download className="w-4 h-4" /> Export CSV
        </a>
      </div>

      <div className="bg-white text-ink border border-line rounded-md p-5 space-y-4">
        <input
          type="search"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setPage(1);
          }}
          placeholder="Search subscriber email..."
          className="w-full px-3 py-2 border border-line rounded-sm text-sm"
        />

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-line text-xs font-mono uppercase text-[var(--grey)]">
                <th className="py-2 pr-4">Email</th>
                <th className="py-2 px-3">Market</th>
                <th className="py-2 px-3">Source</th>
                <th className="py-2 px-3">Joined</th>
                <th className="py-2 pl-3 text-right">Remove</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line/60">
              {items.map((sub) => (
                <tr key={sub._id}>
                  <td className="py-2.5 pr-4 font-medium">{sub.email}</td>
                  <td className="py-2.5 px-3 uppercase font-mono text-xs">{sub.market}</td>
                  <td className="py-2.5 px-3 text-xs text-[var(--grey)]">{sub.source}</td>
                  <td className="py-2.5 px-3 text-xs text-[var(--grey)]">
                    {formatDate(sub.createdAt)}
                  </td>
                  <td className="py-2.5 pl-3 text-right">
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(sub)}
                      className="p-1.5 text-red-600 hover:bg-red-50 rounded-sm"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <Pagination page={pagination.page} totalPages={pagination.totalPages} onPageChange={setPage} />
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title={`Remove ${deleteTarget?.email}?`}
        description="This permanently deletes the subscriber from the list."
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
