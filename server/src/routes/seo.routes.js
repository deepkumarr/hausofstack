import crypto from 'crypto';
import express from 'express';
import AffiliateLink from '../models/AffiliateLink.js';
import ClickLog from '../models/ClickLog.js';
import Post from '../models/Post.js';
import Page from '../models/Page.js';
import Category from '../models/Category.js';
import SiteSettings from '../models/SiteSettings.js';
import { affiliateRateLimiter } from '../middleware/rateLimiters.js';
import { env } from '../config/env.js';

const router = express.Router();

function anonymizeIp(ip = '') {
  return crypto
    .createHash('sha256')
    .update(`${ip}:${env.ipHashSalt}`)
    .digest('hex')
    .slice(0, 24);
}

router.get('/go/:slug', affiliateRateLimiter, async (req, res, next) => {
  try {
    const slug = String(req.params.slug || '').toLowerCase().trim();
    const link = await AffiliateLink.findOne({ slug, isActive: true });

    if (!link) {
      return res.redirect(302, `${env.clientUrl}/compare`);
    }

    const market = req.query.market === 'in' ? 'in' : 'us';
    const targetUrl =
      (market === 'in' && link.destinations?.in ? link.destinations.in : link.destinations?.us) ||
      link.destinations?.us ||
      link.destinations?.in;

    if (!targetUrl || !/^https?:\/\//i.test(targetUrl)) {
      return res.redirect(302, `${env.clientUrl}/compare`);
    }

    const ip = req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.ip || '';
    const ipHash = anonymizeIp(ip);

    await Promise.all([
      AffiliateLink.updateOne({ _id: link._id }, { $inc: { clicksCount: 1 } }),
      ClickLog.create({
        affiliateLink: link._id,
        slug: link.slug,
        product: link.product || link.name,
        offer: String(req.query.offer || ''),
        placement: String(req.query.placement || 'direct'),
        plan: String(req.query.plan || ''),
        market,
        pagePath: String(req.query.path || req.get('referer') || '/').slice(0, 300),
        ipHash,
        userAgent: String(req.get('user-agent') || '').slice(0, 300),
        referer: String(req.get('referer') || '').slice(0, 300),
      }),
    ]);

    return res.redirect(302, targetUrl);
  } catch (err) {
    return next(err);
  }
});

router.get('/sitemap.xml', async (_req, res, next) => {
  try {
    const now = new Date();
    const [posts, pages, categories] = await Promise.all([
      Post.find({
        isDeleted: false,
        'seo.noindex': { $ne: true },
        $or: [{ status: 'published' }, { status: 'scheduled', publishedAt: { $lte: now } }],
      })
        .select('slug type updatedAt publishedAt')
        .lean(),
      Page.find({ status: 'published', 'seo.noindex': { $ne: true } })
        .select('slug updatedAt')
        .lean(),
      Category.find().select('slug updatedAt').lean(),
    ]);

    const urls = [
      { loc: `${env.siteUrl}/`, changefreq: 'daily', priority: '1.0' },
      { loc: `${env.siteUrl}/reviews`, changefreq: 'daily', priority: '0.9' },
      { loc: `${env.siteUrl}/guides`, changefreq: 'weekly', priority: '0.9' },
      { loc: `${env.siteUrl}/blog`, changefreq: 'daily', priority: '0.9' },
      { loc: `${env.siteUrl}/compare`, changefreq: 'weekly', priority: '0.9' },
    ];

    for (const post of posts) {
      const prefix =
        post.type === 'review' ? 'reviews' : post.type === 'guide' ? 'guides' : 'blog';
      urls.push({
        loc: `${env.siteUrl}/${prefix}/${post.slug}`,
        lastmod: (post.updatedAt || post.publishedAt || now).toISOString(),
        changefreq: 'weekly',
        priority: '0.8',
      });
    }

    const topPages = new Set(['about', 'contact', 'privacy-policy', 'terms', 'affiliate-disclosure']);
    for (const page of pages) {
      const pathPart = topPages.has(page.slug) ? `/${page.slug}` : `/p/${page.slug}`;
      urls.push({
        loc: `${env.siteUrl}${pathPart}`,
        lastmod: (page.updatedAt || now).toISOString(),
        changefreq: 'monthly',
        priority: '0.6',
      });
    }

    for (const cat of categories) {
      urls.push({
        loc: `${env.siteUrl}/blog?category=${encodeURIComponent(cat.slug)}`,
        lastmod: (cat.updatedAt || now).toISOString(),
        changefreq: 'weekly',
        priority: '0.5',
      });
    }

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (u) => `  <url>
    <loc>${u.loc}</loc>${u.lastmod ? `\n    <lastmod>${u.lastmod}</lastmod>` : ''}
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`
  )
  .join('\n')}
</urlset>`;

    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    return res.status(200).send(xml);
  } catch (err) {
    return next(err);
  }
});

router.get('/robots.txt', async (_req, res, next) => {
  try {
    const settings = await SiteSettings.findOne({ key: 'default' }).lean();
    const lines = [
      'User-agent: *',
      'Allow: /',
      'Disallow: /admin',
      'Disallow: /api/',
      'Disallow: /go/',
      settings?.robotsExtras ? settings.robotsExtras.trim() : '',
      `Sitemap: ${env.siteUrl}/sitemap.xml`,
    ].filter(Boolean);

    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    return res.status(200).send(`${lines.join('\n')}\n`);
  } catch (err) {
    return next(err);
  }
});

export default router;
