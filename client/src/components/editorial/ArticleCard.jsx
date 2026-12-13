import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Clock, Star } from 'lucide-react';
import { Chip } from '../ui/Chip';
import { formatDate, getPostPath } from '../../utils/helpers';

export function ArticleCard({ post, variant = 'default' }) {
  if (!post) return null;
  const href = getPostPath(post);
  const typeLabel =
    post.type === 'review' ? 'Review' : post.type === 'guide' ? 'Setup Guide' : 'Article';

  if (variant === 'feature') {
    return (
      <article className="group bg-white rounded-lg border border-line overflow-hidden grid grid-cols-1 lg:grid-cols-12 transition-shadow duration-300 hover:shadow-xl">
        <Link
          to={href}
          className="lg:col-span-7 relative overflow-hidden bg-ink aspect-[16/10] lg:aspect-auto block"
        >
          {post.coverImage ? (
            <img
              src={post.coverImage}
              alt={post.coverImageAlt || post.title}
              width={post.coverImageWidth || 1200}
              height={post.coverImageHeight || 675}
              loading="lazy"
              className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
            />
          ) : (
            <div className="w-full h-full min-h-[260px] bg-ink flex items-center justify-center text-lime font-display text-2xl">
              {post.title.slice(0, 2).toUpperCase()}
            </div>
          )}
          <div className="absolute top-4 left-4 flex items-center gap-2">
            <span className="px-3 py-1 rounded-full text-xs font-semibold bg-lime text-ink">
              Featured {typeLabel}
            </span>
            {post.type === 'review' && post.review?.rating ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-ink text-white">
                <Star className="w-3.5 h-3.5 fill-lime text-lime" />
                {post.review.rating.toFixed(1)}/5
              </span>
            ) : null}
          </div>
        </Link>

        <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between gap-5">
          <div className="space-y-3.5">
            <div className="flex flex-wrap items-center gap-2">
              {post.category && (
                <Chip
                  label={post.category.name}
                  color={post.category.color}
                  variant="violet"
                  to={`/blog?category=${post.category.slug}`}
                />
              )}
              <span className="text-xs text-[var(--grey)] inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" />
                {post.readingTime || 4} min read
              </span>
            </div>

            <Link to={href} className="block">
              <h3 className="text-2xl sm:text-3xl font-display font-bold text-ink group-hover:text-violet transition-colors leading-tight">
                {post.title}
              </h3>
            </Link>

            <p className="text-sm sm:text-base text-[var(--grey)] leading-relaxed line-clamp-3">
              {post.excerpt}
            </p>
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-line">
            <div className="text-xs text-[var(--grey)]">
              <span className="font-medium text-ink">{post.authorName}</span>
              {post.publishedAt && <span> · {formatDate(post.publishedAt)}</span>}
            </div>
            <Link
              to={href}
              className="inline-flex items-center gap-1 text-sm font-semibold text-ink group-hover:text-violet transition-colors"
            >
              Read full breakdown
              <ArrowUpRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </article>
    );
  }

  if (variant === 'compact') {
    return (
      <article className="group flex items-start gap-4 p-3.5 rounded-md bg-white border border-line hover:border-ink transition-colors">
        {post.coverImage && (
          <Link to={href} className="w-20 h-20 rounded-sm overflow-hidden shrink-0 bg-ink">
            <img
              src={post.coverImage}
              alt={post.coverImageAlt || post.title}
              width={160}
              height={160}
              loading="lazy"
              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            />
          </Link>
        )}
        <div className="min-w-0 flex-1 space-y-1">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-violet">
            {typeLabel}
          </span>
          <Link to={href} className="block">
            <h4 className="font-display font-semibold text-sm text-ink group-hover:text-violet line-clamp-2 leading-snug">
              {post.title}
            </h4>
          </Link>
          <p className="text-xs text-[var(--grey)]">{post.readingTime || 4} min read</p>
        </div>
      </article>
    );
  }

  return (
    <article className="group bg-white rounded-md border border-line overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg">
      <Link to={href} className="relative aspect-[16/10] overflow-hidden bg-ink block">
        {post.coverImage ? (
          <img
            src={post.coverImage}
            alt={post.coverImageAlt || post.title}
            width={post.coverImageWidth || 800}
            height={post.coverImageHeight || 500}
            loading="lazy"
            className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          />
        ) : (
          <div className="w-full h-full bg-ink flex items-center justify-center text-lime font-display text-xl">
            {post.title.slice(0, 2).toUpperCase()}
          </div>
        )}
        <div className="absolute top-3 left-3 flex items-center gap-1.5">
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-ink/85 text-white backdrop-blur-sm">
            {typeLabel}
          </span>
          {post.type === 'review' && post.review?.rating ? (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-lime text-ink">
              <Star className="w-3 h-3 fill-ink" />
              {post.review.rating.toFixed(1)}
            </span>
          ) : null}
        </div>
      </Link>

      <div className="p-5 flex flex-col flex-1 justify-between gap-4">
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2 text-xs text-[var(--grey)]">
            {post.category ? (
              <span className="font-medium text-violet">{post.category.name}</span>
            ) : (
              <span>Editorial</span>
            )}
            <span>{post.readingTime || 4} min read</span>
          </div>
          <Link to={href} className="block">
            <h3 className="text-lg font-display font-bold text-ink group-hover:text-violet transition-colors leading-snug line-clamp-2">
              {post.title}
            </h3>
          </Link>
          <p className="text-sm text-[var(--grey)] line-clamp-2 leading-relaxed">{post.excerpt}</p>
        </div>

        <div className="flex items-center justify-between pt-3 border-t border-line/70 text-xs text-[var(--grey)]">
          <span>{formatDate(post.publishedAt)}</span>
          <Link
            to={href}
            className="font-semibold text-ink group-hover:text-violet inline-flex items-center gap-1"
          >
            Read more <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}
