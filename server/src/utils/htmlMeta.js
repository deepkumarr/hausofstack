import Post from '../models/Post.js';
import Page from '../models/Page.js';
import SiteSettings from '../models/SiteSettings.js';
import { env } from '../config/env.js';
import { escapeHtml } from './sanitize.js';

export async function injectMetaIntoHtml(templateHtml, reqPath) {
  const settings = await SiteSettings.findOne({ key: 'default' }).lean();
  const siteName = settings?.siteName || 'Haus of Stack';
  let title = settings?.defaultSeoTitle || 'Haus of Stack — Find the Right Web Hosting for Your Website';
  let description =
    settings?.defaultSeoDescription ||
    'Independent hosting reviews, plan breakdowns and practical setup guides to help you choose the right web hosting, starting with Hostinger.';
  let ogImage = settings?.defaultOgImage || '';
  let canonical = `${env.siteUrl}${reqPath === '/' ? '' : reqPath}`;
  let noindex = false;
  let ogType = 'website';

  const cleanPath = (reqPath || '/').split('?')[0].replace(/\/+$/, '') || '/';
  const postMatch = cleanPath.match(/^\/(blog|reviews|guides)\/([^/]+)$/);

  if (postMatch) {
    const [, section, slug] = postMatch;
    const post = await Post.findOne({
      slug,
      isDeleted: false,
      $or: [{ status: 'published' }, { status: 'scheduled', publishedAt: { $lte: new Date() } }],
    }).lean();

    if (post) {
      title = post.seo?.title || `${post.title} — ${siteName}`;
      description = post.seo?.description || post.excerpt || description;
      ogImage = post.seo?.ogImage || post.coverImage || ogImage;
      canonical = post.seo?.canonical || `${env.siteUrl}/${section}/${post.slug}`;
      noindex = Boolean(post.seo?.noindex);
      ogType = 'article';
    }
  } else {
    const pageSlug =
      cleanPath === '/about' ||
      cleanPath === '/contact' ||
      cleanPath === '/privacy-policy' ||
      cleanPath === '/terms' ||
      cleanPath === '/affiliate-disclosure'
        ? cleanPath.slice(1)
        : cleanPath.startsWith('/p/')
          ? cleanPath.slice(3)
          : null;

    if (pageSlug) {
      const page = await Page.findOne({ slug: pageSlug, status: 'published' }).lean();
      if (page) {
        title = page.seo?.title || `${page.title} — ${siteName}`;
        description = page.seo?.description || description;
        ogImage = page.seo?.ogImage || ogImage;
        canonical = page.seo?.canonical || `${env.siteUrl}${cleanPath}`;
        noindex = Boolean(page.seo?.noindex);
      }
    }
  }

  const absOgImage =
    ogImage && ogImage.startsWith('/') ? `${env.siteUrl}${ogImage}` : ogImage || '';

  const headTags = [
    `<title>${escapeHtml(title)}</title>`,
    `<meta name="description" content="${escapeHtml(description)}" />`,
    `<meta name="robots" content="${noindex ? 'noindex,nofollow' : 'index,follow'}" />`,
    `<link rel="canonical" href="${escapeHtml(canonical)}" />`,
    `<meta property="og:type" content="${ogType}" />`,
    `<meta property="og:site_name" content="${escapeHtml(siteName)}" />`,
    `<meta property="og:title" content="${escapeHtml(title)}" />`,
    `<meta property="og:description" content="${escapeHtml(description)}" />`,
    `<meta property="og:url" content="${escapeHtml(canonical)}" />`,
    absOgImage ? `<meta property="og:image" content="${escapeHtml(absOgImage)}" />` : '',
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${escapeHtml(title)}" />`,
    `<meta name="twitter:description" content="${escapeHtml(description)}" />`,
    absOgImage ? `<meta name="twitter:image" content="${escapeHtml(absOgImage)}" />` : '',
  ]
    .filter(Boolean)
    .join('\n    ');

  return templateHtml
    .replace(/<title>[\s\S]*?<\/title>/i, '')
    .replace('</head>', `    ${headTags}\n  </head>`);
}
