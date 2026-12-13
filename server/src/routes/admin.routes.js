import express from 'express';
import { z } from 'zod';
import Post from '../models/Post.js';
import Category from '../models/Category.js';
import Tag from '../models/Tag.js';
import Provider from '../models/Provider.js';
import Plan from '../models/Plan.js';
import AffiliateLink from '../models/AffiliateLink.js';
import ClickLog from '../models/ClickLog.js';
import Page from '../models/Page.js';
import HomeConfig from '../models/HomeConfig.js';
import NavigationConfig from '../models/NavigationConfig.js';
import SiteSettings from '../models/SiteSettings.js';
import Media from '../models/Media.js';
import Subscriber from '../models/Subscriber.js';
import ContactMessage from '../models/ContactMessage.js';
import User from '../models/User.js';
import ActivityLog from '../models/ActivityLog.js';
import { requireAdminAuth, requireCsrf } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import {
  processAndStoreImage,
  removeStoredMedia,
  uploadMiddleware,
} from '../middleware/upload.js';
import { buildPagination, sendError, sendSuccess } from '../utils/response.js';
import { ensureUniqueSlug, slugify } from '../utils/slugify.js';
import { calculateReadingTime, sanitizeRichHtml } from '../utils/sanitize.js';
import { logActivity } from '../utils/activity.js';
import { toCsv } from '../utils/csv.js';

const router = express.Router();

router.use(requireAdminAuth);
router.use(requireCsrf);

function parsePagination(query, defaultLimit = 12) {
  const page = Math.max(1, Number(query.page || 1));
  const limit = Math.min(100, Math.max(1, Number(query.limit || defaultLimit)));
  return { page, limit, skip: (page - 1) * limit };
}

function escapeRegex(str = '') {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// 1. DASHBOARD STATS
router.get('/stats', async (req, res, next) => {
  try {
    const days = Number(req.query.days) === 30 ? 30 : 7;
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    const [
      publishedPosts,
      draftPosts,
      reviewsCount,
      guidesCount,
      subscribersCount,
      messagesCount,
      unreadMessagesCount,
      totalClicks,
      topPosts,
      topAffiliates,
      recentActivity,
      clickSeriesRaw,
    ] = await Promise.all([
      Post.countDocuments({ isDeleted: false, status: 'published' }),
      Post.countDocuments({ isDeleted: false, status: 'draft' }),
      Post.countDocuments({ isDeleted: false, type: 'review' }),
      Post.countDocuments({ isDeleted: false, type: 'guide' }),
      Subscriber.countDocuments({ status: 'active' }),
      ContactMessage.countDocuments(),
      ContactMessage.countDocuments({ status: 'unread' }),
      ClickLog.countDocuments({ createdAt: { $gte: since } }),
      Post.find({ isDeleted: false })
        .sort({ views: -1 })
        .limit(10)
        .select('title slug type status views publishedAt')
        .lean(),
      AffiliateLink.find().sort({ clicksCount: -1 }).limit(8).lean(),
      ActivityLog.find().sort({ createdAt: -1 }).limit(15).lean(),
      ClickLog.aggregate([
        { $match: { createdAt: { $gte: since } } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            clicks: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
    ]);

    const seriesMap = new Map(clickSeriesRaw.map((d) => [d._id, d.clicks]));
    const clicksChart = [];
    for (let i = days - 1; i >= 0; i -= 1) {
      const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
      const key = d.toISOString().slice(0, 10);
      clicksChart.push({ date: key, clicks: seriesMap.get(key) || 0 });
    }

    return sendSuccess(res, {
      counts: {
        publishedPosts,
        draftPosts,
        reviewsCount,
        guidesCount,
        subscribersCount,
        messagesCount,
        unreadMessagesCount,
        periodClicks: totalClicks,
      },
      days,
      clicksChart,
      topPosts,
      topAffiliates,
      recentActivity,
    });
  } catch (err) {
    return next(err);
  }
});

// 2. POSTS CRUD + TRASH + BULK + DUPLICATE
const postSchema = z.object({
  type: z.enum(['blog', 'review', 'guide']).default('blog'),
  title: z.string().min(2).max(220),
  slug: z.string().optional().default(''),
  excerpt: z.string().max(600).optional().default(''),
  contentHtml: z.string().optional().default(''),
  coverImage: z.string().optional().default(''),
  coverImageAlt: z.string().optional().default(''),
  coverImageWidth: z.number().optional().default(1200),
  coverImageHeight: z.number().optional().default(675),
  category: z.string().nullable().optional().default(null),
  tags: z.array(z.string()).optional().default([]),
  authorName: z.string().optional().default('Haus of Stack Editorial'),
  authorRole: z.string().optional().default('Infrastructure & Hosting Analyst'),
  status: z.enum(['draft', 'published', 'scheduled']).default('draft'),
  publishedAt: z.string().nullable().optional().default(null),
  featured: z.boolean().optional().default(false),
  showOnHome: z.boolean().optional().default(true),
  markets: z.array(z.enum(['us', 'in'])).min(1).optional().default(['us', 'in']),
  seo: z
    .object({
      title: z.string().optional().default(''),
      description: z.string().optional().default(''),
      ogImage: z.string().optional().default(''),
      canonical: z.string().optional().default(''),
      noindex: z.boolean().optional().default(false),
    })
    .optional()
    .default({}),
  review: z
    .object({
      providerName: z.string().optional().default(''),
      rating: z.number().min(0).max(5).optional().default(4.5),
      pros: z.array(z.string()).optional().default([]),
      cons: z.array(z.string()).optional().default([]),
      verdict: z.string().optional().default(''),
      affiliateSlug: z.string().optional().default(''),
      ctaLabel: z.string().optional().default('Visit host'),
      plans: z
        .array(
          z.object({
            name: z.string(),
            price: z.string().optional().default(''),
            term: z.string().optional().default('/mo'),
            specs: z.string().optional().default(''),
            highlight: z.boolean().optional().default(false),
          })
        )
        .optional()
        .default([]),
    })
    .optional()
    .default({}),
  faqs: z
    .array(z.object({ question: z.string(), answer: z.string() }))
    .optional()
    .default([]),
  relatedPosts: z.array(z.string()).optional().default([]),
});

async function resolvePostTags(tagIds = []) {
  if (!tagIds.length) return [];
  const tags = await Tag.find({ _id: { $in: tagIds } }).select('name').lean();
  return tags.map((t) => t.name);
}

router.get('/posts', async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req.query, 12);
    const inTrash = req.query.trash === 'true';
    const filter = { isDeleted: inTrash };

    if (req.query.type && ['blog', 'review', 'guide'].includes(req.query.type)) {
      filter.type = req.query.type;
    }
    if (req.query.status && ['draft', 'published', 'scheduled'].includes(req.query.status)) {
      filter.status = req.query.status;
    }
    if (req.query.q) {
      const rx = new RegExp(escapeRegex(String(req.query.q).trim()), 'i');
      filter.$or = [{ title: rx }, { excerpt: rx }, { slug: rx }];
    }

    const sortField = req.query.sort === 'views' ? { views: -1 } : { updatedAt: -1 };
    const [items, total] = await Promise.all([
      Post.find(filter)
        .sort(sortField)
        .skip(skip)
        .limit(limit)
        .populate('category', 'name slug color')
        .populate('tags', 'name slug')
        .select('-contentHtml')
        .lean(),
      Post.countDocuments(filter),
    ]);

    return sendSuccess(res, items, 'OK', 200, buildPagination(page, limit, total));
  } catch (err) {
    return next(err);
  }
});

router.get('/posts/:id', async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id).lean();
    if (!post) return sendError(res, 'Post not found', 404);
    return sendSuccess(res, post);
  } catch (err) {
    return next(err);
  }
});

