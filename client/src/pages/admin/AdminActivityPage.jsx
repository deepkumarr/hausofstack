import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../api/client';
import { Pagination } from '../../components/ui/Pagination';
import { formatDate } from '../../utils/helpers';

export function AdminActivityPage() {
  const [entity, setEntity] = useState('');
  const [page, setPage] = useState(1);

  const { data: resData } = useQuery({
    queryKey: ['admin', 'activity', { entity, page }],
    queryFn: async () => {
      const params = new URLSearchParams({ page: String(page), limit: '30' });
      if (entity) params.set('entity', entity);
      return (await api.get(`/admin/activity?${params.toString()}`)).data;
    },
  });

  const logs = resData?.data || [];
  const pagination = resData?.pagination || { page: 1, totalPages: 1 };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold">Activity Log</h1>
          <p className="text-sm opacity-70">Audit trail of admin creations, edits, and deletions.</p>
        </div>
        <select
          value={entity}
          onChange={(e) => {
            setEntity(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 text-xs border border-line rounded-sm bg-white text-ink"
        >
          <option value="">All entities</option>
          <option value="Post">Post</option>
          <option value="Provider">Provider</option>
          <option value="Plan">Plan</option>
          <option value="AffiliateLink">AffiliateLink</option>
          <option value="HomeConfig">HomeConfig</option>
          <option value="NavigationConfig">NavigationConfig</option>
          <option value="SiteSettings">SiteSettings</option>
          <option value="Page">Page</option>
          <option value="Media">Media</option>
          <option value="User">User</option>
        </select>
      </div>

      <div className="bg-white text-ink border border-line rounded-md p-5 space-y-4">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[640px]">
            <thead>
              <tr className="border-b border-line font-mono uppercase text-[var(--grey)]">
                <th className="py-2 pr-3">When</th>
                <th className="py-2 px-3">Actor</th>
                <th className="py-2 px-3">Action</th>
                <th className="py-2 px-3">Entity</th>
                <th className="py-2 pl-3">Summary</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line/60">
              {logs.map((log) => (
                <tr key={log._id}>
                  <td className="py-2.5 pr-3 text-[var(--grey)]">{formatDate(log.createdAt)}</td>
                  <td className="py-2.5 px-3 font-medium">{log.actorEmail}</td>
                  <td className="py-2.5 px-3 uppercase font-mono">{log.action}</td>
                  <td className="py-2.5 px-3 font-mono text-violet">{log.entity}</td>
                  <td className="py-2.5 pl-3">{log.summary}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pagination page={pagination.page} totalPages={pagination.totalPages} onPageChange={setPage} />
      </div>
    </div>
  );
}
