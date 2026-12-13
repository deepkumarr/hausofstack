import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Upload, X } from 'lucide-react';
import { api } from '../../api/client';
import { useApp } from '../../context/AppContext';
import { Button } from '../../components/ui/Button';

export function MediaPickerModal({ open, onClose, onSelect }) {
  const { notify } = useApp();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [uploading, setUploading] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'media-picker', search],
    queryFn: async () =>
      (await api.get(`/admin/media?q=${encodeURIComponent(search)}&limit=24`)).data.data,
    enabled: open,
  });

  if (!open) return null;

  const handleUpload = async (e) => {
    const files = e.target.files;
    if (!files?.length) return;
    const formData = new FormData();
    Array.from(files).forEach((f) => formData.append('files', f));
    setUploading(true);
    try {
      const res = await api.post('/admin/media/upload', formData);
      notify('Image uploaded');
      queryClient.invalidateQueries({ queryKey: ['admin', 'media-picker'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'media'] });
      if (res.data.data?.[0]) {
        onSelect(res.data.data[0]);
      }
    } catch (err) {
      notify(err?.response?.data?.message || 'Upload failed', 'error');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4">
      <div className="bg-white text-ink rounded-lg border border-line max-w-4xl w-full max-h-[85vh] flex flex-col overflow-hidden shadow-2xl">
        <div className="px-5 py-4 border-b border-line flex items-center justify-between gap-4">
          <h3 className="font-display font-bold text-lg">Media Library</h3>
          <div className="flex items-center gap-2">
            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-lime text-ink text-xs font-semibold cursor-pointer hover:bg-lime-2">
              <Upload className="w-3.5 h-3.5" />
              {uploading ? 'Uploading...' : 'Upload Image'}
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={handleUpload}
                className="hidden"
              />
            </label>
            <button type="button" onClick={onClose} className="p-1.5 hover:bg-black/5 rounded-sm">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-4 border-b border-line bg-ivory/40">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search uploaded images..."
            className="w-full px-3 py-2 text-sm bg-white border border-line rounded-sm"
          />
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {isLoading ? (
            <p className="text-sm text-[var(--grey)]">Loading media...</p>
          ) : !data?.length ? (
            <p className="text-sm text-[var(--grey)] text-center py-10">
              No media uploaded yet. Upload an image above to get started.
            </p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {data.map((item) => (
                <button
                  key={item._id}
                  type="button"
                  onClick={() => onSelect(item)}
                  className="group text-left border border-line rounded-md overflow-hidden hover:border-ink transition-colors bg-white"
                >
                  <div className="aspect-video bg-ink/5 overflow-hidden relative">
                    <img
                      src={item.variants?.sm || item.webpUrl || item.url}
                      alt={item.altText || item.originalName}
                      className="w-full h-full object-cover"
                    />
                    <span className="opacity-0 group-hover:opacity-100 absolute inset-0 bg-ink/50 flex items-center justify-center text-white text-xs font-semibold gap-1 transition-opacity">
                      <Check className="w-4 h-4 text-lime" /> Select
                    </span>
                  </div>
                  <p className="p-2 text-xs truncate font-medium">{item.title || item.originalName}</p>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="px-5 py-3 border-t border-line flex justify-end">
          <Button variant="ghost" size="sm" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </div>
  );
}