router.post('/posts', validateBody(postSchema), async (req, res, next) => {
  try {
    const data = req.body;
    const slug = await ensureUniqueSlug(Post, data.slug || data.title);
    const cleanHtml = sanitizeRichHtml(data.contentHtml);
    const readingTime = calculateReadingTime(cleanHtml);
    const tagNames = await resolvePostTags(data.tags);

    const publishedAt =
      data.status === 'published' && !data.publishedAt
        ? new Date()
        : data.publishedAt
          ? new Date(data.publishedAt)
          : null;

    const created = await Post.create({
      ...data,
      slug,
      contentHtml: cleanHtml,
      readingTime,
      tagNames,
      category: data.category || null,
      publishedAt,
      lastUpdatedAt: new Date(),
    });

    await logActivity({
      user: req.user,
      action: 'create',
      entity: 'Post',
      entityId: created._id,
      summary: `Created ${created.type}: "${created.title}"`,
    });

    return sendSuccess(res, created, 'Post created', 201);
  } catch (err) {
    return next(err);
  }
});

router.put('/posts/:id', validateBody(postSchema), async (req, res, next) => {
  try {
    const existing = await Post.findById(req.params.id);
    if (!existing) return sendError(res, 'Post not found', 404);

    const data = req.body;
    const slug = await ensureUniqueSlug(Post, data.slug || data.title, existing._id);
    const cleanHtml = sanitizeRichHtml(data.contentHtml);
    const readingTime = calculateReadingTime(cleanHtml);
    const tagNames = await resolvePostTags(data.tags);

    let publishedAt = data.publishedAt ? new Date(data.publishedAt) : existing.publishedAt;
    if (data.status === 'published' && !publishedAt) {
      publishedAt = new Date();
    }

    Object.assign(existing, {
      ...data,
      slug,
      contentHtml: cleanHtml,
      readingTime,
      tagNames,
      category: data.category || null,
      publishedAt,
      lastUpdatedAt: new Date(),
    });

    await existing.save();

    await logActivity({
      user: req.user,
      action: 'update',
      entity: 'Post',
      entityId: existing._id,
      summary: `Updated ${existing.type}: "${existing.title}"`,
    });

    return sendSuccess(res, existing, 'Post updated');
  } catch (err) {
    return next(err);
  }
});

router.post('/posts/:id/duplicate', async (req, res, next) => {
  try {
    const source = await Post.findById(req.params.id).lean();
    if (!source) return sendError(res, 'Post not found', 404);

    const {
      _id: _omitId,
      createdAt: _omitCreated,
      updatedAt: _omitUpdated,
      views: _omitViews,
      ...rest
    } = source;
    const slug = await ensureUniqueSlug(Post, `${source.slug}-copy`);
    const copy = await Post.create({
      ...rest,
      title: `${source.title} (Copy)`,
      slug,
      status: 'draft',
      featured: false,
      views: 0,
      isDeleted: false,
      deletedAt: null,
      publishedAt: null,
    });

    await logActivity({
      user: req.user,
      action: 'create',
      entity: 'Post',
      entityId: copy._id,
      summary: `Duplicated post "${source.title}"`,
    });

    return sendSuccess(res, copy, 'Post duplicated', 201);
  } catch (err) {
    return next(err);
  }
});

