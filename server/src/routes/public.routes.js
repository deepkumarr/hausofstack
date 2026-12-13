import express from 'express';
import { z } from 'zod';
import Post from '../models/Post.js';
import Category from '../models/Category.js';
import Tag from '../models/Tag.js';
import Provider from '../models/Provider.js';
import Plan from '../models/Plan.js';
import Page from '../models/Page.js';
import HomeConfig from '../models/HomeConfig.js';
import NavigationConfig from '../models/NavigationConfig.js';
import SiteSettings from '../models/SiteSettings.js';
import Subscriber from '../models/Subscriber.js';
import ContactMessage from '../models/ContactMessage.js';
import { validateBody } from '../middleware/validate.js';
import { contactRateLimiter, subscribeRateLimiter } from '../middleware/rateLimiters.js';
import { buildPagination, sendError, sendSuccess } from '../utils/response.js';

const router = express.Router();

function getPublishedFilter(market) {
  const now = new Date();
  const filter = {
    isDeleted: false,
    $or: [{ status: 'published' }, { status: 'scheduled', publishedAt: { $lte: now } }],
  };
  if (market === 'us' || market === 'in') {
    filter.markets = market;
  }
  return filter;
}

router.get('/health', (_req, res) => {
  return sendSuccess(res, { status: 'ok', timestamp: new Date().toISOString() }, 'Healthy');
});

router.get('/bootstrap', async (_req, res, next) => {
  try {
    const [settings, navigation] = await Promise.all([
      SiteSettings.findOne({ key: 'default' }).lean(),
      NavigationConfig.findOne({ key: 'default' }).lean(),
    ]);

    const publicSettings = settings
      ? {
          siteName: settings.siteName,
          tagline: settings.tagline,
          logoLightUrl: settings.logoLightUrl,
          logoDarkUrl: settings.logoDarkUrl,
          faviconUrl: settings.faviconUrl,
          defaultSeoTitle: settings.defaultSeoTitle,
          defaultSeoDescription: settings.defaultSeoDescription,
          defaultOgImage: settings.defaultOgImage,
          ga4Id: settings.ga4Id,
          gtmId: settings.gtmId,
          themeColors: settings.themeColors,
          defaultMarket: settings.defaultMarket,
          enabledMarkets: settings.enabledMarkets,
          affiliateDisclosure: settings.affiliateDisclosure,
          maintenanceMode: settings.maintenanceMode,
        }
      : null;

    return sendSuccess(res, { settings: publicSettings, navigation });
  } catch (err) {
    return next(err);
  }
});

router.get('/home', async (req, res, next) => {
  try {
    const market = req.query.market === 'in' ? 'in' : 'us';
    const home = await HomeConfig.findOne({ key: 'default' })
      .populate({
        path: 'featuredPostId',
        populate: [{ path: 'category' }, { path: 'tags' }],
      })
      .populate({
        path: 'featuredPlanIds',
        populate: { path: 'provider' },
      })
      .lean();

    const postFilter = getPublishedFilter(market);
    const [latestPosts, allPlans] = await Promise.all([
      Post.find({ ...postFilter, showOnHome: true })
        .sort({ publishedAt: -1, createdAt: -1 })
        .limit(6)
        .populate('category')
        .populate('tags')
        .select('-contentHtml')
        .lean(),
      Plan.find({ markets: market, showOnHome: true })
        .sort({ order: 1, createdAt: 1 })
        .populate('provider')
        .lean(),
    ]);

    let featuredPost = home?.featuredPostId || null;
    if (
      !featuredPost ||
      featuredPost.isDeleted ||
      (featuredPost.status !== 'published' &&
        !(featuredPost.status === 'scheduled' && featuredPost.publishedAt <= new Date()))
    ) {
      featuredPost =
        (await Post.findOne({ ...postFilter, featured: true })
          .sort({ publishedAt: -1 })
          .populate('category')
          .populate('tags')
          .select('-contentHtml')
          .lean()) ||
        latestPosts[0] ||
        null;
    }

    const offers =
      home?.featuredPlanIds?.length > 0
        ? home.featuredPlanIds.filter((p) => p && p.markets?.includes(market))
        : allPlans;

    return sendSuccess(res, {
      config: home,
      featuredPost,
      offers,
      plans: allPlans,
      latestPosts,
    });
  } catch (err) {
    return next(err);
  }
});

