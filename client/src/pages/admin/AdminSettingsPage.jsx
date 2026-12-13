import React, { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, Save } from 'lucide-react';
import { api } from '../../api/client';
import { useApp } from '../../context/AppContext';
import { Button } from '../../components/ui/Button';

export function AdminSettingsPage() {
  const { notify } = useApp();
  const queryClient = useQueryClient();
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);

  const { data } = useQuery({
    queryKey: ['admin', 'settings'],
    queryFn: async () => (await api.get('/admin/settings')).data.data,
  });

  useEffect(() => {
    if (data) setForm(data);
  }, [data]);

  if (!form) return <p className="text-sm opacity-70">Loading settings...</p>;

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put('/admin/settings', form);
      notify('Site settings & theme tokens updated!');
      queryClient.invalidateQueries({ queryKey: ['bootstrap'] });
    } catch (err) {
      notify(err?.response?.data?.message || 'Save failed', 'error');
    } finally {
      setSaving(false);
    }
  };

  const toggleMarket = (m) => {
    const exists = form.enabledMarkets?.includes(m);
    const next = exists
      ? form.enabledMarkets.filter((x) => x !== m)
      : [...(form.enabledMarkets || []), m];
    if (!next.length) return;
    setForm((p) => ({ ...p, enabledMarkets: next }));
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold">Site Settings</h1>
          <p className="text-sm opacity-70">
            Brand identity, theme colors (CSS variables), SEO defaults, analytics, and markets.
          </p>
        </div>
        <Button type="submit" disabled={saving}>
          <Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Save Settings'}
        </Button>
      </div>

      {/* General & Brand */}
      <div className="bg-white text-ink border border-line rounded-md p-5 space-y-4 text-xs">
        <h2 className="font-display font-bold text-lg">Brand &amp; Logos</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="space-y-1">
            <span className="font-semibold">Site Name</span>
            <input
              value={form.siteName || ''}
              onChange={(e) => setForm((p) => ({ ...p, siteName: e.target.value }))}
              className="w-full px-3 py-2 border border-line rounded-sm text-sm"
            />
          </label>
          <label className="space-y-1">
            <span className="font-semibold">Tagline</span>
            <input
              value={form.tagline || ''}
              onChange={(e) => setForm((p) => ({ ...p, tagline: e.target.value }))}
              className="w-full px-3 py-2 border border-line rounded-sm text-sm"
            />
          </label>
          <label className="space-y-1">
            <span className="font-semibold">Light Logo URL</span>
            <input
              value={form.logoLightUrl || ''}
              onChange={(e) => setForm((p) => ({ ...p, logoLightUrl: e.target.value }))}
              className="w-full px-3 py-2 border border-line rounded-sm"
            />
          </label>
          <label className="space-y-1">
            <span className="font-semibold">Dark Logo URL</span>
            <input
              value={form.logoDarkUrl || ''}
              onChange={(e) => setForm((p) => ({ ...p, logoDarkUrl: e.target.value }))}
              className="w-full px-3 py-2 border border-line rounded-sm"
            />
          </label>
        </div>

        <label className="block space-y-1">
          <span className="font-semibold">Default Affiliate Disclosure</span>
          <textarea
            rows={2}
            value={form.affiliateDisclosure || ''}
            onChange={(e) => setForm((p) => ({ ...p, affiliateDisclosure: e.target.value }))}
            className="w-full px-3 py-2 border border-line rounded-sm"
          />
        </label>
      </div>

      {/* Theme Colors */}
      <div className="bg-white text-ink border border-line rounded-md p-5 space-y-4 text-xs">
        <h2 className="font-display font-bold text-lg">Live Theme Colors (CSS Variables)</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {[
            ['ink', 'Ink (Dark)'],
            ['ink2', 'Ink 2'],
            ['ivory', 'Ivory (Light)'],
            ['lime', 'Lime Accent'],
            ['lime2', 'Lime Hover'],
            ['violet', 'Violet Badge'],
          ].map(([key, label]) => (
            <label key={key} className="space-y-1.5">
              <span className="font-semibold block">{label}</span>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={form.themeColors?.[key] || '#151515'}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      themeColors: { ...p.themeColors, [key]: e.target.value },
                    }))
                  }
                  className="h-9 w-12 border border-line rounded-sm cursor-pointer"
                />
                <span className="font-mono text-[11px]">{form.themeColors?.[key]}</span>
              </div>
            </label>
          ))}
        </div>
      </div>

      {/* SEO & Analytics */}
      <div className="bg-white text-ink border border-line rounded-md p-5 space-y-4 text-xs">
        <h2 className="font-display font-bold text-lg">Default SEO &amp; Analytics</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="space-y-1">
            <span className="font-semibold">Default SEO Title</span>
            <input
              value={form.defaultSeoTitle || ''}
              onChange={(e) => setForm((p) => ({ ...p, defaultSeoTitle: e.target.value }))}
              className="w-full px-3 py-2 border border-line rounded-sm"
            />
          </label>
          <label className="space-y-1">
            <span className="font-semibold">Default OG Image URL</span>
            <input
              value={form.defaultOgImage || ''}
              onChange={(e) => setForm((p) => ({ ...p, defaultOgImage: e.target.value }))}
              className="w-full px-3 py-2 border border-line rounded-sm"
            />
          </label>
        </div>
        <label className="block space-y-1">
          <span className="font-semibold">Default Meta Description</span>
          <textarea
            rows={2}
            value={form.defaultSeoDescription || ''}
            onChange={(e) => setForm((p) => ({ ...p, defaultSeoDescription: e.target.value }))}
            className="w-full px-3 py-2 border border-line rounded-sm"
          />
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="space-y-1">
            <span className="font-semibold">GA4 Measurement ID (loaded only after consent)</span>
            <input
              placeholder="G-XXXXXXXXXX"
              value={form.ga4Id || ''}
              onChange={(e) => setForm((p) => ({ ...p, ga4Id: e.target.value }))}
              className="w-full px-3 py-2 border border-line rounded-sm font-mono"
            />
          </label>
          <label className="space-y-1">
            <span className="font-semibold">GTM Container ID (loaded only after consent)</span>
            <input
              placeholder="GTM-XXXXXXX"
              value={form.gtmId || ''}
              onChange={(e) => setForm((p) => ({ ...p, gtmId: e.target.value }))}
              className="w-full px-3 py-2 border border-line rounded-sm font-mono"
            />
          </label>
        </div>
      </div>

      {/* Markets, Robots, Maintenance & Custom Scripts */}
      <div className="bg-white text-ink border border-line rounded-md p-5 space-y-4 text-xs">
        <h2 className="font-display font-bold text-lg">Markets, Robots &amp; Maintenance</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="space-y-1">
            <span className="font-semibold">Default Market</span>
            <select
              value={form.defaultMarket || 'us'}
              onChange={(e) => setForm((p) => ({ ...p, defaultMarket: e.target.value }))}
              className="w-full px-3 py-2 border border-line rounded-sm bg-white"
            >
              <option value="us">US ($)</option>
              <option value="in">India (₹)</option>
            </select>
          </label>
          <div className="space-y-1">
            <span className="font-semibold block">Enabled Markets</span>
            <div className="flex gap-4 pt-2">
              {['us', 'in'].map((m) => (
                <label key={m} className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.enabledMarkets?.includes(m)}
                    onChange={() => toggleMarket(m)}
                  />
                  <span className="uppercase font-mono">{m}</span>
                </label>
              ))}
            </div>
          </div>
        </div>

        <label className="block space-y-1">
          <span className="font-semibold">Extra robots.txt directives</span>
          <textarea
            rows={2}
            value={form.robotsExtras || ''}
            onChange={(e) => setForm((p) => ({ ...p, robotsExtras: e.target.value }))}
            className="w-full px-3 py-2 border border-line rounded-sm font-mono"
          />
        </label>

        <div className="p-3 rounded-sm bg-amber-50 border border-amber-300 space-y-2">
          <div className="flex items-center gap-2 text-amber-900 font-semibold">
            <AlertTriangle className="w-4 h-4" />
            Custom &lt;head&gt; Scripts (Advanced — verify trusted snippets only)
          </div>
          <textarea
            rows={2}
            value={form.customHeadScripts || ''}
            onChange={(e) => setForm((p) => ({ ...p, customHeadScripts: e.target.value }))}
            className="w-full px-3 py-2 border border-amber-200 rounded-sm font-mono bg-white"
          />
        </div>

        <label className="inline-flex items-center gap-2 cursor-pointer pt-2 font-semibold text-red-700">
          <input
            type="checkbox"
            checked={Boolean(form.maintenanceMode)}
            onChange={(e) => setForm((p) => ({ ...p, maintenanceMode: e.target.checked }))}
          />
          Enable Maintenance Mode (hides public site behind maintenance notice)
        </label>
      </div>
    </form>
  );
}