const bulkPostsSchema = z.object({
  action: z.enum(['delete', 'restore', 'permanentDelete', 'publish', 'unpublish']),
  ids: z.array(z.string()).min(1),
});

router.post('/posts/bulk', validateBody(bulkPostsSchema), async (req, res, next) => {
  try {
    const { action, ids } = req.body;
    if (action === 'delete') {
      await Post.updateMany({ _id: { $in: ids } }, { isDeleted: true, deletedAt: new Date() });
    } else if (action === 'restore') {
      await Post.updateMany({ _id: { $in: ids } }, { isDeleted: false, deletedAt: null });
    } else if (action === 'permanentDelete') {
      await Post.deleteMany({ _id: { $in: ids } });
    } else if (action === 'publish') {
      await Post.updateMany(
        { _id: { $in: ids } },
        { status: 'published', publishedAt: new Date(), isDeleted: false }
      );
    } else if (action === 'unpublish') {
      await Post.updateMany({ _id: { $in: ids } }, { status: 'draft' });
    }

    await logActivity({
      user: req.user,
      action: action === 'restore' ? 'restore' : action === 'permanentDelete' || action === 'delete' ? 'delete' : 'update',
      entity: 'Post',
      summary: `Bulk ${action} on ${ids.length} post(s)`,
    });

    return sendSuccess(res, { count: ids.length }, `Bulk action "${action}" completed`);
  } catch (err) {
    return next(err);
  }
});

router.post('/posts/:id/restore', async (req, res, next) => {
  try {
    const post = await Post.findByIdAndUpdate(
      req.params.id,
      { isDeleted: false, deletedAt: null },
      { new: true }
    );
    if (!post) return sendError(res, 'Post not found', 404);

    await logActivity({
      user: req.user,
      action: 'restore',
      entity: 'Post',
      entityId: post._id,
      summary: `Restored "${post.title}" from trash`,
    });

    return sendSuccess(res, post, 'Post restored from trash');
  } catch (err) {
    return next(err);
  }
});

router.delete('/posts/:id', async (req, res, next) => {
  try {
    const permanent = req.query.permanent === 'true';
    const post = await Post.findById(req.params.id);
    if (!post) return sendError(res, 'Post not found', 404);

    if (permanent) {
      await Post.deleteOne({ _id: post._id });
      await logActivity({
        user: req.user,
        action: 'delete',
        entity: 'Post',
        entityId: post._id,
        summary: `Permanently deleted "${post.title}"`,
      });
      return sendSuccess(res, null, 'Post permanently deleted');
    }

    post.isDeleted = true;
    post.deletedAt = new Date();
    await post.save();

    await logActivity({
      user: req.user,
      action: 'delete',
      entity: 'Post',
      entityId: post._id,
      summary: `Moved "${post.title}" to trash`,
    });

    return sendSuccess(res, post, 'Post moved to trash');
  } catch (err) {
    return next(err);
  }
});

// 3. CATEGORIES & TAGS
const taxonomySchema = z.object({
  name: z.string().min(2).max(80),
  slug: z.string().optional().default(''),
  description: z.string().max(400).optional().default(''),
  color: z.string().optional().default('#6B46E5'),
  icon: z.string().optional().default('layers'),
});

router.get('/categories', async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req.query, 50);
    const filter = req.query.q
      ? { name: new RegExp(escapeRegex(String(req.query.q)), 'i') }
      : {};
    const [items, total] = await Promise.all([
      Category.find(filter).sort({ name: 1 }).skip(skip).limit(limit).lean(),
      Category.countDocuments(filter),
    ]);
    return sendSuccess(res, items, 'OK', 200, buildPagination(page, limit, total));
  } catch (err) {
    return next(err);
  }
});

router.post('/categories', validateBody(taxonomySchema), async (req, res, next) => {
  try {
    const slug = await ensureUniqueSlug(Category, req.body.slug || req.body.name);
    const created = await Category.create({ ...req.body, slug });
    await logActivity({
      user: req.user,
      action: 'create',
      entity: 'Category',
      entityId: created._id,
      summary: `Created category "${created.name}"`,
    });
    return sendSuccess(res, created, 'Category created', 201);
  } catch (err) {
    return next(err);
  }
});

router.put('/categories/:id', validateBody(taxonomySchema), async (req, res, next) => {
  try {
    const slug = await ensureUniqueSlug(Category, req.body.slug || req.body.name, req.params.id);
    const updated = await Category.findByIdAndUpdate(
      req.params.id,
      { ...req.body, slug },
      { new: true }
    );
    if (!updated) return sendError(res, 'Category not found', 404);
    await logActivity({
      user: req.user,
      action: 'update',
      entity: 'Category',
      entityId: updated._id,
      summary: `Updated category "${updated.name}"`,
    });
    return sendSuccess(res, updated, 'Category updated');
  } catch (err) {
    return next(err);
  }
});

router.delete('/categories/:id', async (req, res, next) => {
  try {
    const deleted = await Category.findByIdAndDelete(req.params.id);
    if (!deleted) return sendError(res, 'Category not found', 404);
    await Post.updateMany({ category: deleted._id }, { $set: { category: null } });
    await logActivity({
      user: req.user,
      action: 'delete',
      entity: 'Category',
      entityId: deleted._id,
      summary: `Deleted category "${deleted.name}"`,
    });
    return sendSuccess(res, null, 'Category deleted');
  } catch (err) {
    return next(err);
  }
});

