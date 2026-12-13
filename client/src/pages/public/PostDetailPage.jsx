import React, { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Calendar,
  Check,
  Clock,
  ExternalLink,
  Share2,
  Star,
  X,
} from 'lucide-react';
import { api } from '../../api/client';
import { useApp } from '../../context/AppContext';
import { SeoHead } from '../../components/seo/SeoHead';
import { Breadcrumbs } from '../../components/ui/Breadcrumbs';
import { Chip } from '../../components/ui/Chip';
import { Button } from '../../components/ui/Button';
import { Skeleton } from '../../components/ui/Skeleton';
import { DisclosureNote } from '../../components/editorial/DisclosureNote';
import { ArticleCard } from '../../components/editorial/ArticleCard';
import {
  buildAffiliateUrl,
  extractTocAndInjectIds,
  formatDate,
  getPostPath,
} from '../../utils/helpers';

export function PostDetailPage() {
  const { slug } = useParams();
  const { market, notify } = useApp();

  const { data: post, isLoading, isError } = useQuery({
    queryKey: ['post', slug],
    queryFn: async () => {
      const res = await api.get(`/posts/${slug}`);
      return res.data.data;
    },
  });

  const { processedHtml, headings } = useMemo(
    () => extractTocAndInjectIds(post?.contentHtml || ''),
    [post?.contentHtml]
  );

  if (isLoading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-12 space-y-6">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-14 w-full" />
        <Skeleton className="h-80 w-full" />
      </div>
    );
  }

  if (isError || !post) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="text-3xl font-display font-bold">Article not found</h1>
        <p className="text-sm text-[var(--grey)]">
          This guide or review may have been moved or unpublished.
        </p>
        <Button to="/blog">Browse all articles</Button>
      </div>
    );
  }

  const sectionLabel =
    post.type === 'review' ? 'Reviews' : post.type === 'guide' ? 'Guides' : 'Blog';
  const sectionPath =
    post.type === 'review' ? '/reviews' : post.type === 'guide' ? '/guides' : '/blog';
  const postPath = getPostPath(post);

  const shareUrl = `${window.location.origin}${postPath}`;
  const copyShare = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      notify('Article link copied to clipboard');
    } catch {
      notify('Unable to copy link', 'error');
    }
  };

  const reviewAffHref = post.review?.affiliateSlug
    ? buildAffiliateUrl(post.review.affiliateSlug, {
        market,
        placement: 'review-box',
        offer: post.review.providerName || post.title,
        path: postPath,
      })
    : null;

  return (
    <>
      <SeoHead
        title={post.seo?.title || `${post.title} — Haus of Stack`}
        description={post.seo?.description || post.excerpt}
        canonicalPath={post.seo?.canonical || postPath}
        ogImage={post.seo?.ogImage || post.coverImage}
        noindex={Boolean(post.seo?.noindex)}
        type="article"
        article={post}
        faqs={post.faqs || []}
        breadcrumbs={[
          { label: 'Home', to: '/' },
          { label: sectionLabel, to: sectionPath },
          { label: post.title },
        ]}
      />

      <article>
        <header className="bg-ink text-white border-b border-line-dark py-12 sm:py-16">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
            <Breadcrumbs
              dark
              items={[
                { label: 'Home', to: '/' },
                { label: sectionLabel, to: sectionPath },
                { label: post.title },
              ]}
            />

            <div className="flex flex-wrap items-center gap-2">
              {post.category && (
                <Chip
                  label={post.category.name}
                  color={post.category.color}
                  variant="lime"
                  to={`/blog?category=${post.category.slug}`}
                />
              )}
              {post.type === 'review' && post.review?.rating ? (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold bg-white/10 text-lime">
                  <Star className="w-3.5 h-3.5 fill-lime" />
                  {post.review.rating.toFixed(1)} / 5.0
                </span>
              ) : null}
              <span className="inline-flex items-center gap-1 text-xs text-white/70">
                <Clock className="w-3.5 h-3.5" />
                {post.readingTime || 4} min read
              </span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-display font-bold leading-tight">
              {post.title}
            </h1>

            <p className="text-base sm:text-lg text-white/80 max-w-3xl leading-relaxed">
              {post.excerpt}
            </p>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-line-dark text-xs text-white/70">
              <div className="flex flex-wrap items-center gap-4">
                <span>
                  By <strong className="text-white">{post.authorName}</strong> ({post.authorRole})
                </span>
                {post.publishedAt && (
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" />
                    Published {formatDate(post.publishedAt)}
                  </span>
                )}
                {post.lastUpdatedAt && (
                  <span>Last updated {formatDate(post.lastUpdatedAt)}</span>
                )}
              </div>

              <button
                type="button"
                onClick={copyShare}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-white/10 hover:bg-white/20 text-white transition-colors"
              >
                <Share2 className="w-3.5 h-3.5" /> Share
              </button>
            </div>
          </div>
        </header>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-8 space-y-8 min-w-0">
            {post.coverImage && (
              <figure className="rounded-lg overflow-hidden border border-line bg-ink">
                <img
                  src={post.coverImage}
                  alt={post.coverImageAlt || post.title}
                  width={post.coverImageWidth || 1200}
                  height={post.coverImageHeight || 675}
                  className="w-full h-auto object-cover max-h-[460px]"
                />
              </figure>
            )}

            <DisclosureNote boxed />

            {post.type === 'review' && (post.review?.verdict || post.review?.pros?.length > 0) && (
              <section
                aria-label="Review summary"
                className="rounded-lg bg-white border border-ink p-6 space-y-6 shadow-sm"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-line">
                  <div>
                    <span className="text-xs font-mono uppercase tracking-wider text-violet font-semibold">
                      Editorial Scorecard
                    </span>
                    <h2 className="text-2xl font-display font-bold text-ink mt-1">
                      {post.review.providerName || post.title}
                    </h2>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="px-4 py-2 rounded-md bg-ink text-white text-center">
                      <span className="text-2xl font-display font-bold text-lime">
                        {(post.review.rating || 4.5).toFixed(1)}
                      </span>
                      <span className="text-xs text-white/60 block">/ 5.0</span>
                    </div>
                    {reviewAffHref && (
                      <Button
                        href={reviewAffHref}
                        target="_blank"
                        rel="sponsored noopener noreferrer"
                        data-affiliate={post.review.affiliateSlug}
                        data-placement="review-scorecard"
                      >
                        {post.review.ctaLabel || 'Visit site'}
                        <ExternalLink className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                </div>

                {post.review.verdict && (
                  <p className="text-sm text-[#2c2c29] leading-relaxed">
                    <strong>Verdict:</strong> {post.review.verdict}
                  </p>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  {post.review.pros?.length > 0 && (
                    <div className="rounded-md bg-emerald-50/70 border border-emerald-200 p-4 space-y-2">
                      <h3 className="text-sm font-display font-bold text-emerald-950">Pros</h3>
                      <ul className="space-y-1.5 text-xs text-emerald-950">
                        {post.review.pros.map((pro, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <Check className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                            <span>{pro}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {post.review.cons?.length > 0 && (
                    <div className="rounded-md bg-rose-50/70 border border-rose-200 p-4 space-y-2">
                      <h3 className="text-sm font-display font-bold text-rose-950">Cons</h3>
                      <ul className="space-y-1.5 text-xs text-rose-950">
                        {post.review.cons.map((con, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <X className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" />
                            <span>{con}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                {post.review.plans?.length > 0 && (
                  <div className="overflow-x-auto border border-line rounded-md">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead className="bg-ivory">
                        <tr>
                          <th className="p-3 font-semibold">Plan</th>
                          <th className="p-3 font-semibold">Price</th>
                          <th className="p-3 font-semibold">Key Specs</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-line">
                        {post.review.plans.map((pl, idx) => (
                          <tr key={idx} className={pl.highlight ? 'bg-lime/15 font-medium' : ''}>
                            <td className="p-3">{pl.name}</td>
                            <td className="p-3">
                              {pl.price} {pl.term}
                            </td>
                            <td className="p-3">{pl.specs}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            )}

            <div
              className="hos-prose"
              dangerouslySetInnerHTML={{ __html: processedHtml }}
            />

            {post.faqs?.length > 0 && (
              <section className="pt-6 border-t border-line space-y-4">
                <h2 className="text-2xl font-display font-bold text-ink">
                  Frequently asked questions
                </h2>
                <div className="space-y-3">
                  {post.faqs.map((faq, idx) => (
                    <div key={idx} className="bg-white rounded-md border border-line p-4 space-y-1.5">
                      <h3 className="font-display font-semibold text-base text-ink">
                        {faq.question}
                      </h3>
                      <p className="text-sm text-[var(--grey)] leading-relaxed">{faq.answer}</p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {post.tags?.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 pt-6 border-t border-line">
                <span className="text-xs font-semibold text-[var(--grey)] mr-1">Tags:</span>
                {post.tags.map((t) => (
                  <Chip key={t._id} label={`#${t.name}`} to={`/blog?tag=${t.slug}`} />
                ))}
              </div>
            )}
          </div>

          <aside className="lg:col-span-4 space-y-6">
            {headings.length > 0 && (
              <div className="sticky top-24 space-y-6">
                <div className="bg-white rounded-lg border border-line p-5 space-y-3">
                  <p className="text-xs font-mono font-semibold uppercase tracking-wider text-violet">
                    Table of Contents
                  </p>
                  <nav aria-label="Article sections" className="space-y-2">
                    {headings.map((h) => (
                      <a
                        key={h.id}
                        href={`#${h.id}`}
                        className={`block text-sm hover:text-violet transition-colors ${
                          h.level === 3 ? 'pl-4 text-[var(--grey)] text-xs' : 'font-medium text-ink'
                        }`}
                      >
                        {h.text}
                      </a>
                    ))}
                  </nav>
                </div>

                {reviewAffHref && (
                  <div className="bg-ink text-white rounded-lg border border-line-dark p-5 space-y-3">
                    <span className="text-[11px] font-mono text-lime uppercase">Verified Offer</span>
                    <h3 className="font-display font-bold text-lg">
                      Ready to launch on {post.review.providerName}?
                    </h3>
                    <Button
                      href={reviewAffHref}
                      target="_blank"
                      rel="sponsored noopener noreferrer"
                      data-affiliate={post.review.affiliateSlug}
                      data-placement="article-sidebar"
                      block
                    >
                      {post.review.ctaLabel || 'Check current deal'}
                      <ExternalLink className="w-4 h-4" />
                    </Button>
                  </div>
                )}
              </div>
            )}
          </aside>
        </div>

        {post.relatedPosts?.length > 0 && (
          <section className="bg-white border-t border-line py-12">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
              <h2 className="text-2xl font-display font-bold text-ink">Related reading</h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {post.relatedPosts.map((rp) => (
                  <ArticleCard key={rp._id} post={rp} />
                ))}
              </div>
            </div>
          </section>
        )}
      </article>
    </>
  );
}
