import React from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../api/client';
import { useApp } from '../../context/AppContext';
import { SeoHead } from '../../components/seo/SeoHead';
import { Breadcrumbs } from '../../components/ui/Breadcrumbs';
import { SearchBar } from '../../components/layout/SearchBar';
import { ArticleCard } from '../../components/editorial/ArticleCard';
import { Pagination } from '../../components/ui/Pagination';
import { CardGridSkeleton } from '../../components/ui/Skeleton';

const TYPE_META = {
  all: {
    title: 'All Hosting Articles & Breakdowns',
    desc: 'Independent web hosting reviews, renewal pricing audits, and practical setup guides.',
    path: '/blog',
  },
  review: {
    title: 'Independent Web Hosting Reviews',
    desc: 'Hands-on 90-day TTFB benchmarks, pros & cons, and real renewal pricing reviews.',
    path: '/reviews',
  },
  guide: {
    title: 'Practical Hosting & WordPress Setup Guides',
    desc: 'Step-by-step tutorials for LiteSpeed Cache, DNS, SSL, and zero-downtime migrations.',
    path: '/guides',
  },
};

export function PostsListPage({ fixedType = null }) {
  const { market } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();

  const page = Math.max(1, Number(searchParams.get('page') || 1));
  const category = searchParams.get('category') || '';
  const tag = searchParams.get('tag') || '';
  const sort = searchParams.get('sort') || 'newest';
  const q = searchParams.get('q') || '';

  const meta = TYPE_META[fixedType || 'all'];

  const { data: categoriesData } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => (await api.get('/categories')).data.data,
  });

  const { data: tagsData } = useQuery({
    queryKey: ['tags'],
    queryFn: async () => (await api.get('/tags')).data.data,
  });

  const { data: postsRes, isLoading } = useQuery({
    queryKey: ['posts', { fixedType, page, category, tag, sort, q, market }],
    queryFn: async () => {
      const params = new URLSearchParams({ page: String(page), limit: '12', sort, market });
      if (fixedType) params.set('type', fixedType);
      if (category) params.set('category', category);
      if (tag) params.set('tag', tag);
      if (q) params.set('q', q);
      const res = await api.get(`/posts?${params.toString()}`);
      return res.data;
    },
  });

  const posts = postsRes?.data || [];
  const pagination = postsRes?.pagination || { page: 1, totalPages: 1 };

  const updateFilter = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    next.set('page', '1');
    setSearchParams(next);
  };

  return (
    <>
      <SeoHead
        title={`${meta.title} — Haus of Stack`}
        description={meta.desc}
        canonicalPath={meta.path}
        breadcrumbs={[{ label: 'Home', to: '/' }, { label: meta.title }]}
      />

      <section className="bg-ink text-white border-b border-line-dark py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          <Breadcrumbs dark items={[{ label: 'Home', to: '/' }, { label: meta.title }]} />
          <h1 className="text-3xl sm:text-5xl font-display font-bold">{meta.title}</h1>
          <p className="text-white/75 max-w-2xl text-sm sm:text-base">{meta.desc}</p>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        <div className="bg-white rounded-lg border border-line p-4 sm:p-5 flex flex-col lg:flex-row gap-4 lg:items-center lg:justify-between">
          <SearchBar
            initialValue={q}
            onSubmit={(val) => updateFilter('q', val)}
            className="w-full lg:max-w-sm"
          />

          <div className="flex flex-wrap items-center gap-3">
            <select
              aria-label="Filter by category"
              value={category}
              onChange={(e) => updateFilter('category', e.target.value)}
              className="px-3 py-2 text-sm bg-ivory border border-line rounded-sm text-ink"
            >
              <option value="">All categories</option>
              {(categoriesData || []).map((c) => (
                <option key={c._id} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by tag"
              value={tag}
              onChange={(e) => updateFilter('tag', e.target.value)}
              className="px-3 py-2 text-sm bg-ivory border border-line rounded-sm text-ink"
            >
              <option value="">All tags</option>
              {(tagsData || []).map((t) => (
                <option key={t._id} value={t.slug}>
                  #{t.name}
                </option>
              ))}
            </select>

            <select
              aria-label="Sort posts"
              value={sort}
              onChange={(e) => updateFilter('sort', e.target.value)}
              className="px-3 py-2 text-sm bg-ivory border border-line rounded-sm text-ink"
            >
              <option value="newest">Newest first</option>
              <option value="popular">Most popular</option>
            </select>
          </div>
        </div>

        {isLoading ? (
          <CardGridSkeleton count={6} />
        ) : posts.length === 0 ? (
          <div className="bg-white border border-line rounded-lg p-12 text-center space-y-3">
            <h2 className="text-xl font-display font-bold text-ink">No matching articles found</h2>
            <p className="text-sm text-[var(--grey)]">
              Try clearing your search query or switching category filters.
            </p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {posts.map((post) => (
                <ArticleCard key={post._id} post={post} />
              ))}
            </div>
            <Pagination
              page={pagination.page}
              totalPages={pagination.totalPages}
              onPageChange={(nextPage) => {
                const next = new URLSearchParams(searchParams);
                next.set('page', String(nextPage));
                setSearchParams(next);
              }}
            />
          </>
        )}
      </section>
    </>
  );
}