router.get('/tags', async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req.query, 50);
    const filter = req.query.q
      ? { name: new RegExp(escapeRegex(String(req.query.q)), 'i') }
      : {};
    const [items, total] = await Promise.all([
      Tag.find(filter).sort({ name: 1 }).skip(skip).limit(limit).lean(),
      Tag.countDocuments(filter),
    ]);
    return sendSuccess(res, items, 'OK', 200, buildPagination(page, limit, total));
  } catch (err) {
    return next(err);
  }
});

router.post('/tags', validateBody(taxonomySchema), async (req, res, next) => {
  try {
    const slug = await ensureUniqueSlug(Tag, req.body.slug || req.body.name);
    const created = await Tag.create({ ...req.body, slug });
    await logActivity({
      user: req.user,
      action: 'create',
      entity: 'Tag',
      entityId: created._id,
      summary: `Created tag "${created.name}"`,
    });
    return sendSuccess(res, created, 'Tag created', 201);
  } catch (err) {
    return next(err);
  }
});

router.put('/tags/:id', validateBody(taxonomySchema), async (req, res, next) => {
  try {
    const slug = await ensureUniqueSlug(Tag, req.body.slug || req.body.name, req.params.id);
    const updated = await Tag.findByIdAndUpdate(
      req.params.id,
      { ...req.body, slug },
      { new: true }
    );
    if (!updated) return sendError(res, 'Tag not found', 404);
    return sendSuccess(res, updated, 'Tag updated');
  } catch (err) {
    return next(err);
  }
});

router.delete('/tags/:id', async (req, res, next) => {
  try {
    const deleted = await Tag.findByIdAndDelete(req.params.id);
    if (!deleted) return sendError(res, 'Tag not found', 404);
    await Post.updateMany({ tags: deleted._id }, { $pull: { tags: deleted._id } });
    return sendSuccess(res, null, 'Tag deleted');
  } catch (err) {
    return next(err);
  }
});

// 4. PROVIDERS & PLANS
const providerSchema = z.object({
  name: z.string().min(2).max(100),
  slug: z.string().optional().default(''),
  logoUrl: z.string().optional().default(''),
  brandColor: z.string().optional().default('#6B46E5'),
  websiteUrl: z.string().optional().default(''),
  description: z.string().max(500).optional().default(''),
  affiliateSlug: z.string().optional().default(''),
  markets: z.array(z.enum(['us', 'in'])).min(1).optional().default(['us', 'in']),
  order: z.number().optional().default(0),
});

router.get('/providers', async (_req, res, next) => {
  try {
    const providers = await Provider.find().sort({ order: 1, name: 1 }).lean();
    return sendSuccess(res, providers);
  } catch (err) {
    return next(err);
  }
});

router.post('/providers', validateBody(providerSchema), async (req, res, next) => {
  try {
    const slug = await ensureUniqueSlug(Provider, req.body.slug || req.body.name);
    const created = await Provider.create({ ...req.body, slug });
    await logActivity({
      user: req.user,
      action: 'create',
      entity: 'Provider',
      entityId: created._id,
      summary: `Created provider "${created.name}"`,
    });
    return sendSuccess(res, created, 'Provider created', 201);
  } catch (err) {
    return next(err);
  }
});

router.put('/providers/:id', validateBody(providerSchema), async (req, res, next) => {
  try {
    const slug = await ensureUniqueSlug(Provider, req.body.slug || req.body.name, req.params.id);
    const updated = await Provider.findByIdAndUpdate(
      req.params.id,
      { ...req.body, slug },
      { new: true }
    );
    if (!updated) return sendError(res, 'Provider not found', 404);
    await logActivity({
      user: req.user,
      action: 'update',
      entity: 'Provider',
      entityId: updated._id,
      summary: `Updated provider "${updated.name}"`,
    });
    return sendSuccess(res, updated, 'Provider updated');
  } catch (err) {
    return next(err);
  }
});

router.delete('/providers/:id', async (req, res, next) => {
  try {
    const deleted = await Provider.findByIdAndDelete(req.params.id);
    if (!deleted) return sendError(res, 'Provider not found', 404);
    await Plan.deleteMany({ provider: deleted._id });
    await logActivity({
      user: req.user,
      action: 'delete',
      entity: 'Provider',
      entityId: deleted._id,
      summary: `Deleted provider "${deleted.name}"`,
    });
    return sendSuccess(res, null, 'Provider deleted');
  } catch (err) {
    return next(err);
  }
});

const termPriceZod = z.object({
  price: z.number().min(0),
  originalPrice: z.number().min(0).optional().default(0),
  discountPct: z.number().min(0).max(99).optional().default(0),
});

const marketPricingZod = z.object({
  currency: z.string(),
  symbol: z.string(),
  terms: z.object({
    1: termPriceZod,
    12: termPriceZod,
    24: termPriceZod,
    48: termPriceZod,
  }),
});

const planSchema = z.object({
  provider: z.string().min(1),
  name: z.string().min(2).max(120),
  kindLabel: z.string().optional().default('Managed Hosting'),
  tagline: z.string().max(220).optional().default(''),
  bestFor: z.string().max(160).optional().default(''),
  badge: z.string().max(60).optional().default(''),
  imageUrl: z.string().optional().default(''),
  features: z.array(z.string()).optional().default([]),
  pricing: z.object({
    us: marketPricingZod,
    in: marketPricingZod,
  }),
  affiliateSlug: z.string().optional().default(''),
  isFeatured: z.boolean().optional().default(false),
  showOnHome: z.boolean().optional().default(true),
  markets: z.array(z.enum(['us', 'in'])).min(1).optional().default(['us', 'in']),
  order: z.number().optional().default(0),
});

