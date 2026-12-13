import React, { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Save, Trash2 } from 'lucide-react';
import { api } from '../../api/client';
import { useApp } from '../../context/AppContext';
import { Button } from '../../components/ui/Button';

export function AdminNavigationPage() {
  const { notify } = useApp();
  const queryClient = useQueryClient();
  const [nav, setNav] = useState(null);
  const [saving, setSaving] = useState(false);

  const { data } = useQuery({
    queryKey: ['admin', 'navigation'],
    queryFn: async () => (await api.get('/admin/navigation')).data.data,
  });

  useEffect(() => {
    if (data) setNav(data);
  }, [data]);

  if (!nav) return <p className="text-sm opacity-70">Loading navigation...</p>;

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put('/admin/navigation', nav);
      notify('Navigation & footer updated!');
      queryClient.invalidateQueries({ queryKey: ['bootstrap'] });
    } catch (err) {
      notify(err?.response?.data?.message || 'Save failed', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold">Navigation &amp; Footer</h1>
          <p className="text-sm opacity-70">
            Configure top header links, CTA button, footer columns, social links, and legal copy.
          </p>
        </div>
        <Button type="submit" disabled={saving}>
          <Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Save Navigation'}
        </Button>
      </div>

      {/* Header Links + CTA */}
      <div className="bg-white text-ink border border-line rounded-md p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display font-bold text-lg">Header Links</h2>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() =>
              setNav((p) => ({
                ...p,
                headerLinks: [...(p.headerLinks || []), { label: '', href: '' }],
              }))
            }
          >
            <Plus className="w-3.5 h-3.5" /> Add Link
          </Button>
        </div>

        <div className="space-y-2">
          {(nav.headerLinks || []).map((link, idx) => (
            <div key={idx} className="grid grid-cols-12 gap-2 items-center text-xs">
              <input
                placeholder="Label"
                value={link.label}
                onChange={(e) => {
                  const next = [...nav.headerLinks];
                  next[idx] = { ...link, label: e.target.value };
                  setNav((p) => ({ ...p, headerLinks: next }));
                }}
                className="col-span-5 px-3 py-2 border border-line rounded-sm"
              />
              <input
                placeholder="/reviews"
                value={link.href}
                onChange={(e) => {
                  const next = [...nav.headerLinks];
                  next[idx] = { ...link, href: e.target.value };
                  setNav((p) => ({ ...p, headerLinks: next }));
                }}
                className="col-span-6 px-3 py-2 border border-line rounded-sm font-mono"
              />
              <button
                type="button"
                onClick={() =>
                  setNav((p) => ({
                    ...p,
                    headerLinks: p.headerLinks.filter((_, i) => i !== idx),
                  }))
                }
                className="col-span-1 text-red-600 p-1.5"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>

        <div className="pt-3 border-t border-line grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <label className="space-y-1">
            <span className="font-semibold">Header CTA Label</span>
            <input
              value={nav.headerCta?.label || ''}
              onChange={(e) =>
                setNav((p) => ({ ...p, headerCta: { ...p.headerCta, label: e.target.value } }))
              }
              className="w-full px-3 py-2 border border-line rounded-sm"
            />
          </label>
          <label className="space-y-1">
            <span className="font-semibold">Header CTA Href</span>
            <input
              value={nav.headerCta?.href || ''}
              onChange={(e) =>
                setNav((p) => ({ ...p, headerCta: { ...p.headerCta, href: e.target.value } }))
              }
              className="w-full px-3 py-2 border border-line rounded-sm font-mono"
            />
          </label>
        </div>
      </div>

      {/* Footer Columns */}
      <div className="bg-white text-ink border border-line rounded-md p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display font-bold text-lg">Footer Columns</h2>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() =>
              setNav((p) => ({
                ...p,
                footerColumns: [...(p.footerColumns || []), { title: 'New Column', links: [] }],
              }))
            }
          >
            <Plus className="w-3.5 h-3.5" /> Add Column
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {(nav.footerColumns || []).map((col, colIdx) => (
            <div key={colIdx} className="p-3 border border-line rounded-sm space-y-2.5 bg-ivory/40 text-xs">
              <div className="flex items-center gap-2">
                <input
                  value={col.title}
                  onChange={(e) => {
                    const next = [...nav.footerColumns];
                    next[colIdx] = { ...col, title: e.target.value };
                    setNav((p) => ({ ...p, footerColumns: next }));
                  }}
                  className="flex-1 px-2.5 py-1.5 border border-line rounded-sm bg-white font-semibold"
                />
                <button
                  type="button"
                  onClick={() =>
                    setNav((p) => ({
                      ...p,
                      footerColumns: p.footerColumns.filter((_, i) => i !== colIdx),
                    }))
                  }
                  className="text-red-600 p-1"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              {(col.links || []).map((lk, lIdx) => (
                <div key={lIdx} className="flex gap-1.5">
                  <input
                    placeholder="Label"
                    value={lk.label}
                    onChange={(e) => {
                      const cols = [...nav.footerColumns];
                      const links = [...col.links];
                      links[lIdx] = { ...lk, label: e.target.value };
                      cols[colIdx] = { ...col, links };
                      setNav((p) => ({ ...p, footerColumns: cols }));
                    }}
                    className="w-1/2 px-2 py-1 border border-line rounded-sm bg-white"
                  />
                  <input
                    placeholder="/path"
                    value={lk.href}
                    onChange={(e) => {
                      const cols = [...nav.footerColumns];
                      const links = [...col.links];
                      links[lIdx] = { ...lk, href: e.target.value };
                      cols[colIdx] = { ...col, links };
                      setNav((p) => ({ ...p, footerColumns: cols }));
                    }}
                    className="w-1/2 px-2 py-1 border border-line rounded-sm bg-white font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const cols = [...nav.footerColumns];
                      cols[colIdx] = { ...col, links: col.links.filter((_, i) => i !== lIdx) };
                      setNav((p) => ({ ...p, footerColumns: cols }));
                    }}
                    className="text-red-600"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}

              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => {
                  const cols = [...nav.footerColumns];
                  cols[colIdx] = { ...col, links: [...(col.links || []), { label: '', href: '' }] };
                  setNav((p) => ({ ...p, footerColumns: cols }));
                }}
              >
                <Plus className="w-3.5 h-3.5" /> Add Link
              </Button>
            </div>
          ))}
        </div>
      </div>

      {/* Disclosure, Social & Copyright */}
      <div className="bg-white text-ink border border-line rounded-md p-5 space-y-4 text-xs">
        <h2 className="font-display font-bold text-lg">Footer Disclosure, Social &amp; Copyright</h2>
        <label className="block space-y-1">
          <span className="font-semibold">Footer Affiliate Disclosure</span>
          <textarea
            rows={2}
            value={nav.disclosureText || ''}
            onChange={(e) => setNav((p) => ({ ...p, disclosureText: e.target.value }))}
            className="w-full px-3 py-2 border border-line rounded-sm"
          />
        </label>
        <label className="block space-y-1">
          <span className="font-semibold">Copyright Text (supports {'{year}'})</span>
          <input
            value={nav.copyrightText || ''}
            onChange={(e) => setNav((p) => ({ ...p, copyrightText: e.target.value }))}
            className="w-full px-3 py-2 border border-line rounded-sm"
          />
        </label>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-semibold">Social Links</span>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() =>
                setNav((p) => ({
                  ...p,
                  socialLinks: [
                    ...(p.socialLinks || []),
                    { platform: 'github', label: 'GitHub', href: 'https://github.com' },
                  ],
                }))
              }
            >
              <Plus className="w-3.5 h-3.5" /> Add Social
            </Button>
          </div>
          {(nav.socialLinks || []).map((soc, idx) => (
            <div key={idx} className="grid grid-cols-12 gap-2">
              <input
                placeholder="Platform"
                value={soc.platform}
                onChange={(e) => {
                  const next = [...nav.socialLinks];
                  next[idx] = { ...soc, platform: e.target.value };
                  setNav((p) => ({ ...p, socialLinks: next }));
                }}
                className="col-span-3 px-2.5 py-1.5 border border-line rounded-sm"
              />
              <input
                placeholder="Label"
                value={soc.label}
                onChange={(e) => {
                  const next = [...nav.socialLinks];
                  next[idx] = { ...soc, label: e.target.value };
                  setNav((p) => ({ ...p, socialLinks: next }));
                }}
                className="col-span-3 px-2.5 py-1.5 border border-line rounded-sm"
              />
              <input
                placeholder="https://..."
                value={soc.href}
                onChange={(e) => {
                  const next = [...nav.socialLinks];
                  next[idx] = { ...soc, href: e.target.value };
                  setNav((p) => ({ ...p, socialLinks: next }));
                }}
                className="col-span-5 px-2.5 py-1.5 border border-line rounded-sm font-mono"
              />
              <button
                type="button"
                onClick={() =>
                  setNav((p) => ({
                    ...p,
                    socialLinks: p.socialLinks.filter((_, i) => i !== idx),
                  }))
                }
                className="col-span-1 text-red-600 p-1"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </form>
  );
}
