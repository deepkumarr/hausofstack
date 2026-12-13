import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Eye, Image as ImageIcon, Plus, Save, Trash2, X } from 'lucide-react';
import { api } from '../../api/client';
import { useApp } from '../../context/AppContext';
import { Button } from '../../components/ui/Button';
import { RichTextEditor } from './RichTextEditor';
import { MediaPickerModal } from './MediaPickerModal';
import { slugifyText } from '../../utils/helpers';

const EMPTY_POST = {
  type: 'blog',
  title: '',
  slug: '',
  excerpt: '',
  contentHtml: '',
  coverImage: '',
  coverImageAlt: '',
  category: '',
  tags: [],
  authorName: 'Haus of Stack Editorial',
  authorRole: 'Infrastructure & Hosting Analyst',
  status: 'draft',
  publishedAt: '',
  featured: false,
  showOnHome: true,
  markets: ['us', 'in'],
  seo: { title: '', description: '', ogImage: '', canonical: '', noindex: false },
  review: {
    providerName: '',
    rating: 4.5,
    pros: [],
    cons: [],
    verdict: '',
    affiliateSlug: '',
    ctaLabel: 'Visit host',
    plans: [],
  },
  faqs: [],
  relatedPosts: [],
};

export function AdminPostEditorPage() {
  const { id } = useParams();
  const isNew = !id || id === 'new';
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { notify } = useApp();

  const [form, setForm] = useState(EMPTY_POST);
  const [slugTouched, setSlugTouched] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [coverPickerOpen, setCoverPickerOpen] = useState(false);
  const [autosaveStatus, setAutosaveStatus] = useState('');

  const { data: categories } = useQuery({
    queryKey: ['admin', 'categories'],
    queryFn: async () => (await api.get('/admin/categories')).data.data,
  });

  const { data: tags } = useQuery({
    queryKey: ['admin', 'tags'],
    queryFn: async () => (await api.get('/admin/tags')).data.data,
  });

  const { data: allPosts } = useQuery({
    queryKey: ['admin', 'posts-selector'],
    queryFn: async () => (await api.get('/admin/posts?limit=100')).data.data,
  });

  useEffect(() => {
    if (!isNew) {
      api.get(`/admin/posts/${id}`).then((res) => {
        const p = res.data.data;
        setForm({
          ...EMPTY_POST,
          ...p,
          category: p.category || '',
          publishedAt: p.publishedAt ? p.publishedAt.slice(0, 16) : '',
          seo: { ...EMPTY_POST.seo, ...(p.seo || {}) },
          review: { ...EMPTY_POST.review, ...(p.review || {}) },
          faqs: p.faqs || [],
          relatedPosts: p.relatedPosts || [],
        });
        setSlugTouched(true);
        setDirty(false);
      });
    } else {
      try {
        const draft = localStorage.getItem('hos_post_autosave_new');
        if (draft) {
          setForm((prev) => ({ ...prev, ...JSON.parse(draft) }));
          setAutosaveStatus('Restored local draft');
        }
      } catch {
        // ignore
      }
    }
  }, [id, isNew]);

  // Warn on unsaved changes before closing/refreshing tab
  useEffect(() => {
    const handler = (e) => {
      if (!dirty) return;
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [dirty]);

  // Autosave draft locally every 3s when dirty
  useEffect(() => {
    if (!dirty) return;
    const key = isNew ? 'hos_post_autosave_new' : `hos_post_autosave_${id}`;
    const timer = setTimeout(() => {
      try {
        localStorage.setItem(key, JSON.stringify(form));
        setAutosaveStatus(`Draft autosaved at ${new Date().toLocaleTimeString()}`);
      } catch {
        // ignore
      }
    }, 2500);
    return () => clearTimeout(timer);
  }, [form, dirty, isNew, id]);

  const updateField = (key, value) => {
    setDirty(true);
    setForm((prev) => {
      const next = { ...prev, [key]: value };
      if (key === 'title' && !slugTouched) {
        next.slug = slugifyText(value);
      }
      return next;
    });
  };

  const handleSave = async (e) => {
    e?.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        category: form.category || null,
        publishedAt: form.publishedAt ? new Date(form.publishedAt).toISOString() : null,
        review: {
          ...form.review,
          rating: Number(form.review.rating || 4.5),
        },
      };

      let saved;
      if (isNew) {
        saved = (await api.post('/admin/posts', payload)).data.data;
        localStorage.removeItem('hos_post_autosave_new');
        notify('Post created!');
        setDirty(false);
        navigate(`/admin/posts/${saved._id}`, { replace: true });
      } else {
        saved = (await api.put(`/admin/posts/${id}`, payload)).data.data;
        localStorage.removeItem(`hos_post_autosave_${id}`);
        notify('Post updated!');
        setDirty(false);
      }
      queryClient.invalidateQueries({ queryKey: ['admin', 'posts'] });
    } catch (err) {
      notify(err?.response?.data?.message || 'Save failed', 'error');
    } finally {
      setSaving(false);
    }
  };

  const toggleMarket = (m) => {
    setDirty(true);
    setForm((prev) => {
      const exists = prev.markets.includes(m);
      const next = exists ? prev.markets.filter((x) => x !== m) : [...prev.markets, m];
      return { ...prev, markets: next.length ? next : [m] };
    });
  };

  const toggleTag = (tagId) => {
    setDirty(true);
    setForm((prev) => ({
      ...prev,
      tags: prev.tags.includes(tagId)
        ? prev.tags.filter((t) => t !== tagId)
        : [...prev.tags, tagId],
    }));
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              if (!dirty || window.confirm('Discard unsaved changes?')) {
                navigate('/admin/posts');
              }
            }}
          >
            <ArrowLeft className="w-4 h-4" /> Back
          </Button>
          <div>
            <h1 className="text-xl sm:text-2xl font-display font-bold">
              {isNew ? 'Create Post' : 'Edit Post'}
            </h1>
            {autosaveStatus && <p className="text-[11px] opacity-60">{autosaveStatus}</p>}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button type="button" variant="outline" size="sm" onClick={() => setPreviewOpen(true)}>
            <Eye className="w-4 h-4" /> Live Preview
          </Button>
          <Button type="submit" size="sm" disabled={saving}>
            <Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Save Post'}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Main Column */}
        <div className="lg:col-span-8 space-y-6">
          <div className="bg-white text-ink border border-line rounded-md p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <label className="block space-y-1 text-xs">
                <span className="font-semibold">Content Type</span>
                <select
                  value={form.type}
                  onChange={(e) => updateField('type', e.target.value)}
                  className="w-full px-3 py-2 border border-line rounded-sm text-sm bg-white"
                >
                  <option value="blog">Blog Article</option>
                  <option value="review">Hosting Review</option>
                  <option value="guide">Setup Guide</option>
                </select>
              </label>

              <label className="block space-y-1 text-xs sm:col-span-2">
                <span className="font-semibold">Slug</span>
                <input
                  type="text"
                  value={form.slug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    updateField('slug', slugifyText(e.target.value));
                  }}
                  placeholder="auto-generated-from-title"
                  className="w-full px-3 py-2 border border-line rounded-sm text-sm font-mono"
                />
              </label>
            </div>

            <label className="block space-y-1 text-xs">
              <span className="font-semibold">Title</span>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => updateField('title', e.target.value)}
                placeholder="Hostinger Review 2026..."
                className="w-full px-3.5 py-2.5 border border-line rounded-sm text-base font-semibold"
              />
            </label>

            <label className="block space-y-1 text-xs">
              <span className="font-semibold">Excerpt</span>
              <textarea
                rows={2}
                value={form.excerpt}
                onChange={(e) => updateField('excerpt', e.target.value)}
                placeholder="Concise summary for cards and meta descriptions..."
                className="w-full px-3 py-2 border border-line rounded-sm text-sm"
              />
            </label>

            <div className="space-y-1.5">
              <span className="block text-xs font-semibold">Article Body (Rich Text)</span>
              <RichTextEditor
                value={form.contentHtml}
                onChange={(html) => updateField('contentHtml', html)}
              />
            </div>
          </div>

          {/* Review Scorecard Section */}
          {form.type === 'review' && (
            <div className="bg-white text-ink border border-line rounded-md p-5 space-y-4">
              <h2 className="font-display font-bold text-lg">Review Scorecard &amp; Plans</h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <label className="block space-y-1 text-xs">
                  <span className="font-semibold">Provider Name</span>
                  <input
                    type="text"
                    value={form.review.providerName}
                    onChange={(e) =>
                      updateField('review', { ...form.review, providerName: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-line rounded-sm text-sm"
                  />
                </label>
                <label className="block space-y-1 text-xs">
                  <span className="font-semibold">Rating (0–5)</span>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max="5"
                    value={form.review.rating}
                    onChange={(e) =>
                      updateField('review', { ...form.review, rating: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 border border-line rounded-sm text-sm"
                  />
                </label>
                <label className="block space-y-1 text-xs">
                  <span className="font-semibold">Affiliate Slug (/go/...)</span>
                  <input
                    type="text"
                    value={form.review.affiliateSlug}
                    onChange={(e) =>
                      updateField('review', { ...form.review, affiliateSlug: e.target.value })
                    }
                    placeholder="hostinger"
                    className="w-full px-3 py-2 border border-line rounded-sm text-sm font-mono"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block space-y-1 text-xs">
                  <span className="font-semibold">Pros (one per line)</span>
                  <textarea
                    rows={4}
                    value={(form.review.pros || []).join('\n')}
                    onChange={(e) =>
                      updateField('review', {
                        ...form.review,
                        pros: e.target.value.split('\n').filter((l) => l.trim()),
                      })
                    }
                    className="w-full px-3 py-2 border border-line rounded-sm text-xs"
                  />
                </label>
                <label className="block space-y-1 text-xs">
                  <span className="font-semibold">Cons (one per line)</span>
                  <textarea
                    rows={4}
                    value={(form.review.cons || []).join('\n')}
                    onChange={(e) =>
                      updateField('review', {
                        ...form.review,
                        cons: e.target.value.split('\n').filter((l) => l.trim()),
                      })
                    }
                    className="w-full px-3 py-2 border border-line rounded-sm text-xs"
                  />
                </label>
              </div>

              <label className="block space-y-1 text-xs">
                <span className="font-semibold">Editorial Verdict</span>
                <textarea
                  rows={2}
                  value={form.review.verdict}
                  onChange={(e) =>
                    updateField('review', { ...form.review, verdict: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-line rounded-sm text-sm"
                />
              </label>

              {/* Review Plans Repeater */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold">Reviewed Plans Table</span>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      updateField('review', {
                        ...form.review,
                        plans: [
                          ...(form.review.plans || []),
                          { name: '', price: '', term: '/mo', specs: '', highlight: false },
                        ],
                      })
                    }
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Plan Row
                  </Button>
                </div>
                {(form.review.plans || []).map((pl, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                    <input
                      placeholder="Plan"
                      value={pl.name}
                      onChange={(e) => {
                        const next = [...form.review.plans];
                        next[idx] = { ...pl, name: e.target.value };
                        updateField('review', { ...form.review, plans: next });
                      }}
                      className="col-span-3 px-2 py-1.5 border border-line rounded-sm text-xs"
                    />
                    <input
                      placeholder="$3.99"
                      value={pl.price}
                      onChange={(e) => {
                        const next = [...form.review.plans];
                        next[idx] = { ...pl, price: e.target.value };
                        updateField('review', { ...form.review, plans: next });
                      }}
                      className="col-span-2 px-2 py-1.5 border border-line rounded-sm text-xs"
                    />
                    <input
                      placeholder="/mo (48m)"
                      value={pl.term}
                      onChange={(e) => {
                        const next = [...form.review.plans];
                        next[idx] = { ...pl, term: e.target.value };
                        updateField('review', { ...form.review, plans: next });
                      }}
                      className="col-span-2 px-2 py-1.5 border border-line rounded-sm text-xs"
                    />
                    <input
                      placeholder="Specs"
                      value={pl.specs}
                      onChange={(e) => {
                        const next = [...form.review.plans];
                        next[idx] = { ...pl, specs: e.target.value };
                        updateField('review', { ...form.review, plans: next });
                      }}
                      className="col-span-4 px-2 py-1.5 border border-line rounded-sm text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const next = form.review.plans.filter((_, i) => i !== idx);
                        updateField('review', { ...form.review, plans: next });
                      }}
                      className="col-span-1 text-red-600 p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* FAQs Repeater */}
          <div className="bg-white text-ink border border-line rounded-md p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-lg">Post FAQs (JSON-LD Schema)</h2>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() =>
                  updateField('faqs', [...(form.faqs || []), { question: '', answer: '' }])
                }
              >
                <Plus className="w-3.5 h-3.5" /> Add FAQ
              </Button>
            </div>
            {(form.faqs || []).map((faq, idx) => (
              <div key={idx} className="p-3 border border-line rounded-sm space-y-2 bg-ivory/40">
                <div className="flex gap-2">
                  <input
                    placeholder="Question"
                    value={faq.question}
                    onChange={(e) => {
                      const next = [...form.faqs];
                      next[idx] = { ...faq, question: e.target.value };
                      updateField('faqs', next);
                    }}
                    className="flex-1 px-2.5 py-1.5 border border-line rounded-sm text-xs bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => updateField('faqs', form.faqs.filter((_, i) => i !== idx))}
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
                    const next = [...form.faqs];
                    next[idx] = { ...faq, answer: e.target.value };
                    updateField('faqs', next);
                  }}
                  className="w-full px-2.5 py-1.5 border border-line rounded-sm text-xs bg-white"
                />
              </div>
            ))}
          </div>

          {/* SEO Overrides */}
          <div className="bg-white text-ink border border-line rounded-md p-5 space-y-3">
            <h2 className="font-display font-bold text-lg">SEO &amp; Open Graph Overrides</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <label className="block space-y-1">
                <span className="font-semibold">SEO Title</span>
                <input
                  type="text"
                  value={form.seo.title}
                  onChange={(e) => updateField('seo', { ...form.seo, title: e.target.value })}
                  className="w-full px-3 py-2 border border-line rounded-sm"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-semibold">Canonical URL</span>
                <input
                  type="text"
                  value={form.seo.canonical}
                  onChange={(e) => updateField('seo', { ...form.seo, canonical: e.target.value })}
                  className="w-full px-3 py-2 border border-line rounded-sm"
                />
              </label>
            </div>
            <label className="block space-y-1 text-xs">
              <span className="font-semibold">SEO Description</span>
              <textarea
                rows={2}
                value={form.seo.description}
                onChange={(e) => updateField('seo', { ...form.seo, description: e.target.value })}
                className="w-full px-3 py-2 border border-line rounded-sm"
              />
            </label>
            <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={form.seo.noindex}
                onChange={(e) => updateField('seo', { ...form.seo, noindex: e.target.checked })}
              />
              <span>Set noindex, nofollow for search engines</span>
            </label>
          </div>
        </div>

        {/* Sidebar Column */}
        <div className="lg:col-span-4 space-y-5">
          <div className="bg-white text-ink border border-line rounded-md p-5 space-y-4">
            <h2 className="font-display font-bold text-base">Publishing</h2>
            <label className="block space-y-1 text-xs">
              <span className="font-semibold">Status</span>
              <select
                value={form.status}
                onChange={(e) => updateField('status', e.target.value)}
                className="w-full px-3 py-2 border border-line rounded-sm bg-white"
              >
                <option value="draft">Draft</option>
                <option value="published">Published</option>
                <option value="scheduled">Scheduled</option>
              </select>
            </label>

            <label className="block space-y-1 text-xs">
              <span className="font-semibold">Publish Date / Schedule</span>
              <input
                type="datetime-local"
                value={form.publishedAt}
                onChange={(e) => updateField('publishedAt', e.target.value)}
                className="w-full px-3 py-2 border border-line rounded-sm"
              />
            </label>

            <div className="space-y-2 pt-1 text-xs">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.featured}
                  onChange={(e) => updateField('featured', e.target.checked)}
                />
                <span>Featured post</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.showOnHome}
                  onChange={(e) => updateField('showOnHome', e.target.checked)}
                />
                <span>Show on Home page</span>
              </label>
            </div>

            <div className="pt-2 border-t border-line space-y-1.5 text-xs">
              <span className="font-semibold block">Target Markets</span>
              <div className="flex gap-3">
                {['us', 'in'].map((m) => (
                  <label key={m} className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.markets.includes(m)}
                      onChange={() => toggleMarket(m)}
                    />
                    <span className="uppercase font-mono">{m}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          <div className="bg-white text-ink border border-line rounded-md p-5 space-y-3">
            <h2 className="font-display font-bold text-base">Cover Image</h2>
            {form.coverImage && (
              <img
                src={form.coverImage}
                alt={form.coverImageAlt || form.title}
                className="w-full h-36 object-cover rounded-sm border border-line"
              />
            )}
            <input
              type="text"
              value={form.coverImage}
              onChange={(e) => updateField('coverImage', e.target.value)}
              placeholder="Image URL or pick from Media..."
              className="w-full px-3 py-2 border border-line rounded-sm text-xs"
            />
            <input
              type="text"
              value={form.coverImageAlt}
              onChange={(e) => updateField('coverImageAlt', e.target.value)}
              placeholder="Alt text for accessibility/SEO"
              className="w-full px-3 py-2 border border-line rounded-sm text-xs"
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              block
              onClick={() => setCoverPickerOpen(true)}
            >
              <ImageIcon className="w-4 h-4" /> Pick or Upload Cover
            </Button>
          </div>

          <div className="bg-white text-ink border border-line rounded-md p-5 space-y-4">
            <h2 className="font-display font-bold text-base">Taxonomy &amp; Author</h2>
            <label className="block space-y-1 text-xs">
              <span className="font-semibold">Category</span>
              <select
                value={form.category}
                onChange={(e) => updateField('category', e.target.value)}
                className="w-full px-3 py-2 border border-line rounded-sm bg-white"
              >
                <option value="">Uncategorized</option>
                {(categories || []).map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>

            <div className="space-y-1.5 text-xs">
              <span className="font-semibold block">Tags</span>
              <div className="flex flex-wrap gap-1.5">
                {(tags || []).map((t) => {
                  const active = form.tags.includes(t._id);
                  return (
                    <button
                      key={t._id}
                      type="button"
                      onClick={() => toggleTag(t._id)}
                      className={`px-2.5 py-1 rounded-full text-[11px] border ${
                        active
                          ? 'bg-ink text-lime border-ink'
                          : 'bg-ivory text-ink border-line'
                      }`}
                    >
                      #{t.name}
                    </button>
                  );
                })}
              </div>
            </div>

            <label className="block space-y-1 text-xs">
              <span className="font-semibold">Author Name</span>
              <input
                type="text"
                value={form.authorName}
                onChange={(e) => updateField('authorName', e.target.value)}
                className="w-full px-3 py-2 border border-line rounded-sm"
              />
            </label>

            <div className="space-y-1.5 text-xs">
              <span className="font-semibold block">Related Posts</span>
              <div className="max-h-36 overflow-y-auto space-y-1 border border-line rounded-sm p-2">
                {(allPosts || [])
                  .filter((p) => p._id !== id)
                  .map((p) => (
                    <label key={p._id} className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.relatedPosts.includes(p._id)}
                        onChange={() => {
                          const exists = form.relatedPosts.includes(p._id);
                          updateField(
                            'relatedPosts',
                            exists
                              ? form.relatedPosts.filter((x) => x !== p._id)
                              : [...form.relatedPosts, p._id]
                          );
                        }}
                      />
                      <span className="truncate">{p.title}</span>
                    </label>
                  ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Cover Image Media Modal */}
      <MediaPickerModal
        open={coverPickerOpen}
        onClose={() => setCoverPickerOpen(false)}
        onSelect={(media) => {
          updateField('coverImage', media.webpUrl || media.url);
          if (media.altText) updateField('coverImageAlt', media.altText);
          setCoverPickerOpen(false);
        }}
      />

      {/* Live Preview Modal */}
      {previewOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="bg-ivory text-ink rounded-lg max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="px-5 py-3 bg-ink text-white flex items-center justify-between">
              <span className="text-xs font-mono text-lime">LIVE PREVIEW ({form.type.toUpperCase()})</span>
              <button type="button" onClick={() => setPreviewOpen(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-6 sm:p-10 space-y-6">
              <h1 className="text-3xl sm:text-4xl font-display font-bold">{form.title || 'Untitled post'}</h1>
              <p className="text-base text-[var(--grey)]">{form.excerpt}</p>
              {form.coverImage && (
                <img
                  src={form.coverImage}
                  alt={form.coverImageAlt || form.title}
                  className="w-full max-h-80 object-cover rounded-lg"
                />
              )}
              <div
                className="hos-prose"
                dangerouslySetInnerHTML={{ __html: form.contentHtml }}
              />
            </div>
          </div>
        </div>
      )}
    </form>
  );
}