router.get('/plans', async (_req, res, next) => {
  try {
    const plans = await Plan.find().sort({ order: 1, createdAt: 1 }).populate('provider').lean();
    return sendSuccess(res, plans);
  } catch (err) {
    return next(err);
  }
});

router.post('/plans', validateBody(planSchema), async (req, res, next) => {
  try {
    const count = await Plan.countDocuments();
    const created = await Plan.create({ ...req.body, order: req.body.order ?? count });
    const populated = await created.populate('provider');
    await logActivity({
      user: req.user,
      action: 'create',
      entity: 'Plan',
      entityId: created._id,
      summary: `Created plan "${created.name}"`,
    });
    return sendSuccess(res, populated, 'Plan created', 201);
  } catch (err) {
    return next(err);
  }
});

router.put('/plans/reorder', async (req, res, next) => {
  try {
    const ids = Array.isArray(req.body.orderedIds) ? req.body.orderedIds : [];
    await Promise.all(
      ids.map((id, idx) => Plan.updateOne({ _id: id }, { $set: { order: idx } }))
    );
    return sendSuccess(res, null, 'Plan order updated');
  } catch (err) {
    return next(err);
  }
});

router.put('/plans/:id', validateBody(planSchema), async (req, res, next) => {
  try {
    const updated = await Plan.findByIdAndUpdate(req.params.id, req.body, { new: true }).populate(
      'provider'
    );
    if (!updated) return sendError(res, 'Plan not found', 404);
    await logActivity({
      user: req.user,
      action: 'update',
      entity: 'Plan',
      entityId: updated._id,
      summary: `Updated plan "${updated.name}"`,
    });
    return sendSuccess(res, updated, 'Plan updated');
  } catch (err) {
    return next(err);
  }
});

router.delete('/plans/:id', async (req, res, next) => {
  try {
    const deleted = await Plan.findByIdAndDelete(req.params.id);
    if (!deleted) return sendError(res, 'Plan not found', 404);
    await logActivity({
      user: req.user,
      action: 'delete',
      entity: 'Plan',
      entityId: deleted._id,
      summary: `Deleted plan "${deleted.name}"`,
    });
    return sendSuccess(res, null, 'Plan deleted');
  } catch (err) {
    return next(err);
  }
});

// 5. AFFILIATE LINKS & CLICK LOGS
const affiliateSchema = z.object({
  slug: z.string().min(2).max(100),
  name: z.string().min(2).max(120),
  product: z.string().max(120).optional().default(''),
  provider: z.string().nullable().optional().default(null),
  destinations: z.object({
    us: z.string().url('US destination must be a valid URL'),
    in: z.string().optional().default(''),
  }),
  isActive: z.boolean().optional().default(true),
});

router.get('/affiliate-links', async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req.query, 20);
    const filter = req.query.q
      ? {
          $or: [
            { name: new RegExp(escapeRegex(String(req.query.q)), 'i') },
            { slug: new RegExp(escapeRegex(String(req.query.q)), 'i') },
          ],
        }
      : {};
    const [items, total] = await Promise.all([
      AffiliateLink.find(filter)
        .sort({ clicksCount: -1, createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('provider', 'name slug')
        .lean(),
      AffiliateLink.countDocuments(filter),
    ]);
    return sendSuccess(res, items, 'OK', 200, buildPagination(page, limit, total));
  } catch (err) {
    return next(err);
  }
});

router.post('/affiliate-links', validateBody(affiliateSchema), async (req, res, next) => {
  try {
    const cleanSlug = slugify(req.body.slug);
    if (!cleanSlug) return sendError(res, 'Invalid affiliate slug', 400);
    const created = await AffiliateLink.create({
      ...req.body,
      slug: cleanSlug,
      provider: req.body.provider || null,
    });
    await logActivity({
      user: req.user,
      action: 'create',
      entity: 'AffiliateLink',
      entityId: created._id,
      summary: `Created affiliate link /go/${created.slug}`,
    });
    return sendSuccess(res, created, 'Affiliate link created', 201);
  } catch (err) {
    return next(err);
  }
});

router.put('/affiliate-links/:id', validateBody(affiliateSchema), async (req, res, next) => {
  try {
    const cleanSlug = slugify(req.body.slug);
    const updated = await AffiliateLink.findByIdAndUpdate(
      req.params.id,
      { ...req.body, slug: cleanSlug, provider: req.body.provider || null },
      { new: true }
    );
    if (!updated) return sendError(res, 'Affiliate link not found', 404);
    await logActivity({
      user: req.user,
      action: 'update',
      entity: 'AffiliateLink',
      entityId: updated._id,
      summary: `Updated affiliate link /go/${updated.slug}`,
    });
    return sendSuccess(res, updated, 'Affiliate link updated');
  } catch (err) {
    return next(err);
  }
});

router.delete('/affiliate-links/:id', async (req, res, next) => {
  try {
    const deleted = await AffiliateLink.findByIdAndDelete(req.params.id);
    if (!deleted) return sendError(res, 'Affiliate link not found', 404);
    await logActivity({
      user: req.user,
      action: 'delete',
      entity: 'AffiliateLink',
      entityId: deleted._id,
      summary: `Deleted affiliate link /go/${deleted.slug}`,
    });
    return sendSuccess(res, null, 'Affiliate link deleted');
  } catch (err) {
    return next(err);
  }
});

