import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Mail, Trash2 } from 'lucide-react';
import { api } from '../../api/client';
import { useApp } from '../../context/AppContext';
import { Pagination } from '../../components/ui/Pagination';
import { ConfirmModal } from '../../components/ui/ConfirmModal';
import { formatDate } from '../../utils/helpers';

export function AdminMessagesPage() {
  const { notify } = useApp();
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const { data: resData } = useQuery({
    queryKey: ['admin', 'messages', { statusFilter, page }],
    queryFn: async () => {
      const params = new URLSearchParams({ page: String(page), limit: '20' });
      if (statusFilter) params.set('status', statusFilter);
      return (await api.get(`/admin/messages?${params.toString()}`)).data;
    },
  });

  const messages = resData?.data || [];
  const pagination = resData?.pagination || { page: 1, totalPages: 1 };

  const toggleRead = async (msg) => {
    const next = msg.status === 'read' ? 'unread' : 'read';
    await api.patch(`/admin/messages/${msg._id}`, { status: next });
    queryClient.invalidateQueries({ queryKey: ['admin', 'messages'] });
    queryClient.invalidateQueries({ queryKey: ['admin', 'stats'] });
  };

  const handleDelete = async () => {
    await api.delete(`/admin/messages/${deleteTarget._id}`);
    notify('Message deleted');
    setDeleteTarget(null);
    queryClient.invalidateQueries({ queryKey: ['admin', 'messages'] });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold">Contact Messages</h1>
          <p className="text-sm opacity-70">Submissions from the public Contact page.</p>
        </div>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 text-xs border border-line rounded-sm bg-white text-ink"
        >
          <option value="">All messages</option>
          <option value="unread">Unread</option>
          <option value="read">Read</option>
        </select>
      </div>

      <div className="space-y-3">
        {messages.length === 0 ? (
          <div className="bg-white text-ink border border-line rounded-md p-8 text-center text-sm text-[var(--grey)]">
            No contact messages found.
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg._id}
              className={`bg-white text-ink border rounded-md p-5 space-y-3 ${
                msg.status === 'unread' ? 'border-violet' : 'border-line'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-display font-bold text-base">{msg.subject}</span>
                    {msg.status === 'unread' && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-lime text-ink">
                        NEW
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[var(--grey)]">
                    From <strong>{msg.name}</strong> ({msg.email}) · {formatDate(msg.createdAt)}
                  </p>
                </div>

                <div className="flex items-center gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => toggleRead(msg)}
                    className="px-3 py-1.5 rounded-sm border border-line hover:bg-ivory"
                  >
                    Mark {msg.status === 'read' ? 'unread' : 'read'}
                  </button>
                  <a
                    href={`mailto:${msg.email}?subject=${encodeURIComponent(`Re: ${msg.subject}`)}`}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-sm bg-ink text-white hover:bg-ink-2"
                  >
                    <Mail className="w-3.5 h-3.5" /> Reply
                  </a>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(msg)}
                    className="p-1.5 text-red-600 hover:bg-red-50 rounded-sm"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <p className="text-sm text-[#2c2c29] whitespace-pre-line">{msg.message}</p>
            </div>
          ))
        )}
      </div>

      <Pagination page={pagination.page} totalPages={pagination.totalPages} onPageChange={setPage} />

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete this contact message?"
        description="This action cannot be undone."
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
