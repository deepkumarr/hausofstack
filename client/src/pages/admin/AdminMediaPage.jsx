import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Copy, Save, Trash2, Upload } from 'lucide-react';
import { api } from '../../api/client';
import { useApp } from '../../context/AppContext';
import { Button } from '../../components/ui/Button';
import { Pagination } from '../../components/ui/Pagination';
import { ConfirmModal } from '../../components/ui/ConfirmModal';

export function AdminMediaPage() {
  const { notify } = useApp();
  const queryClient = useQueryClient();
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [forceDelete, setForceDelete] = useState(false);

  const { data: resData, isLoading } = useQuery({
    queryKey: ['admin', 'media', { q, page }],
    queryFn: async () =>
      (await api.get(`/admin/media?q=${encodeURIComponent(q)}&page=${page}&limit=24`)).data,
  });

  const items = resData?.data || [];
  const pagination = resData?.pagination || { page: 1, totalPages: 1 };

  const uploadFiles = async (fileList) => {
    if (!fileList?.length) return;
    const formData = new FormData();
    Array.from(fileList).forEach((f) => formData.append('files', f));
    setUploading(true);
    try {
      await api.post('/admin/media/upload', formData);
      notify(`Uploaded ${fileList.length} file(s) with WebP optimization`);
      queryClient.invalidateQueries({ queryKey: ['admin', 'media'] });
    } catch (err) {
      notify(err?.response?.data?.message || 'Upload failed', 'error');
    } finally {
      setUploading(false);
    }
  };

  const saveMeta = async (e) => {
    e.preventDefault();
    try {
      await api.put(`/admin/media/${editing._id}`, {
        title: editing.title,
        altText: editing.altText,
      });
      notify('Media metadata updated');
      setEditing(null);
      queryClient.invalidateQueries({ queryKey: ['admin', 'media'] });
    } catch (err) {
      notify(err?.response?.data?.message || 'Update failed', 'error');
    }
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/admin/media/${deleteTarget._id}${forceDelete ? '?force=true' : ''}`);
      notify('Media deleted');
      setDeleteTarget(null);
      setForceDelete(false);
      queryClient.invalidateQueries({ queryKey: ['admin', 'media'] });
    } catch (err) {
      if (err?.response?.status === 409) {
        setForceDelete(true);
        notify(err.response.data.message, 'error');
      } else {
        notify(err?.response?.data?.message || 'Delete failed', 'error');
      }
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-display font-bold">Media Library</h1>
        <p className="text-sm opacity-70">
          Drag &amp; drop up to 10 images (max 5 MB each). Automatically optimized with Sharp +
          WebP variants.
        </p>
      </div>

      {/* Drop Zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragActive(false);
          uploadFiles(e.dataTransfer.files);
        }}
        className={`rounded-lg border-2 border-dashed p-8 text-center transition-colors ${
          dragActive
            ? 'border-lime bg-lime/15'
            : 'border-line bg-white text-ink'
        }`}
      >
        <Upload className="w-8 h-8 mx-auto mb-2 text-violet" />
        <p className="font-display font-semibold text-base">
          {uploading ? 'Optimizing & saving images...' : 'Drop images here or click to browse'}
        </p>
        <p className="text-xs text-[var(--grey)] mt-1">JPG, PNG, WebP, GIF, AVIF, SVG up to 5 MB</p>
        <label className="inline-flex items-center gap-2 mt-4 px-4 py-2 rounded-sm bg-ink text-white text-xs font-semibold cursor-pointer hover:bg-ink-2">
          Select Files
          <input
            type="file"
            accept="image/*"
            multiple
            onChange={(e) => uploadFiles(e.target.files)}
            className="hidden"
          />
        </label>
      </div>

      {/* Search + Grid */}
      <div className="bg-white text-ink border border-line rounded-md p-5 space-y-5">
        <input
          type="search"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setPage(1);
          }}
          placeholder="Search filename, title, or alt text..."
          className="w-full px-3.5 py-2 border border-line rounded-sm text-sm"
        />

        {isLoading ? (
          <p className="text-sm text-[var(--grey)]">Loading library...</p>
        ) : items.length === 0 ? (
          <p className="text-sm text-[var(--grey)] py-8 text-center">No media uploaded yet.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {items.map((item) => (
              <div
                key={item._id}
                className="border border-line rounded-md overflow-hidden flex flex-col justify-between bg-ivory/25"
              >
                <div className="aspect-video bg-ink/10 overflow-hidden">
                  <img
                    src={item.variants?.sm || item.webpUrl || item.url}
                    alt={item.altText || item.originalName}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-3 space-y-2 text-xs">
                  <p className="font-semibold truncate">{item.title || item.originalName}</p>
                  <p className="text-[11px] text-[var(--grey)]">
                    {item.width}×{item.height} · {(item.size / 1024).toFixed(0)} KB
                  </p>
                  <div className="flex items-center justify-between pt-2 border-t border-line/60">
                    <button
                      type="button"
                      onClick={async () => {
                        await navigator.clipboard.writeText(item.webpUrl || item.url);
                        notify('Media URL copied');
                      }}
                      className="inline-flex items-center gap-1 text-violet font-medium hover:underline"
                    >
                      <Copy className="w-3.5 h-3.5" /> Copy URL
                    </button>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setEditing({ ...item })}
                        className="font-medium hover:underline"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setForceDelete(false);
                          setDeleteTarget(item);
                        }}
                        className="text-red-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        <Pagination page={pagination.page} totalPages={pagination.totalPages} onPageChange={setPage} />
      </div>

      {/* Edit Metadata Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form
            onSubmit={saveMeta}
            className="bg-white text-ink rounded-lg border border-line max-w-md w-full p-6 space-y-4"
          >
            <h3 className="font-display font-bold text-lg">Edit Image Metadata</h3>
            <label className="block space-y-1 text-xs">
              <span className="font-semibold">Title</span>
              <input
                value={editing.title}
                onChange={(e) => setEditing((p) => ({ ...p, title: e.target.value }))}
                className="w-full px-3 py-2 border border-line rounded-sm text-sm"
              />
            </label>
            <label className="block space-y-1 text-xs">
              <span className="font-semibold">Alt Text</span>
              <input
                value={editing.altText}
                onChange={(e) => setEditing((p) => ({ ...p, altText: e.target.value }))}
                className="w-full px-3 py-2 border border-line rounded-sm text-sm"
              />
            </label>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" size="sm" onClick={() => setEditing(null)}>
                Cancel
              </Button>
              <Button type="submit" size="sm">
                <Save className="w-4 h-4" /> Save
              </Button>
            </div>
          </form>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title={
          forceDelete
            ? `Media "${deleteTarget?.originalName}" is in use! Delete anyway?`
            : `Delete "${deleteTarget?.originalName}"?`
        }
        description={
          forceDelete
            ? 'At least one post, plan, or provider references this URL. Confirming will permanently remove the file.'
            : 'This removes the original and WebP variants from storage.'
        }
        confirmLabel={forceDelete ? 'Force Delete' : 'Delete'}
        onCancel={() => {
          setDeleteTarget(null);
          setForceDelete(false);
        }}
        onConfirm={handleDelete}
      />
    </div>
  );
}