router.get('/affiliate-links/clicks', async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req.query, 25);
    const filter = {};
    if (req.query.slug) filter.slug = String(req.query.slug).toLowerCase();
    if (req.query.market && ['us', 'in'].includes(req.query.market)) {
      filter.market = req.query.market;
    }
    const [items, total] = await Promise.all([
      ClickLog.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      ClickLog.countDocuments(filter),
    ]);
    return sendSuccess(res, items, 'OK', 200, buildPagination(page, limit, total));
  } catch (err) {
    return next(err);
  }
});

router.get('/affiliate-links/clicks/export.csv', async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.slug) filter.slug = String(req.query.slug).toLowerCase();
    if (req.query.market && ['us', 'in'].includes(req.query.market)) {
      filter.market = req.query.market;
    }
    const logs = await ClickLog.find(filter).sort({ createdAt: -1 }).limit(5000).lean();
    const csv = toCsv(
      ['Date', 'Slug', 'Product', 'Market', 'Placement', 'Offer', 'Plan', 'Page Path', 'IP Hash'],
      logs.map((l) => [
        l.createdAt.toISOString(),
        l.slug,
        l.product,
        l.market,
        l.placement,
        l.offer,
        l.plan,
        l.pagePath,
        l.ipHash,
      ])
    );
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="affiliate-clicks.csv"');
    return res.send(csv);
  } catch (err) {
    return next(err);
  }
});

// 6. HOME CONFIG, NAVIGATION, SITE SETTINGS
router.get('/home-config', async (_req, res, next) => {
  try {
    let config = await HomeConfig.findOne({ key: 'default' }).lean();
    if (!config) config = await HomeConfig.create({ key: 'default' });
    return sendSuccess(res, config);
  } catch (err) {
    return next(err);
  }
});

router.put('/home-config', async (req, res, next) => {
  try {
    const updated = await HomeConfig.findOneAndUpdate(
      { key: 'default' },
      { ...req.body, key: 'default' },
      { new: true, upsert: true }
    );
    await logActivity({
      user: req.user,
      action: 'update',
      entity: 'HomeConfig',
      entityId: updated._id,
      summary: 'Updated Home Page Builder configuration',
    });
    return sendSuccess(res, updated, 'Home configuration saved');
  } catch (err) {
    return next(err);
  }
});

router.get('/navigation', async (_req, res, next) => {
  try {
    let nav = await NavigationConfig.findOne({ key: 'default' }).lean();
    if (!nav) nav = await NavigationConfig.create({ key: 'default' });
    return sendSuccess(res, nav);
  } catch (err) {
    return next(err);
  }
});

router.put('/navigation', async (req, res, next) => {
  try {
    const updated = await NavigationConfig.findOneAndUpdate(
      { key: 'default' },
      { ...req.body, key: 'default' },
      { new: true, upsert: true }
    );
    await logActivity({
      user: req.user,
      action: 'update',
      entity: 'NavigationConfig',
      entityId: updated._id,
      summary: 'Updated header & footer navigation',
    });
    return sendSuccess(res, updated, 'Navigation saved');
  } catch (err) {
    return next(err);
  }
});

router.get('/settings', async (_req, res, next) => {
  try {
    let settings = await SiteSettings.findOne({ key: 'default' }).lean();
    if (!settings) settings = await SiteSettings.create({ key: 'default' });
    return sendSuccess(res, settings);
  } catch (err) {
    return next(err);
  }
});

router.put('/settings', async (req, res, next) => {
  try {
    const updated = await SiteSettings.findOneAndUpdate(
      { key: 'default' },
      { ...req.body, key: 'default' },
      { new: true, upsert: true }
    );
    await logActivity({
      user: req.user,
      action: 'settings',
      entity: 'SiteSettings',
      entityId: updated._id,
      summary: 'Updated global site settings & theme tokens',
    });
    return sendSuccess(res, updated, 'Site settings saved');
  } catch (err) {
    return next(err);
  }
});

// 7. STATIC PAGES
const pageSchema = z.object({
  title: z.string().min(2).max(180),
  slug: z.string().optional().default(''),
  pageType: z.enum(['standard', 'contact']).optional().default('standard'),
  contentHtml: z.string().optional().default(''),
  status: z.enum(['draft', 'published']).default('published'),
  seo: z
    .object({
      title: z.string().optional().default(''),
      description: z.string().optional().default(''),
      ogImage: z.string().optional().default(''),
      canonical: z.string().optional().default(''),
      noindex: z.boolean().optional().default(false),
    })
    .optional()
    .default({}),
});

router.get('/pages', async (_req, res, next) => {
  try {
    const pages = await Page.find().sort({ title: 1 }).lean();
    return sendSuccess(res, pages);
  } catch (err) {
    return next(err);
  }
});

router.post('/pages', validateBody(pageSchema), async (req, res, next) => {
  try {
    const slug = await ensureUniqueSlug(Page, req.body.slug || req.body.title);
    const created = await Page.create({
      ...req.body,
      slug,
      contentHtml: sanitizeRichHtml(req.body.contentHtml),
    });
    await logActivity({
      user: req.user,
      action: 'create',
      entity: 'Page',
      entityId: created._id,
      summary: `Created static page "/${created.slug}"`,
    });
    return sendSuccess(res, created, 'Page created', 201);
  } catch (err) {
    return next(err);
  }
});

