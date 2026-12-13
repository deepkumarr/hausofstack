import React, { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Send } from 'lucide-react';
import { api } from '../../api/client';
import { useApp } from '../../context/AppContext';
import { SeoHead } from '../../components/seo/SeoHead';
import { Breadcrumbs } from '../../components/ui/Breadcrumbs';
import { Button } from '../../components/ui/Button';
import { Skeleton } from '../../components/ui/Skeleton';

export function StaticPage({ forcedSlug = null }) {
  const { slug: paramSlug } = useParams();
  const slug = forcedSlug || paramSlug;
  const { notify } = useApp();

  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const { data: page, isLoading, isError } = useQuery({
    queryKey: ['page', slug],
    queryFn: async () => (await api.get(`/pages/${slug}`)).data.data,
  });

  const handleContact = async (e) => {
    e.preventDefault();
    setSending(true);
    try {
      const res = await api.post('/contact', form);
      notify(res.data.message || 'Message sent!');
      setSent(true);
      setForm({ name: '', email: '', subject: '', message: '' });
    } catch (err) {
      notify(err?.response?.data?.message || 'Failed to send message', 'error');
    } finally {
      setSending(false);
    }
  };

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 space-y-4">
        <Skeleton className="h-10 w-72" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (isError || !page) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="text-3xl font-display font-bold">Page not found</h1>
        <Button to="/">Back to Home</Button>
      </div>
    );
  }

  const canonical = forcedSlug ? `/${forcedSlug}` : `/p/${slug}`;

  return (
    <>
      <SeoHead
        title={page.seo?.title || `${page.title} — Haus of Stack`}
        description={page.seo?.description}
        canonicalPath={page.seo?.canonical || canonical}
        ogImage={page.seo?.ogImage}
        noindex={Boolean(page.seo?.noindex)}
        breadcrumbs={[{ label: 'Home', to: '/' }, { label: page.title }]}
      />

      <section className="bg-ink text-white border-b border-line-dark py-12">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          <Breadcrumbs dark items={[{ label: 'Home', to: '/' }, { label: page.title }]} />
          <h1 className="text-3xl sm:text-5xl font-display font-bold">{page.title}</h1>
        </div>
      </section>

      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
        <div
          className="hos-prose bg-white rounded-lg border border-line p-6 sm:p-10"
          dangerouslySetInnerHTML={{ __html: page.contentHtml || '' }}
        />

        {(page.pageType === 'contact' || slug === 'contact') && (
          <div className="bg-white rounded-lg border border-line p-6 sm:p-10 space-y-6">
            <div>
              <h2 className="text-2xl font-display font-bold text-ink">Send a message</h2>
              <p className="text-sm text-[var(--grey)] mt-1">
                Messages go straight to our editorial inbox.
              </p>
            </div>

            {sent ? (
              <div className="p-4 rounded-md bg-lime/25 border border-lime text-ink text-sm font-medium">
                Thanks for reaching out! We received your message and will respond shortly.
              </div>
            ) : (
              <form onSubmit={handleContact} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="block space-y-1.5 text-sm">
                    <span className="font-medium text-ink">Name</span>
                    <input
                      type="text"
                      required
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-sm border border-line bg-ivory/40 focus:border-ink focus:outline-none"
                    />
                  </label>
                  <label className="block space-y-1.5 text-sm">
                    <span className="font-medium text-ink">Email</span>
                    <input
                      type="email"
                      required
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-sm border border-line bg-ivory/40 focus:border-ink focus:outline-none"
                    />
                  </label>
                </div>

                <label className="block space-y-1.5 text-sm">
                  <span className="font-medium text-ink">Subject</span>
                  <input
                    type="text"
                    required
                    value={form.subject}
                    onChange={(e) => setForm({ ...form, subject: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-sm border border-line bg-ivory/40 focus:border-ink focus:outline-none"
                  />
                </label>

                <label className="block space-y-1.5 text-sm">
                  <span className="font-medium text-ink">Message</span>
                  <textarea
                    required
                    rows={5}
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-sm border border-line bg-ivory/40 focus:border-ink focus:outline-none"
                  />
                </label>

                <Button type="submit" disabled={sending}>
                  <Send className="w-4 h-4" />
                  {sending ? 'Sending...' : 'Send Message'}
                </Button>
              </form>
            )}
          </div>
        )}
      </section>
    </>
  );
}
