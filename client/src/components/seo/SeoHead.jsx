import React from 'react';
import { Helmet } from 'react-helmet-async';
import { useApp } from '../../context/AppContext';

export function SeoHead({
  title,
  description,
  canonicalPath = '/',
  ogImage,
  noindex = false,
  type = 'website',
  article = null,
  faqs = [],
  breadcrumbs = [],
  includeSearchAction = false,
}) {
  const { settings } = useApp();
  const siteUrl = (import.meta.env.VITE_SITE_URL || window.location.origin).replace(/\/+$/, '');
  const siteName = settings?.siteName || 'Haus of Stack';
  const finalTitle = title || settings?.defaultSeoTitle || siteName;
  const finalDesc =
    description ||
    settings?.defaultSeoDescription ||
    'Independent hosting reviews, plan breakdowns and practical setup guides.';
  const finalCanonical = canonicalPath.startsWith('http')
    ? canonicalPath
    : `${siteUrl}${canonicalPath.startsWith('/') ? canonicalPath : `/${canonicalPath}`}`;
  const rawImg = ogImage || settings?.defaultOgImage || '';
  const finalImg = rawImg.startsWith('/') ? `${siteUrl}${rawImg}` : rawImg;

  const schemas = [];

  if (includeSearchAction) {
    schemas.push({
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: siteName,
      url: siteUrl,
    });
    schemas.push({
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: siteName,
      url: siteUrl,
      potentialAction: {
        '@type': 'SearchAction',
        target: `${siteUrl}/search?q={search_term_string}`,
        'query-input': 'required name=search_term_string',
      },
    });
  }

  if (breadcrumbs.length > 0) {
    schemas.push({
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: breadcrumbs.map((b, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        name: b.label,
        item: b.to ? `${siteUrl}${b.to}` : finalCanonical,
      })),
    });
  }

  if (article) {
    if (article.type === 'review' && article.review?.rating) {
      schemas.push({
        '@context': 'https://schema.org',
        '@type': 'Review',
        name: article.title,
        reviewBody: article.review.verdict || article.excerpt,
        datePublished: article.publishedAt,
        dateModified: article.lastUpdatedAt || article.updatedAt,
        author: { '@type': 'Person', name: article.authorName || siteName },
        itemReviewed: {
          '@type': 'Service',
          name: article.review.providerName || article.title,
        },
        reviewRating: {
          '@type': 'Rating',
          ratingValue: article.review.rating,
          bestRating: 5,
          worstRating: 1,
        },
      });
    } else {
      schemas.push({
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: article.title,
        description: finalDesc,
        image: finalImg || undefined,
        datePublished: article.publishedAt,
        dateModified: article.lastUpdatedAt || article.updatedAt,
        author: { '@type': 'Person', name: article.authorName || siteName },
        publisher: { '@type': 'Organization', name: siteName },
        mainEntityOfPage: finalCanonical,
      });
    }
  }

  if (faqs && faqs.length > 0) {
    schemas.push({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faqs.map((f) => ({
        '@type': 'Question',
        name: f.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: f.answer,
        },
      })),
    });
  }

  return (
    <Helmet>
      <title>{finalTitle}</title>
      <meta name="description" content={finalDesc} />
      <meta name="robots" content={noindex ? 'noindex,nofollow' : 'index,follow'} />
      <link rel="canonical" href={finalCanonical} />
      <meta property="og:type" content={type} />
      <meta property="og:site_name" content={siteName} />
      <meta property="og:title" content={finalTitle} />
      <meta property="og:description" content={finalDesc} />
      <meta property="og:url" content={finalCanonical} />
      {finalImg && <meta property="og:image" content={finalImg} />}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={finalTitle} />
      <meta name="twitter:description" content={finalDesc} />
      {finalImg && <meta name="twitter:image" content={finalImg} />}
      {schemas.map((schema, i) => (
        <script key={i} type="application/ld+json">
          {JSON.stringify(schema)}
        </script>
      ))}
    </Helmet>
  );
}