router.put('/pages/:id', validateBody(pageSchema), async (req, res, next) => {
  try {
    const slug = await ensureUniqueSlug(Page, req.body.slug || req.body.title, req.params.id);
    const updated = await Page.findByIdAndUpdate(
      req.params.id,
      {
        ...req.body,
        slug,
        contentHtml: sanitizeRichHtml(req.body.contentHtml),
      },
      { new: true }
    );
    if (!updated) return sendError(res, 'Page not found', 404);
    await logActivity({
      user: req.user,
      action: 'update',
      entity: 'Page',
      entityId: updated._id,
      summary: `Updated static page "/${updated.slug}"`,
    });
    return sendSuccess(res, updated, 'Page updated');
  } catch (err) {
    return next(err);
  }
});

router.delete('/pages/:id', async (req, res, next) => {
  try {
    const deleted = await Page.findByIdAndDelete(req.params.id);
    if (!deleted) return sendError(res, 'Page not found', 404);
    await logActivity({
      user: req.user,
      action: 'delete',
      entity: 'Page',
      entityId: deleted._id,
      summary: `Deleted static page "/${deleted.slug}"`,
    });
    return sendSuccess(res, null, 'Page deleted');
  } catch (err) {
    return next(err);
  }
});

// 8. MEDIA LIBRARY
router.get('/media', async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req.query, 24);
    const filter = req.query.q
      ? {
          $or: [
            { originalName: new RegExp(escapeRegex(String(req.query.q)), 'i') },
            { title: new RegExp(escapeRegex(String(req.query.q)), 'i') },
            { altText: new RegExp(escapeRegex(String(req.query.q)), 'i') },
          ],
        }
      : {};
    const [items, total] = await Promise.all([
      Media.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      Media.countDocuments(filter),
    ]);
    return sendSuccess(res, items, 'OK', 200, buildPagination(page, limit, total));
  } catch (err) {
    return next(err);
  }
});

router.post('/media/upload', uploadMiddleware.array('files', 10), async (req, res, next) => {
  try {
    const files = req.files || [];
    if (!files.length) return sendError(res, 'No image files uploaded', 400);

    const createdItems = [];
    for (const file of files) {
      const stored = await processAndStoreImage(file);
      const doc = await Media.create({
        ...stored,
        originalName: file.originalname,
        title: file.originalname.replace(/\.[^.]+$/, ''),
        altText: req.body.altText || '',
        mimeType: file.mimetype,
        size: file.size,
        uploadedBy: req.user._id,
      });
      createdItems.push(doc);
    }

    await logActivity({
      user: req.user,
      action: 'upload',
      entity: 'Media',
      summary: `Uploaded ${createdItems.length} image(s) to media library`,
    });

    return sendSuccess(res, createdItems, 'Media uploaded', 201);
  } catch (err) {
    return next(err);
  }
});

router.put('/media/:id', async (req, res, next) => {
  try {
    const updated = await Media.findByIdAndUpdate(
      req.params.id,
      {
        title: String(req.body.title || '').slice(0, 160),
        altText: String(req.body.altText || '').slice(0, 240),
      },
      { new: true }
    );
    if (!updated) return sendError(res, 'Media item not found', 404);
    return sendSuccess(res, updated, 'Media updated');
  } catch (err) {
    return next(err);
  }
});

router.delete('/media/:id', async (req, res, next) => {
  try {
    const media = await Media.findById(req.params.id);
    if (!media) return sendError(res, 'Media item not found', 404);

    const urls = [media.url, media.webpUrl, media.variants?.sm, media.variants?.md].filter(Boolean);
    const rx = new RegExp(urls.map(escapeRegex).join('|'));
    const [usedInPosts, usedInPlans, usedInProviders] = await Promise.all([
      Post.countDocuments({
        isDeleted: false,
        $or: [{ coverImage: { $in: urls } }, { contentHtml: rx }],
      }),
      Plan.countDocuments({ imageUrl: { $in: urls } }),
      Provider.countDocuments({ logoUrl: { $in: urls } }),
    ]);

    const totalUses = usedInPosts + usedInPlans + usedInProviders;
    if (totalUses > 0 && req.query.force !== 'true') {
      return sendError(
        res,
        `Media is currently used in ${totalUses} item(s). Pass ?force=true to delete anyway.`,
        409,
        { totalUses }
      );
    }

    await removeStoredMedia(media);
    await Media.deleteOne({ _id: media._id });

    await logActivity({
      user: req.user,
      action: 'delete',
      entity: 'Media',
      entityId: media._id,
      summary: `Deleted media "${media.originalName}"`,
    });

    return sendSuccess(res, null, 'Media deleted');
  } catch (err) {
    return next(err);
  }
});

// 9. SUBSCRIBERS
router.get('/subscribers', async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req.query, 25);
    const filter = req.query.q
      ? { email: new RegExp(escapeRegex(String(req.query.q)), 'i') }
      : {};
    const [items, total] = await Promise.all([
      Subscriber.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      Subscriber.countDocuments(filter),
    ]);
    return sendSuccess(res, items, 'OK', 200, buildPagination(page, limit, total));
  } catch (err) {
    return next(err);
  }
});

router.get('/subscribers/export.csv', async (_req, res, next) => {
  try {
    const items = await Subscriber.find().sort({ createdAt: -1 }).lean();
    const csv = toCsv(
      ['Email', 'Market', 'Source', 'Status', 'Subscribed At'],
      items.map((s) => [s.email, s.market, s.source, s.status, s.createdAt.toISOString()])
    );
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="subscribers.csv"');
    return res.send(csv);
  } catch (err) {
    return next(err);
  }
});