router.get('/posts', async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(50, Math.max(1, Number(req.query.limit || 12)));
    const market = req.query.market === 'in' || req.query.market === 'us' ? req.query.market : null;
    const type = ['blog', 'review', 'guide'].includes(req.query.type) ? req.query.type : null;
    const sortMode = req.query.sort === 'popular' ? { views: -1, publishedAt: -1 } : { publishedAt: -1, createdAt: -1 };
    const q = String(req.query.q || '').trim();

    const filter = getPublishedFilter(market);
    if (type) filter.type = type;

    if (req.query.category) {
      const cat = await Category.findOne({ slug: String(req.query.category).toLowerCase() }).lean();
      if (!cat) {
        return sendSuccess(res, [], 'OK', 200, buildPagination(page, limit, 0));
      }
      filter.category = cat._id;
    }

    if (req.query.tag) {
      const tag = await Tag.findOne({ slug: String(req.query.tag).toLowerCase() }).lean();
      if (!tag) {
        return sendSuccess(res, [], 'OK', 200, buildPagination(page, limit, 0));
      }
      filter.tags = tag._id;
    }

    if (q) {
      const regex = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$and = [
        {
          $or: [{ title: regex }, { excerpt: regex }, { contentHtml: regex }, { tagNames: regex }],
        },
      ];
    }

    const [items, total] = await Promise.all([
      Post.find(filter)
        .sort(sortMode)
        .skip((page - 1) * limit)
        .limit(limit)
        .populate('category')
        .populate('tags')
        .select('-contentHtml')
        .lean(),
      Post.countDocuments(filter),
    ]);

    return sendSuccess(res, items, 'OK', 200, buildPagination(page, limit, total));
  } catch (err) {
    return next(err);
  }
});

router.get('/posts/:slug', async (req, res, next) => {
  try {
    const slug = String(req.params.slug || '').toLowerCase();
    const filter = {
      ...getPublishedFilter(),
      slug,
    };

    const post = await Post.findOneAndUpdate(filter, { $inc: { views: 1 } }, { new: true })
      .populate('category')
      .populate('tags')
      .populate({
        path: 'relatedPosts',
        match: getPublishedFilter(),
        select: '-contentHtml',
        populate: [{ path: 'category' }, { path: 'tags' }],
      })
      .lean();

    if (!post) {
      return sendError(res, 'Article not found', 404);
    }

    let related = (post.relatedPosts || []).filter(Boolean);
    if (related.length === 0) {
      const fallbackFilter = {
        ...getPublishedFilter(),
        _id: { $ne: post._id },
      };
      if (post.category?._id) {
        fallbackFilter.category = post.category._id;
      }
      related = await Post.find(fallbackFilter)
        .sort({ publishedAt: -1 })
        .limit(3)
        .populate('category')
        .populate('tags')
        .select('-contentHtml')
        .lean();
    }

    return sendSuccess(res, { ...post, relatedPosts: related });
  } catch (err) {
    return next(err);
  }
});

router.get('/categories', async (_req, res, next) => {
  try {
    const categories = await Category.find().sort({ name: 1 }).lean();
    return sendSuccess(res, categories);
  } catch (err) {
    return next(err);
  }
});

router.get('/tags', async (_req, res, next) => {
  try {
    const tags = await Tag.find().sort({ name: 1 }).lean();
    return sendSuccess(res, tags);
  } catch (err) {
    return next(err);
  }
});

router.get('/providers', async (req, res, next) => {
  try {
    const market = req.query.market === 'in' || req.query.market === 'us' ? req.query.market : null;
    const providerFilter = market ? { markets: market } : {};
    const planFilter = market ? { markets: market } : {};

    const [providers, plans] = await Promise.all([
      Provider.find(providerFilter).sort({ order: 1, name: 1 }).lean(),
      Plan.find(planFilter).sort({ order: 1, createdAt: 1 }).populate('provider').lean(),
    ]);

    return sendSuccess(res, { providers, plans });
  } catch (err) {
    return next(err);
  }
});

router.get('/pages/:slug', async (req, res, next) => {
  try {
    const slug = String(req.params.slug || '').toLowerCase();
    const page = await Page.findOne({ slug, status: 'published' }).lean();
    if (!page) {
      return sendError(res, 'Page not found', 404);
    }
    return sendSuccess(res, page);
  } catch (err) {
    return next(err);
  }
});

const subscribeSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  market: z.enum(['us', 'in']).optional().default('us'),
  source: z.string().max(60).optional().default('footer'),
});

router.post('/subscribe', subscribeRateLimiter, validateBody(subscribeSchema), async (req, res, next) => {
  try {
    const { email, market, source } = req.body;
    const existing = await Subscriber.findOne({ email: email.toLowerCase() });
    if (existing) {
      existing.status = 'active';
      existing.market = market;
      await existing.save();
      return sendSuccess(res, { email: existing.email }, 'You are subscribed to Haus of Stack updates!');
    }

    const created = await Subscriber.create({
      email: email.toLowerCase(),
      market,
      source,
    });
    return sendSuccess(res, { email: created.email }, 'Thanks for subscribing!', 201);
  } catch (err) {
    return next(err);
  }
});

const contactSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(120),
  email: z.string().email('Please enter a valid email address'),
  subject: z.string().min(2).max(200).optional().default('General inquiry'),
  message: z.string().min(10, 'Message must be at least 10 characters').max(4000),
});

router.post('/contact', contactRateLimiter, validateBody(contactSchema), async (req, res, next) => {
  try {
    const created = await ContactMessage.create(req.body);
    return sendSuccess(
      res,
      { id: created._id },
      'Message received! Our editorial team will reply shortly.',
      201
    );
  } catch (err) {
    return next(err);
  }
});

export default router;
