import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Edit3, GripVertical, Plus, Trash2 } from 'lucide-react';
import { api } from '../../api/client';
import { useApp } from '../../context/AppContext';
import { Button } from '../../components/ui/Button';
import { ConfirmModal } from '../../components/ui/ConfirmModal';
import { slugifyText } from '../../utils/helpers';

const DEFAULT_PRICING = {
  us: {
    currency: 'USD',
    symbol: '$',
    terms: {
      1: { price: 13.99, originalPrice: 16.99, discountPct: 18 },
      12: { price: 4.99, originalPrice: 13.99, discountPct: 64 },
      24: { price: 4.49, originalPrice: 13.99, discountPct: 68 },
      48: { price: 3.99, originalPrice: 13.99, discountPct: 71 },
    },
  },
  in: {
    currency: 'INR',
    symbol: '₹',
    terms: {
      1: { price: 699, originalPrice: 899, discountPct: 22 },
      12: { price: 329, originalPrice: 699, discountPct: 53 },
      24: { price: 279, originalPrice: 699, discountPct: 60 },
      48: { price: 249, originalPrice: 699, discountPct: 64 },
    },
  },
};

export function AdminProvidersPlansPage() {
  const { notify } = useApp();
  const queryClient = useQueryClient();

  const [provForm, setProvForm] = useState({
    name: '',
    slug: '',
    brandColor: '#6B46E5',
    websiteUrl: '',
    affiliateSlug: '',
    description: '',
    markets: ['us', 'in'],
  });
  const [editingProv, setEditingProv] = useState(null);

  const [planForm, setPlanForm] = useState({
    provider: '',
    name: '',
    kindLabel: 'Managed Hosting',
    tagline: '',
    bestFor: '',
    badge: '',
    featuresText: '',
    affiliateSlug: '',
    isFeatured: false,
    showOnHome: true,
    markets: ['us', 'in'],
    pricing: DEFAULT_PRICING,
  });
  const [editingPlan, setEditingPlan] = useState(null);
  const [dragIdx, setDragIdx] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const { data: providers = [] } = useQuery({
    queryKey: ['admin', 'providers'],
    queryFn: async () => (await api.get('/admin/providers')).data.data,
  });

  const { data: plans = [] } = useQuery({
    queryKey: ['admin', 'plans'],
    queryFn: async () => (await api.get('/admin/plans')).data.data,
  });

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['admin', 'providers'] });
    queryClient.invalidateQueries({ queryKey: ['admin', 'plans'] });
  };

  const saveProvider = async (e) => {
    e.preventDefault();
    try {
      if (editingProv) {
        await api.put(`/admin/providers/${editingProv._id}`, provForm);
        notify('Provider updated');
      } else {
        await api.post('/admin/providers', provForm);
        notify('Provider created');
      }
      setEditingProv(null);
      setProvForm({
        name: '',
        slug: '',
        brandColor: '#6B46E5',
        websiteUrl: '',
        affiliateSlug: '',
        description: '',
        markets: ['us', 'in'],
      });
      refresh();
    } catch (err) {
      notify(err?.response?.data?.message || 'Save failed', 'error');
    }
  };

  const savePlan = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...planForm,
        features: planForm.featuresText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
      };
      if (editingPlan) {
        await api.put(`/admin/plans/${editingPlan._id}`, payload);
        notify('Plan updated');
      } else {
        await api.post('/admin/plans', payload);
        notify('Plan created');
      }
      setEditingPlan(null);
      setPlanForm({
        provider: providers[0]?._id || '',
        name: '',
        kindLabel: 'Managed Hosting',
        tagline: '',
        bestFor: '',
        badge: '',
        featuresText: '',
        affiliateSlug: '',
        isFeatured: false,
        showOnHome: true,
        markets: ['us', 'in'],
        pricing: DEFAULT_PRICING,
      });
      refresh();
    } catch (err) {
      notify(err?.response?.data?.message || 'Plan save failed', 'error');
    }
  };

  const handlePlanDrop = async (targetIdx) => {
    if (dragIdx === null || dragIdx === targetIdx) return;
    const reordered = [...plans];
    const [moved] = reordered.splice(dragIdx, 1);
    reordered.splice(targetIdx, 0, moved);
    setDragIdx(null);
    try {
      await api.put('/admin/plans/reorder', { orderedIds: reordered.map((p) => p._id) });
      notify('Plan order updated');
      refresh();
    } catch {
      notify('Failed to reorder plans', 'error');
    }
  };

  const updateTermField = (mkt, term, field, val) => {
    setPlanForm((prev) => ({
      ...prev,
      pricing: {
        ...prev.pricing,
        [mkt]: {
          ...prev.pricing[mkt],
          terms: {
            ...prev.pricing[mkt].terms,
            [term]: {
              ...prev.pricing[mkt].terms[term],
              [field]: Number(val || 0),
            },
          },
        },
      },
    }));
  };

  const confirmDelete = async () => {
    try {
      await api.delete(`/admin/${deleteTarget.kind}/${deleteTarget.id}`);
      notify('Deleted');
      setDeleteTarget(null);
      refresh();
    } catch (err) {
      notify(err?.response?.data?.message || 'Delete failed', 'error');
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-display font-bold">
          Hosting Providers &amp; Plans
        </h1>
        <p className="text-sm opacity-70">
          Manage hosting providers, 1/12/24/48-month pricing for US &amp; India, and drag-and-drop
          display order.
        </p>
      </div>

      {/* Providers Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={saveProvider}
          className="lg:col-span-5 bg-white text-ink border border-line rounded-md p-5 space-y-3"
        >
          <h2 className="font-display font-bold text-lg">
            {editingProv ? 'Edit Provider' : 'Add Hosting Provider'}
          </h2>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <label className="space-y-1">
              <span className="font-semibold">Name</span>
              <input
                required
                value={provForm.name}
                onChange={(e) =>
                  setProvForm((p) => ({
                    ...p,
                    name: e.target.value,
                    slug: editingProv ? p.slug : slugifyText(e.target.value),
                  }))
                }
                className="w-full px-3 py-2 border border-line rounded-sm"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold">Affiliate Slug</span>
              <input
                value={provForm.affiliateSlug}
                onChange={(e) => setProvForm((p) => ({ ...p, affiliateSlug: e.target.value }))}
                placeholder="hostinger"
                className="w-full px-3 py-2 border border-line rounded-sm font-mono"
              />
            </label>
          </div>
          <div className="grid grid-cols-3 gap-3 text-xs">
            <label className="col-span-2 space-y-1">
              <span className="font-semibold">Website URL</span>
              <input
                value={provForm.websiteUrl}
                onChange={(e) => setProvForm((p) => ({ ...p, websiteUrl: e.target.value }))}
                className="w-full px-3 py-2 border border-line rounded-sm"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold">Brand Color</span>
              <input
                type="color"
                value={provForm.brandColor}
                onChange={(e) => setProvForm((p) => ({ ...p, brandColor: e.target.value }))}
                className="h-9 w-full border border-line rounded-sm"
              />
            </label>
          </div>
          <label className="block space-y-1 text-xs">
            <span className="font-semibold">Description</span>
            <textarea
              rows={2}
              value={provForm.description}
              onChange={(e) => setProvForm((p) => ({ ...p, description: e.target.value }))}
              className="w-full px-3 py-2 border border-line rounded-sm"
            />
          </label>
          <div className="flex gap-2">
            <Button type="submit" size="sm">
              <Plus className="w-4 h-4" /> {editingProv ? 'Update Provider' : 'Add Provider'}
            </Button>
            {editingProv && (
              <Button type="button" variant="ghost" size="sm" onClick={() => setEditingProv(null)}>
                Cancel
              </Button>
            )}
          </div>
        </form>

        <div className="lg:col-span-7 bg-white text-ink border border-line rounded-md p-5 space-y-3">
          <h2 className="font-display font-bold text-lg">Providers ({providers.length})</h2>
          <div className="divide-y divide-line">
            {providers.map((p) => (
              <div key={p._id} className="py-3 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <span
                    className="w-8 h-8 rounded-sm text-white font-bold text-xs flex items-center justify-center"
                    style={{ backgroundColor: p.brandColor }}
                  >
                    {p.name.slice(0, 2).toUpperCase()}
                  </span>
                  <div>
                    <p className="font-semibold text-sm">{p.name}</p>
                    <p className="text-xs text-[var(--grey)] font-mono">
                      /go/{p.affiliateSlug || p.slug}
                    </p>
                  </div>
                </div>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingProv(p);
                      setProvForm({
                        name: p.name,
                        slug: p.slug,
                        brandColor: p.brandColor || '#6B46E5',
                        websiteUrl: p.websiteUrl || '',
                        affiliateSlug: p.affiliateSlug || '',
                        description: p.description || '',
                        markets: p.markets || ['us', 'in'],
                      });
                    }}
                    className="p-1.5 hover:bg-black/5 rounded-sm"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setDeleteTarget({ kind: 'providers', id: p._id, label: p.name })
                    }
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

      {/* Plans Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={savePlan}
          className="lg:col-span-6 bg-white text-ink border border-line rounded-md p-5 space-y-4"
        >
          <h2 className="font-display font-bold text-lg">
            {editingPlan ? 'Edit Plan' : 'Add Hosting Plan / Offer'}
          </h2>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <label className="space-y-1">
              <span className="font-semibold">Provider</span>
              <select
                required
                value={planForm.provider || providers[0]?._id || ''}
                onChange={(e) => setPlanForm((p) => ({ ...p, provider: e.target.value }))}
                className="w-full px-3 py-2 border border-line rounded-sm bg-white"
              >
                <option value="">Select provider</option>
                {providers.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="font-semibold">Plan Name</span>
              <input
                required
                value={planForm.name}
                onChange={(e) => setPlanForm((p) => ({ ...p, name: e.target.value }))}
                placeholder="Hostinger Business"
                className="w-full px-3 py-2 border border-line rounded-sm"
              />
            </label>
          </div>

          <div className="grid grid-cols-3 gap-3 text-xs">
            <label className="space-y-1">
              <span className="font-semibold">Kind Label</span>
              <input
                value={planForm.kindLabel}
                onChange={(e) => setPlanForm((p) => ({ ...p, kindLabel: e.target.value }))}
                className="w-full px-3 py-2 border border-line rounded-sm"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold">Badge Text</span>
              <input
                value={planForm.badge}
                onChange={(e) => setPlanForm((p) => ({ ...p, badge: e.target.value }))}
                placeholder="Best Value"
                className="w-full px-3 py-2 border border-line rounded-sm"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold">Affiliate Slug</span>
              <input
                value={planForm.affiliateSlug}
                onChange={(e) => setPlanForm((p) => ({ ...p, affiliateSlug: e.target.value }))}
                placeholder="hostinger"
                className="w-full px-3 py-2 border border-line rounded-sm font-mono"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <label className="space-y-1">
              <span className="font-semibold">Best For</span>
              <input
                value={planForm.bestFor}
                onChange={(e) => setPlanForm((p) => ({ ...p, bestFor: e.target.value }))}
                className="w-full px-3 py-2 border border-line rounded-sm"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold">Tagline</span>
              <input
                value={planForm.tagline}
                onChange={(e) => setPlanForm((p) => ({ ...p, tagline: e.target.value }))}
                className="w-full px-3 py-2 border border-line rounded-sm"
              />
            </label>
          </div>

          <label className="block space-y-1 text-xs">
            <span className="font-semibold">Features (one per line)</span>
            <textarea
              rows={3}
              value={planForm.featuresText}
              onChange={(e) => setPlanForm((p) => ({ ...p, featuresText: e.target.value }))}
              className="w-full px-3 py-2 border border-line rounded-sm"
            />
          </label>

          {/* Pricing matrix US & IN */}
          {['us', 'in'].map((mkt) => (
            <div key={mkt} className="p-3 bg-ivory/50 border border-line rounded-sm space-y-2">
              <span className="text-xs font-mono font-bold uppercase">
                {mkt} Pricing ({planForm.pricing[mkt].symbol})
              </span>
              <div className="grid grid-cols-4 gap-2 text-[11px]">
                {['1', '12', '24', '48'].map((t) => (
                  <div key={t} className="space-y-1">
                    <span className="font-semibold block">{t}m price / %off</span>
                    <input
                      type="number"
                      step="0.01"
                      value={planForm.pricing[mkt].terms[t].price}
                      onChange={(e) => updateTermField(mkt, t, 'price', e.target.value)}
                      className="w-full px-2 py-1 border border-line rounded-sm bg-white"
                    />
                    <input
                      type="number"
                      placeholder="% off"
                      value={planForm.pricing[mkt].terms[t].discountPct}
                      onChange={(e) => updateTermField(mkt, t, 'discountPct', e.target.value)}
                      className="w-full px-2 py-1 border border-line rounded-sm bg-white"
                    />
                  </div>
                ))}
              </div>
            </div>
          ))}

          <div className="flex flex-wrap gap-4 text-xs">
            <label className="inline-flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={planForm.isFeatured}
                onChange={(e) => setPlanForm((p) => ({ ...p, isFeatured: e.target.checked }))}
              />
              Featured offer
            </label>
            <label className="inline-flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={planForm.showOnHome}
                onChange={(e) => setPlanForm((p) => ({ ...p, showOnHome: e.target.checked }))}
              />
              Show on Home
            </label>
          </div>

          <div className="flex gap-2">
            <Button type="submit" size="sm">
              <Plus className="w-4 h-4" /> {editingPlan ? 'Update Plan' : 'Add Plan'}
            </Button>
            {editingPlan && (
              <Button type="button" variant="ghost" size="sm" onClick={() => setEditingPlan(null)}>
                Cancel
              </Button>
            )}
          </div>
        </form>

        <div className="lg:col-span-6 bg-white text-ink border border-line rounded-md p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-lg">Plans Order (Drag &amp; Drop)</h2>
            <span className="text-xs text-[var(--grey)]">{plans.length} plan(s)</span>
          </div>
          <div className="space-y-2">
            {plans.map((pl, idx) => (
              <div
                key={pl._id}
                draggable
                onDragStart={() => setDragIdx(idx)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => handlePlanDrop(idx)}
                className="p-3 rounded-sm border border-line bg-ivory/30 flex items-center justify-between gap-3 cursor-grab active:cursor-grabbing"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <GripVertical className="w-4 h-4 text-[var(--grey)] shrink-0" />
                  <div className="min-w-0">
                    <p className="font-semibold text-sm truncate">{pl.name}</p>
                    <p className="text-xs text-[var(--grey)]">
                      {pl.provider?.name} · US ${pl.pricing?.us?.terms?.['48']?.price}/mo · IN ₹
                      {pl.pricing?.in?.terms?.['48']?.price}/mo
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingPlan(pl);
                      setPlanForm({
                        provider: pl.provider?._id || pl.provider,
                        name: pl.name,
                        kindLabel: pl.kindLabel || 'Managed Hosting',
                        tagline: pl.tagline || '',
                        bestFor: pl.bestFor || '',
                        badge: pl.badge || '',
                        featuresText: (pl.features || []).join('\n'),
                        affiliateSlug: pl.affiliateSlug || '',
                        isFeatured: Boolean(pl.isFeatured),
                        showOnHome: pl.showOnHome !== false,
                        markets: pl.markets || ['us', 'in'],
                        pricing: pl.pricing || DEFAULT_PRICING,
                      });
                    }}
                    className="p-1.5 hover:bg-black/5 rounded-sm"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setDeleteTarget({ kind: 'plans', id: pl._id, label: pl.name })
                    }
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

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title={`Delete "${deleteTarget?.label}"?`}
        description="This action removes the record immediately."
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
