import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Copy, Edit3, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { api } from '../../api/client';
import { useApp } from '../../context/AppContext';
import { Button } from '../../components/ui/Button';
import { Pagination } from '../../components/ui/Pagination';
import { ConfirmModal } from '../../components/ui/ConfirmModal';
import { formatDate, getPostPath } from '../../utils/helpers';

export function AdminPostsPage() {
  const { notify } = useApp();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [trash, setTrash] = useState(false);
  const [typeFilter, setTypeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState([]);
  const [confirmState, setConfirmState] = useState(null);
  const [busy, setBusy] = useState(false);

  const { data: resData, isLoading } = useQuery({
    queryKey: ['admin', 'posts', { trash, typeFilter, statusFilter, q, page }],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: String(page),
        limit: '12',
        trash: String(trash),
      });
      if (typeFilter) params.set('type', typeFilter);
      if (statusFilter) params.set('status', statusFilter);
      if (q.trim()) params.set('q', q.trim());
      return (await api.get(`/admin/posts?${params.toString()}`)).data;
    },
  });

  const posts = resData?.data || [];
  const pagination = resData?.pagination || { page: 1, totalPages: 1 };

  const refresh = () => {
    setSelected([]);
    queryClient.invalidateQueries({ queryKey: ['admin', 'posts'] });
  };

  const toggleSelect = (id) => {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleAll = () => {
    if (selected.length === posts.length) setSelected([]);
    else setSelected(posts.map((p) => p._id));
  };

  const handleDuplicate = async (id) => {
    try {
      const res = await api.post(`/admin/posts/${id}/duplicate`);
      notify('Post duplicated as draft');
      refresh();
      navigate(`/admin/posts/${res.data.data._id}`);
    } catch (err) {
      notify(err?.response?.data?.message || 'Failed to duplicate', 'error');
    }
  };

  const handleRestore = async (id) => {
    try {
      await api.post(`/admin/posts/${id}/restore`);
      notify('Post restored from trash');
      refresh();
    } catch (err) {
      notify(err?.response?.data?.message || 'Restore failed', 'error');
    }
  };

  const handleBulk = async (action) => {
    if (!selected.length) return;
    setBusy(true);
    try {
      await api.post('/admin/posts/bulk', { action, ids: selected });
      notify(`Bulk "${action}" completed`);
      refresh();
    } catch (err) {
      notify(err?.response?.data?.message || 'Bulk action failed', 'error');
    } finally {
      setBusy(false);
      setConfirmState(null);
    }
  };

  const handleSingleDelete = async ({ id, permanent }) => {
    setBusy(true);
    try {
      await api.delete(`/admin/posts/${id}${permanent ? '?permanent=true' : ''}`);
      notify(permanent ? 'Post permanently deleted' : 'Post moved to trash');
      refresh();
    } catch (err) {
      notify(err?.response?.data?.message || 'Delete failed', 'error');
    } finally {
      setBusy(false);
      setConfirmState(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold">
            Posts, Reviews &amp; Guides
          </h1>
          <p className="text-sm opacity-70">
            Create, schedule, preview, duplicate, or manage your editorial content.
          </p>
        </div>
        <Button to="/admin/posts/new">
          <Plus className="w-4 h-4" /> New Post
        </Button>
      </div>

      {/* Tabs + Filters */}
      <div className="bg-white text-ink rounded-md border border-line p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setTrash(false);
                setPage(1);
                setSelected([]);
              }}
              className={`px-3 py-1.5 rounded-sm text-xs font-semibold ${
                !trash ? 'bg-ink text-lime' : 'bg-ivory text-ink'
              }`}
            >
              Active Posts
            </button>
            <button
              type="button"
              onClick={() => {
                setTrash(true);
                setPage(1);
                setSelected([]);
              }}
              className={`px-3 py-1.5 rounded-sm text-xs font-semibold ${
                trash ? 'bg-red-600 text-white' : 'bg-ivory text-ink'
              }`}
            >
              Trash
            </button>
          </div>

          {selected.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold">{selected.length} selected:</span>
              {!trash ? (
                <>
                  <Button size="sm" variant="outline" onClick={() => handleBulk('publish')} disabled={busy}>
                    Publish
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => handleBulk('unpublish')} disabled={busy}>
                    Unpublish
                  </Button>
                  <Button
                    size="sm"
                    variant="danger"
                    onClick={() =>
                      setConfirmState({
                        type: 'bulk-delete',
                        title: `Move ${selected.length} post(s) to trash?`,
                        description: 'You can restore them later from the Trash tab.',
                      })
                    }
                  >
                    Trash
                  </Button>
                </>
              ) : (
                <>
                  <Button size="sm" onClick={() => handleBulk('restore')} disabled={busy}>
                    Restore
                  </Button>
                  <Button
                    size="sm"
                    variant="danger"
                    onClick={() =>
                      setConfirmState({
                        type: 'bulk-perm',
                        title: `Permanently delete ${selected.length} post(s)?`,
                        description: 'This cannot be undone.',
                      })
                    }
                  >
                    Delete Forever
                  </Button>
                </>
              )}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <input
            type="search"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
            placeholder="Search by title or slug..."
            className="flex-1 min-w-[200px] px-3 py-2 text-sm border border-line rounded-sm"
          />
          <select
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 text-sm border border-line rounded-sm bg-white"
          >
            <option value="">All types</option>
            <option value="blog">Blog</option>
            <option value="review">Review</option>
            <option value="guide">Guide</option>
          </select>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 text-sm border border-line rounded-sm bg-white"
          >
            <option value="">All statuses</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
            <option value="scheduled">Scheduled</option>
          </select>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse min-w-[720px]">
            <thead>
              <tr className="border-b border-line text-xs font-mono uppercase text-[var(--grey)]">
                <th className="py-3 pr-2 w-8">
                  <input
                    type="checkbox"
                    checked={posts.length > 0 && selected.length === posts.length}
                    onChange={toggleAll}
                    aria-label="Select all posts"
                  />
                </th>
                <th className="py-3 pr-4">Title</th>
                <th className="py-3 px-3">Type</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3">Views</th>
                <th className="py-3 px-3">Updated</th>
                <th className="py-3 pl-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line/60">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-[var(--grey)]">
                    Loading posts...
                  </td>
                </tr>
              ) : posts.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-[var(--grey)]">
                    No posts found.
                  </td>
                </tr>
              ) : (
                posts.map((post) => (
                  <tr key={post._id} className="hover:bg-ivory/40">
                    <td className="py-3 pr-2">
                      <input
                        type="checkbox"
                        checked={selected.includes(post._id)}
                        onChange={() => toggleSelect(post._id)}
                        aria-label={`Select ${post.title}`}
                      />
                    </td>
                    <td className="py-3 pr-4">
                      <Link
                        to={`/admin/posts/${post._id}`}
                        className="font-semibold hover:text-violet line-clamp-1"
                      >
                        {post.title}
                      </Link>
                      <p className="text-xs text-[var(--grey)] font-mono">{getPostPath(post)}</p>
                    </td>
                    <td className="py-3 px-3 uppercase text-xs font-mono">{post.type}</td>
                    <td className="py-3 px-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                          post.status === 'published'
                            ? 'bg-lime/40 text-ink'
                            : post.status === 'scheduled'
                              ? 'bg-violet-soft text-violet'
                              : 'bg-black/10 text-ink'
                        }`}
                      >
                        {post.status}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-xs">{post.views || 0}</td>
                    <td className="py-3 px-3 text-xs text-[var(--grey)]">
                      {formatDate(post.updatedAt)}
                    </td>
                    <td className="py-3 pl-3">
                      <div className="flex items-center justify-end gap-1.5">
                        {!trash ? (
                          <>
                            <Link
                              to={`/admin/posts/${post._id}`}
                              title="Edit"
                              className="p-1.5 rounded-sm hover:bg-black/5"
                            >
                              <Edit3 className="w-4 h-4" />
                            </Link>
                            <button
                              type="button"
                              title="Duplicate"
                              onClick={() => handleDuplicate(post._id)}
                              className="p-1.5 rounded-sm hover:bg-black/5"
                            >
                              <Copy className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              title="Move to trash"
                              onClick={() =>
                                setConfirmState({
                                  type: 'single-trash',
                                  id: post._id,
                                  title: `Move "${post.title}" to trash?`,
                                  description: 'You can restore it anytime from the Trash tab.',
                                })
                              }
                              className="p-1.5 rounded-sm text-red-600 hover:bg-red-50"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              title="Restore"
                              onClick={() => handleRestore(post._id)}
                              className="p-1.5 rounded-sm text-emerald-700 hover:bg-emerald-50"
                            >
                              <RotateCcw className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              title="Delete permanently"
                              onClick={() =>
                                setConfirmState({
                                  type: 'single-perm',
                                  id: post._id,
                                  title: `Permanently delete "${post.title}"?`,
                                  description: 'This cannot be undone.',
                                })
                              }
                              className="p-1.5 rounded-sm text-red-600 hover:bg-red-50"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <Pagination
          page={pagination.page}
          totalPages={pagination.totalPages}
          onPageChange={(p) => setPage(p)}
        />
      </div>

      <ConfirmModal
        open={Boolean(confirmState)}
        title={confirmState?.title}
        description={confirmState?.description}
        loading={busy}
        onCancel={() => setConfirmState(null)}
        onConfirm={() => {
          if (confirmState?.type === 'bulk-delete') handleBulk('delete');
          else if (confirmState?.type === 'bulk-perm') handleBulk('permanentDelete');
          else if (confirmState?.type === 'single-trash')
            handleSingleDelete({ id: confirmState.id, permanent: false });
          else if (confirmState?.type === 'single-perm')
            handleSingleDelete({ id: confirmState.id, permanent: true });
        }}
      />
    </div>
  );
}
