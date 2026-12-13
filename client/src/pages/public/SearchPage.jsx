import React from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../api/client';
import { useApp } from '../../context/AppContext';
import { SeoHead } from '../../components/seo/SeoHead';
import { Breadcrumbs } from '../../components/ui/Breadcrumbs';
import { SearchBar } from '../../components/layout/SearchBar';
import { ArticleCard } from '../../components/editorial/ArticleCard';
import { CardGridSkeleton } from '../../components/ui/Skeleton';

export function SearchPage() {
  const { market } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();
  const q = searchParams.get('q') || '';

  const { data, isLoading } = useQuery({
    queryKey: ['search', q, market],
    queryFn: async () => {
      const res = await api.get(`/posts?q=${encodeURIComponent(q)}&market=${market}&limit=24`);
      return res.data.data;
    },
    enabled: Boolean(q.trim()),
  });

  const results = data || [];

  return (
    <>
      <SeoHead
        title={q ? `Search: ${q} — Haus of Stack` : 'Search Hosting Reviews & Guides — Haus of Stack'}
        description="Search independent hosting benchmarks, reviews, setup guides, and pricing breakdowns."
        canonicalPath="/search"
        includeSearchAction
        noindex
        breadcrumbs={[{ label: 'Home', to: '/' }, { label: 'Search' }]}
      />

      <section className="bg-ink text-white border-b border-line-dark py-12">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
          <Breadcrumbs dark items={[{ label: 'Home', to: '/' }, { label: 'Search' }]} />
          <h1 className="text-3xl sm:text-4xl font-display font-bold">
            Search Haus of Stack
          </h1>
          <SearchBar
            initialValue={q}
            onSubmit={(val) => setSearchParams(val ? { q: val } : {})}
          />
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
        {!q.trim() ? (
          <p className="text-[var(--grey)] text-sm">
            Enter a keyword like <strong>Hostinger</strong>, <strong>LiteSpeed</strong>, or{' '}
            <strong>Cloudways</strong> above.
          </p>
        ) : isLoading ? (
          <CardGridSkeleton count={3} />
        ) : results.length === 0 ? (
          <div className="bg-white rounded-lg border border-line p-10 text-center space-y-2">
            <h2 className="text-xl font-display font-bold">No results for “{q}”</h2>
            <p className="text-sm text-[var(--grey)]">
              Try a broader term or browse our Hosting Reviews and Setup Guides.
            </p>
          </div>
        ) : (
          <>
            <p className="text-sm text-[var(--grey)]">
              Found <strong>{results.length}</strong> result(s) for “{q}”
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {results.map((post) => (
                <ArticleCard key={post._id} post={post} />
              ))}
            </div>
          </>
        )}
      </section>
    </>
  );
}