router.delete('/subscribers/:id', async (req, res, next) => {
  try {
    await Subscriber.findByIdAndDelete(req.params.id);
    return sendSuccess(res, null, 'Subscriber removed');
  } catch (err) {
    return next(err);
  }
});

// 10. CONTACT MESSAGES
router.get('/messages', async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req.query, 20);
    const filter = {};
    if (req.query.status && ['unread', 'read'].includes(req.query.status)) {
      filter.status = req.query.status;
    }
    const [items, total] = await Promise.all([
      ContactMessage.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      ContactMessage.countDocuments(filter),
    ]);
    return sendSuccess(res, items, 'OK', 200, buildPagination(page, limit, total));
  } catch (err) {
    return next(err);
  }
});

router.patch('/messages/:id', async (req, res, next) => {
  try {
    const status = req.body.status === 'read' ? 'read' : 'unread';
    const updated = await ContactMessage.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );
    if (!updated) return sendError(res, 'Message not found', 404);
    return sendSuccess(res, updated, 'Message status updated');
  } catch (err) {
    return next(err);
  }
});

router.delete('/messages/:id', async (req, res, next) => {
  try {
    await ContactMessage.findByIdAndDelete(req.params.id);
    return sendSuccess(res, null, 'Message deleted');
  } catch (err) {
    return next(err);
  }
});

// 11. ADMIN USERS
const createUserSchema = z.object({
  name: z.string().min(2).max(120),
  email: z.string().email(),
  password: z.string().min(8).max(100),
});

router.get('/users', async (_req, res, next) => {
  try {
    const users = await User.find().select('-passwordHash').sort({ createdAt: -1 }).lean();
    return sendSuccess(res, users);
  } catch (err) {
    return next(err);
  }
});

router.post('/users', validateBody(createUserSchema), async (req, res, next) => {
  try {
    const passwordHash = await User.hashPassword(req.body.password);
    const created = await User.create({
      name: req.body.name,
      email: req.body.email.toLowerCase(),
      passwordHash,
      role: 'admin',
    });
    await logActivity({
      user: req.user,
      action: 'create',
      entity: 'User',
      entityId: created._id,
      summary: `Added admin user ${created.email}`,
    });
    const safe = created.toObject();
    delete safe.passwordHash;
    return sendSuccess(res, safe, 'Admin user created', 201);
  } catch (err) {
    return next(err);
  }
});

router.patch('/users/:id/toggle', async (req, res, next) => {
  try {
    if (String(req.params.id) === String(req.user._id)) {
      return sendError(res, 'You cannot deactivate your own account', 400);
    }
    const target = await User.findById(req.params.id);
    if (!target) return sendError(res, 'User not found', 404);

    if (target.isActive) {
      const activeAdmins = await User.countDocuments({ role: 'admin', isActive: true });
      if (activeAdmins <= 1) {
        return sendError(res, 'Cannot deactivate the last active admin', 400);
      }
    }

    target.isActive = !target.isActive;
    await target.save();
    await logActivity({
      user: req.user,
      action: 'update',
      entity: 'User',
      entityId: target._id,
      summary: `${target.isActive ? 'Activated' : 'Deactivated'} admin ${target.email}`,
    });
    return sendSuccess(res, { _id: target._id, isActive: target.isActive }, 'User status updated');
  } catch (err) {
    return next(err);
  }
});

router.patch('/users/:id/reset-password', async (req, res, next) => {
  try {
    const newPassword = String(req.body.newPassword || '');
    if (newPassword.length < 8) {
      return sendError(res, 'Password must be at least 8 characters', 400);
    }
    const target = await User.findById(req.params.id);
    if (!target) return sendError(res, 'User not found', 404);
    target.passwordHash = await User.hashPassword(newPassword);
    target.failedLoginAttempts = 0;
    target.lockUntil = null;
    await target.save();
    await logActivity({
      user: req.user,
      action: 'update',
      entity: 'User',
      entityId: target._id,
      summary: `Reset password for ${target.email}`,
    });
    return sendSuccess(res, null, 'Password reset');
  } catch (err) {
    return next(err);
  }
});

router.delete('/users/:id', async (req, res, next) => {
  try {
    if (String(req.params.id) === String(req.user._id)) {
      return sendError(res, 'Cannot delete your own active session account', 400);
    }
    const totalAdmins = await User.countDocuments({ role: 'admin' });
    if (totalAdmins <= 1) {
      return sendError(res, 'Cannot delete the last admin account', 400);
    }
    const deleted = await User.findByIdAndDelete(req.params.id);
    if (!deleted) return sendError(res, 'User not found', 404);
    await logActivity({
      user: req.user,
      action: 'delete',
      entity: 'User',
      entityId: deleted._id,
      summary: `Deleted admin ${deleted.email}`,
    });
    return sendSuccess(res, null, 'Admin deleted');
  } catch (err) {
    return next(err);
  }
});

// 12. ACTIVITY LOG
router.get('/activity', async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req.query, 30);
    const filter = {};
    if (req.query.entity) filter.entity = String(req.query.entity);
    if (req.query.action) filter.action = String(req.query.action);
    const [items, total] = await Promise.all([
      ActivityLog.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      ActivityLog.countDocuments(filter),
    ]);
    return sendSuccess(res, items, 'OK', 200, buildPagination(page, limit, total));
  } catch (err) {
    return next(err);
  }
});

export default router;
