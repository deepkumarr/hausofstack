import React, { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { GripVertical, Plus, Save, Trash2 } from 'lucide-react';
import { api } from '../../api/client';
import { useApp } from '../../context/AppContext';
import { Button } from '../../components/ui/Button';

export function AdminHomeBuilderPage() {
  const { notify } = useApp();
  const queryClient = useQueryClient();
  const [config, setConfig] = useState(null);
  const [dragIdx, setDragIdx] = useState(null);
  const [saving, setSaving] = useState(false);

  const { data } = useQuery({
    queryKey: ['admin', 'home-config'],
    queryFn: async () => (await api.get('/admin/home-config')).data.data,
  });

  const { data: posts = [] } = useQuery({
    queryKey: ['admin', 'posts-home-picker'],
    queryFn: async () => (await api.get('/admin/posts?limit=100')).data.data,
  });

  const { data: plans = [] } = useQuery({
    queryKey: ['admin', 'plans'],
    queryFn: async () => (await api.get('/admin/plans')).data.data,
  });

  useEffect(() => {
    if (data) setConfig(data);
  }, [data]);

  if (!config) return <p className="text-sm opacity-70">Loading Home Builder...</p>;

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put('/admin/home-config', config);
      notify('Home Page Builder saved!');
      queryClient.invalidateQueries({ queryKey: ['home'] });
    } catch (err) {
      notify(err?.response?.data?.message || 'Save failed', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSectionDrop = (targetIdx) => {
    if (dragIdx === null || dragIdx === targetIdx) return;
    const next = [...config.sectionsOrder];
    const [moved] = next.splice(dragIdx, 1);
    next.splice(targetIdx, 0, moved);
    setDragIdx(null);
    setConfig((p) => ({ ...p, sectionsOrder: next }));
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold">Home Page Builder</h1>
          <p className="text-sm opacity-70">
            Reorder home sections via drag &amp; drop, toggle visibility, and edit every block.
          </p>
        </div>
        <Button type="submit" disabled={saving}>
          <Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Save Home Page'}
        </Button>
      </div>

      {/* Section Ordering */}
      <div className="bg-white text-ink border border-line rounded-md p-5 space-y-3">
        <h2 className="font-display font-bold text-lg">Section Order &amp; Visibility</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {(config.sectionsOrder || []).map((sec, idx) => (
            <div
              key={sec.id}
              draggable
              onDragStart={() => setDragIdx(idx)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => handleSectionDrop(idx)}
              className="p-3 rounded-sm border border-line bg-ivory/40 flex items-center justify-between gap-3 cursor-grab"
            >
              <div className="flex items-center gap-2">
                <GripVertical className="w-4 h-4 text-[var(--grey)]" />
                <span className="text-sm font-medium">{sec.label}</span>
              </div>
              <label className="inline-flex items-center gap-1.5 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={sec.visible}
                  onChange={(e) => {
                    const next = [...config.sectionsOrder];
                    next[idx] = { ...sec, visible: e.target.checked };
                    setConfig((p) => ({ ...p, sectionsOrder: next }));
                  }}
                />
                Show
              </label>
            </div>
          ))}
        </div>
      </div>

      {/* Hero Editor */}
      <div className="bg-white text-ink border border-line rounded-md p-5 space-y-4">
        <h2 className="font-display font-bold text-lg">Hero Section</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <label className="space-y-1">
            <span className="font-semibold">Eyebrow</span>
            <input
              value={config.hero?.eyebrow || ''}
              onChange={(e) =>
                setConfig((p) => ({ ...p, hero: { ...p.hero, eyebrow: e.target.value } }))
              }
              className="w-full px-3 py-2 border border-line rounded-sm"
            />
          </label>
          <label className="space-y-1 flex items-end pb-2">
            <span className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={config.hero?.showArtwork !== false}
                onChange={(e) =>
                  setConfig((p) => ({ ...p, hero: { ...p.hero, showArtwork: e.target.checked } }))
                }
              />
              Show animated stack SVG artwork
            </span>
          </label>
        </div>
        <label className="block space-y-1 text-xs">
          <span className="font-semibold">Headline</span>
          <input
            value={config.hero?.headline || ''}
            onChange={(e) =>
              setConfig((p) => ({ ...p, hero: { ...p.hero, headline: e.target.value } }))
            }
            className="w-full px-3 py-2 border border-line rounded-sm text-sm font-semibold"
          />
        </label>
        <label className="block space-y-1 text-xs">
          <span className="font-semibold">Subtext</span>
          <textarea
            rows={2}
            value={config.hero?.subtext || ''}
            onChange={(e) =>
              setConfig((p) => ({ ...p, hero: { ...p.hero, subtext: e.target.value } }))
            }
            className="w-full px-3 py-2 border border-line rounded-sm"
          />
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <label className="space-y-1">
            <span className="font-semibold">Primary CTA Label &amp; Link</span>
            <div className="flex gap-2">
              <input
                value={config.hero?.primaryCtaLabel || ''}
                onChange={(e) =>
                  setConfig((p) => ({ ...p, hero: { ...p.hero, primaryCtaLabel: e.target.value } }))
                }
                className="flex-1 px-3 py-2 border border-line rounded-sm"
              />
              <input
                value={config.hero?.primaryCtaHref || ''}
                onChange={(e) =>
                  setConfig((p) => ({ ...p, hero: { ...p.hero, primaryCtaHref: e.target.value } }))
                }
                className="w-36 px-3 py-2 border border-line rounded-sm font-mono"
              />
            </div>
          </label>
          <label className="space-y-1">
            <span className="font-semibold">Secondary CTA Label &amp; Link</span>
            <div className="flex gap-2">
              <input
                value={config.hero?.secondaryCtaLabel || ''}
                onChange={(e) =>
                  setConfig((p) => ({
                    ...p,
                    hero: { ...p.hero, secondaryCtaLabel: e.target.value },
                  }))
                }
                className="flex-1 px-3 py-2 border border-line rounded-sm"
              />
              <input
                value={config.hero?.secondaryCtaHref || ''}
                onChange={(e) =>
                  setConfig((p) => ({ ...p, hero: { ...p.hero, secondaryCtaHref: e.target.value } }))
                }
                className="w-36 px-3 py-2 border border-line rounded-sm font-mono"
              />
            </div>
          </label>
        </div>
      </div>

      {/* Featured Article & Offers Selection */}
      <div className="bg-white text-ink border border-line rounded-md p-5 grid grid-cols-1 md:grid-cols-2 gap-6">
        <label className="block space-y-1.5 text-xs">
          <span className="font-display font-bold text-base block">Featured Article</span>
          <select
            value={config.featuredPostId || ''}
            onChange={(e) => setConfig((p) => ({ ...p, featuredPostId: e.target.value || null }))}
            className="w-full px-3 py-2 border border-line rounded-sm bg-white text-sm"
          >
            <option value="">Auto (latest featured post)</option>
            {posts.map((post) => (
              <option key={post._id} value={post._id}>
                {post.title}
              </option>
            ))}
          </select>
        </label>

        <div className="space-y-2 text-xs">
          <span className="font-display font-bold text-base block">Featured Hosting Offers</span>
          <div className="space-y-1.5 max-h-32 overflow-y-auto border border-line rounded-sm p-2.5">
            {plans.map((pl) => {
              const checked = (config.featuredPlanIds || []).includes(pl._id);
              return (
                <label key={pl._id} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => {
                      const prev = config.featuredPlanIds || [];
                      setConfig((p) => ({
                        ...p,
                        featuredPlanIds: checked
                          ? prev.filter((x) => x !== pl._id)
                          : [...prev, pl._id],
                      }));
                    }}
                  />
                  <span>{pl.name}</span>
                </label>
              );
            })}
          </div>
        </div>
      </div>

      {/* Feature Cards Repeater */}
      <div className="bg-white text-ink border border-line rounded-md p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display font-bold text-lg">Trust / Feature Cards</h2>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() =>
              setConfig((p) => ({
                ...p,
                featureCards: [
                  ...(p.featureCards || []),
                  { icon: 'gauge', title: '', body: '', source: '', variant: 'light' },
                ],
              }))
            }
          >
            <Plus className="w-3.5 h-3.5" /> Add Card
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {(config.featureCards || []).map((card, idx) => (
            <div key={idx} className="p-3 border border-line rounded-sm space-y-2 bg-ivory/40 text-xs">
              <div className="flex items-center justify-between gap-2">
                <select
                  value={card.icon}
                  onChange={(e) => {
                    const next = [...config.featureCards];
                    next[idx] = { ...card, icon: e.target.value };
                    setConfig((p) => ({ ...p, featureCards: next }));
                  }}
                  className="px-2 py-1 border border-line rounded-sm bg-white"
                >
                  <option value="gauge">Gauge</option>
                  <option value="calculator">Calculator</option>
                  <option value="shield">Shield</option>
                  <option value="terminal">Terminal</option>
                  <option value="layers">Layers</option>
                </select>
                <select
                  value={card.variant}
                  onChange={(e) => {
                    const next = [...config.featureCards];
                    next[idx] = { ...card, variant: e.target.value };
                    setConfig((p) => ({ ...p, featureCards: next }));
                  }}
                  className="px-2 py-1 border border-line rounded-sm bg-white"
                >
                  <option value="light">Light</option>
                  <option value="dark">Dark</option>
                </select>
                <button
                  type="button"
                  onClick={() =>
                    setConfig((p) => ({
                      ...p,
                      featureCards: p.featureCards.filter((_, i) => i !== idx),
                    }))
                  }
                  className="text-red-600 p-1"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <input
                placeholder="Title"
                value={card.title}
                onChange={(e) => {
                  const next = [...config.featureCards];
                  next[idx] = { ...card, title: e.target.value };
                  setConfig((p) => ({ ...p, featureCards: next }));
                }}
                className="w-full px-2.5 py-1.5 border border-line rounded-sm bg-white font-semibold"
              />
              <textarea
                rows={2}
                placeholder="Body"
                value={card.body}
                onChange={(e) => {
                  const next = [...config.featureCards];
                  next[idx] = { ...card, body: e.target.value };
                  setConfig((p) => ({ ...p, featureCards: next }));
                }}
                className="w-full px-2.5 py-1.5 border border-line rounded-sm bg-white"
              />
              <input
                placeholder="Source note"
                value={card.source}
                onChange={(e) => {
                  const next = [...config.featureCards];
                  next[idx] = { ...card, source: e.target.value };
                  setConfig((p) => ({ ...p, featureCards: next }));
                }}
                className="w-full px-2.5 py-1.5 border border-line rounded-sm bg-white"
              />
            </div>
          ))}
        </div>
      </div>

      {/* FAQs + Banner CTA */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white text-ink border border-line rounded-md p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-lg">Home FAQs</h2>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() =>
                setConfig((p) => ({
                  ...p,
                  faqs: [...(p.faqs || []), { question: '', answer: '' }],
                }))
              }
            >
              <Plus className="w-3.5 h-3.5" /> Add FAQ
            </Button>
          </div>
          {(config.faqs || []).map((faq, idx) => (
            <div key={idx} className="p-3 border border-line rounded-sm space-y-2 text-xs">
              <div className="flex gap-2">
                <input
                  placeholder="Question"
                  value={faq.question}
                  onChange={(e) => {
                    const next = [...config.faqs];
                    next[idx] = { ...faq, question: e.target.value };
                    setConfig((p) => ({ ...p, faqs: next }));
                  }}
                  className="flex-1 px-2.5 py-1.5 border border-line rounded-sm"
                />
                <button
                  type="button"
                  onClick={() =>
                    setConfig((p) => ({ ...p, faqs: p.faqs.filter((_, i) => i !== idx) }))
                  }
                  className="text-red-600 p-1"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <textarea
                rows={2}
                placeholder="Answer"
                value={faq.answer}
                onChange={(e) => {
                  const next = [...config.faqs];
                  next[idx] = { ...faq, answer: e.target.value };
                  setConfig((p) => ({ ...p, faqs: next }));
                }}
                className="w-full px-2.5 py-1.5 border border-line rounded-sm"
              />
            </div>
          ))}
        </div>

        <div className="bg-white text-ink border border-line rounded-md p-5 space-y-3 text-xs">
          <h2 className="font-display font-bold text-lg">Affiliate Banner CTA</h2>
          <label className="block space-y-1">
            <span className="font-semibold">Eyebrow</span>
            <input
              value={config.banner?.eyebrow || ''}
              onChange={(e) =>
                setConfig((p) => ({ ...p, banner: { ...p.banner, eyebrow: e.target.value } }))
              }
              className="w-full px-3 py-2 border border-line rounded-sm"
            />
          </label>
          <label className="block space-y-1">
            <span className="font-semibold">Headline</span>
            <input
              value={config.banner?.title || ''}
              onChange={(e) =>
                setConfig((p) => ({ ...p, banner: { ...p.banner, title: e.target.value } }))
              }
              className="w-full px-3 py-2 border border-line rounded-sm"
            />
          </label>
          <label className="block space-y-1">
            <span className="font-semibold">Body</span>
            <textarea
              rows={2}
              value={config.banner?.body || ''}
              onChange={(e) =>
                setConfig((p) => ({ ...p, banner: { ...p.banner, body: e.target.value } }))
              }
              className="w-full px-3 py-2 border border-line rounded-sm"
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="space-y-1">
              <span className="font-semibold">CTA Label</span>
              <input
                value={config.banner?.ctaLabel || ''}
                onChange={(e) =>
                  setConfig((p) => ({ ...p, banner: { ...p.banner, ctaLabel: e.target.value } }))
                }
                className="w-full px-3 py-2 border border-line rounded-sm"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold">Affiliate Slug</span>
              <input
                value={config.banner?.affiliateSlug || ''}
                onChange={(e) =>
                  setConfig((p) => ({
                    ...p,
                    banner: { ...p.banner, affiliateSlug: e.target.value },
                  }))
                }
                className="w-full px-3 py-2 border border-line rounded-sm font-mono"
              />
            </label>
          </div>
        </div>
      </div>
    </form>
  );
}
