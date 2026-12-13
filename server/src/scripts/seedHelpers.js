import User from '../models/User.js';
import Category from '../models/Category.js';
import Tag from '../models/Tag.js';
import Provider from '../models/Provider.js';
import Plan from '../models/Plan.js';
import AffiliateLink from '../models/AffiliateLink.js';
import Post from '../models/Post.js';
import Page from '../models/Page.js';
import HomeConfig from '../models/HomeConfig.js';
import NavigationConfig from '../models/NavigationConfig.js';
import SiteSettings from '../models/SiteSettings.js';
import { env } from '../config/env.js';
import { calculateReadingTime } from '../utils/sanitize.js';

export async function ensureAdminUser({ quiet = false } = {}) {
  const email = env.adminEmail.toLowerCase().trim();
  let user = await User.findOne({ email });
  if (!user) {
    const passwordHash = await User.hashPassword(env.adminPassword);
    user = await User.create({
      name: env.adminName,
      email,
      passwordHash,
      role: 'admin',
      isActive: true,
      bio: 'Lead infrastructure reviewer & publisher at Haus of Stack.',
    });
    if (!quiet) console.log(`[seed] Created admin user: ${email}`);
  } else if (!quiet) {
    console.log(`[seed] Admin user already exists: ${email}`);
  }
  return user;
}

export async function seedAll({ quiet = false } = {}) {
  await ensureAdminUser({ quiet });

  const existingPosts = await Post.countDocuments();
  if (existingPosts > 0) {
    if (!quiet) console.log('[seed] Database already contains content, skipping sample seed.');
    return;
  }

  // Categories
  const categories = await Category.insertMany([
    {
      name: 'Hosting Reviews',
      slug: 'hosting-reviews',
      description: 'Hands-on uptime, TTFB, and renewal pricing reviews.',
      color: '#6B46E5',
      icon: 'star',
    },
    {
      name: 'Setup Guides',
      slug: 'setup-guides',
      description: 'Step-by-step WordPress, DNS, SSL, and LiteSpeed tutorials.',
      color: '#16A34A',
      icon: 'terminal',
    },
    {
      name: 'Pricing & Deals',
      slug: 'pricing-deals',
      description: 'Intro vs renewal math and verified coupon breakdowns.',
      color: '#C8F03C',
      icon: 'tag',
    },
    {
      name: 'Benchmarks',
      slug: 'benchmarks',
      description: 'Load testing, global TTFB, and Core Web Vitals telemetry.',
      color: '#0EA5E9',
      icon: 'gauge',
    },
  ]);

  const catMap = Object.fromEntries(categories.map((c) => [c.slug, c]));

  // Tags
  const tags = await Tag.insertMany([
    { name: 'Hostinger', slug: 'hostinger', color: '#6B46E5' },
    { name: 'WordPress', slug: 'wordpress', color: '#2563EB' },
    { name: 'LiteSpeed', slug: 'litespeed', color: '#C8F03C' },
    { name: 'Cloud Hosting', slug: 'cloud-hosting', color: '#0EA5E9' },
    { name: 'Renewal Pricing', slug: 'renewal-pricing', color: '#F59E0B' },
    { name: 'Cloudways', slug: 'cloudways', color: '#10B981' },
  ]);
  const tagMap = Object.fromEntries(tags.map((t) => [t.slug, t]));

  // Providers
  const [hostinger, cloudways] = await Provider.insertMany([
    {
      name: 'Hostinger',
      slug: 'hostinger',
      brandColor: '#6B46E5',
      websiteUrl: 'https://www.hostinger.com',
      description:
        'LiteSpeed-powered managed web & cloud hosting with aggressive 48-month intro pricing and global NVMe nodes including US & India.',
      affiliateSlug: 'hostinger',
      markets: ['us', 'in'],
      order: 0,
    },
    {
      name: 'Cloudways',
      slug: 'cloudways',
      brandColor: '#2563EB',
      websiteUrl: 'https://www.cloudways.com',
      description:
        'Pay-as-you-go managed cloud platform running on DigitalOcean, Vultr, and AWS with transparent monthly billing.',
      affiliateSlug: 'cloudways',
      markets: ['us', 'in'],
      order: 1,
    },
  ]);

  // Affiliate Links (never exposed in public JSON — routed through /go/:slug)
  await AffiliateLink.insertMany([
    {
      slug: 'hostinger',
      name: 'Hostinger General Deal',
      product: 'Hostinger Managed Hosting',
      provider: hostinger._id,
      destinations: {
        us: 'https://www.hostinger.com/web-hosting',
        in: 'https://www.hostinger.in/web-hosting',
      },
      isActive: true,
      clicksCount: 142,
    },
    {
      slug: 'hostinger-cloud',
      name: 'Hostinger Cloud Startup',
      product: 'Hostinger Cloud Startup',
      provider: hostinger._id,
      destinations: {
        us: 'https://www.hostinger.com/cloud-hosting',
        in: 'https://www.hostinger.in/cloud-hosting',
      },
      isActive: true,
      clicksCount: 89,
    },
    {
      slug: 'cloudways',
      name: 'Cloudways DigitalOcean',
      product: 'Cloudways Managed Cloud',
      provider: cloudways._id,
      destinations: {
        us: 'https://www.cloudways.com/en/managed-cloud-hosting.php',
        in: 'https://www.cloudways.com/en/managed-cloud-hosting.php',
      },
      isActive: true,
      clicksCount: 64,
    },
  ]);

  // Plans
  const plans = await Plan.insertMany([
    {
      provider: hostinger._id,
      name: 'Hostinger Business',
      kindLabel: 'NVMe Shared / Managed WP',
      tagline: 'Best all-rounder for growing WordPress sites, stores, and client builds.',
      bestFor: 'Small businesses & WooCommerce',
      badge: 'Best Value',
      features: [
        '100 websites & 200 GB NVMe storage',
        'LiteSpeed Enterprise + Object Cache',
        'Daily automated backups + free domain (1st yr)',
        'US, EU, & Mumbai data centers',
      ],
      pricing: {
        us: {
          currency: 'USD',
          symbol: '$',
          terms: {
            1: { price: 13.99, originalPrice: 16.99, discountPct: 18 },
            12: { price: 4.99, originalPrice: 13.99, discountPct: 64 },
            24: { price: 4.49, originalPrice: 13.99, discountPct: 68 },
            48: { price: 3.99, originalPrice: 13.99, discountPct: 71 },
          },
        },
        in: {
          currency: 'INR',
          symbol: '₹',
          terms: {
            1: { price: 699, originalPrice: 899, discountPct: 22 },
            12: { price: 329, originalPrice: 699, discountPct: 53 },
            24: { price: 279, originalPrice: 699, discountPct: 60 },
            48: { price: 249, originalPrice: 699, discountPct: 64 },
          },
        },
      },
      affiliateSlug: 'hostinger',
      isFeatured: true,
      showOnHome: true,
      markets: ['us', 'in'],
      order: 0,
    },
    {
      provider: hostinger._id,
      name: 'Hostinger Cloud Startup',
      kindLabel: 'Isolated Cloud Resources',
      tagline: 'Dedicated IP, 3 GB RAM, and 2 CPU cores without managing Linux SSH.',
      bestFor: 'High-traffic stores & agencies',
      badge: '75% Off 48m',
      features: [
        '300 websites & 200 GB NVMe storage',
        'Dedicated IPv4 + 100 PHP workers',
        'Free CDN + Priority 24/7 live support',
        'Zero sysadmin maintenance required',
      ],
      pricing: {
        us: {
          currency: 'USD',
          symbol: '$',
          terms: {
            1: { price: 25.99, originalPrice: 29.99, discountPct: 13 },
            12: { price: 11.99, originalPrice: 25.99, discountPct: 54 },
            24: { price: 9.99, originalPrice: 25.99, discountPct: 62 },
            48: { price: 7.99, originalPrice: 25.99, discountPct: 69 },
          },
        },
        in: {
          currency: 'INR',
          symbol: '₹',
          terms: {
            1: { price: 1499, originalPrice: 1899, discountPct: 21 },
            12: { price: 899, originalPrice: 1499, discountPct: 40 },
            24: { price: 749, originalPrice: 1499, discountPct: 50 },
            48: { price: 649, originalPrice: 1499, discountPct: 57 },
          },
        },
      },
      affiliateSlug: 'hostinger-cloud',
      isFeatured: true,
      showOnHome: true,
      markets: ['us', 'in'],
      order: 1,
    },
    {
      provider: cloudways._id,
      name: 'Cloudways DO 2GB',
      kindLabel: 'Pay-As-You-Go Cloud',
      tagline: 'Flat monthly pricing with zero 48-month lock-in or renewal shock.',
      bestFor: 'Developers & predictable billing',
      badge: 'No Lock-In',
      features: [
        '2 GB RAM / 1 vCPU / 50 GB NVMe',
        'DigitalOcean or Vultr High-Frequency',
        'Built-in Breeze + Redis object caching',
        'No intro-to-renewal price jump',
      ],
      pricing: {
        us: {
          currency: 'USD',
          symbol: '$',
          terms: {
            1: { price: 28.0, originalPrice: 28.0, discountPct: 0 },
            12: { price: 28.0, originalPrice: 28.0, discountPct: 0 },
            24: { price: 28.0, originalPrice: 28.0, discountPct: 0 },
            48: { price: 28.0, originalPrice: 28.0, discountPct: 0 },
          },
        },
        in: {
          currency: 'INR',
          symbol: '₹',
          terms: {
            1: { price: 2350, originalPrice: 2350, discountPct: 0 },
            12: { price: 2350, originalPrice: 2350, discountPct: 0 },
            24: { price: 2350, originalPrice: 2350, discountPct: 0 },
            48: { price: 2350, originalPrice: 2350, discountPct: 0 },
          },
        },
      },
      affiliateSlug: 'cloudways',
      isFeatured: false,
      showOnHome: true,
      markets: ['us', 'in'],
      order: 2,
    },
  ]);

  // 6 Sample Articles / Reviews / Guides
  const now = Date.now();
  const samplePostsRaw = [
    {
      type: 'review',
      title: 'Hostinger Review 2026: Real TTFB, Renewal Math & Who Should Skip It',
      slug: 'hostinger-review-2026',
      excerpt:
        'We ran a 90-day live WordPress benchmark on Hostinger Business and Cloud Startup across US East and Mumbai nodes. Here is what actually holds up—and what renews higher.',
      coverImage:
        'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=1200&q=80',
      coverImageAlt: 'Server rack lights inside a modern data center',
      category: catMap['hosting-reviews']._id,
      tags: [tagMap.hostinger._id, tagMap.wordpress._id, tagMap.litespeed._id],
      tagNames: ['Hostinger', 'WordPress', 'LiteSpeed'],
      status: 'published',
      publishedAt: new Date(now - 2 * 86400000),
      featured: true,
      showOnHome: true,
      markets: ['us', 'in'],
      views: 4280,
      review: {
        providerName: 'Hostinger',
        rating: 4.7,
        pros: [
          'Sub-220ms cached TTFB on LiteSpeed Enterprise',
          'Clean hPanel UX that avoids bloated cPanel upsells',
          'Data centers in both US East/West and Mumbai (IN)',
          'Generous NVMe storage even on mid-tier plans',
        ],
        cons: [
          'Lowest advertised monthly rate requires 48-month prepay',
          'No phone support (24/7 live chat only)',
        ],
        verdict:
          'Hostinger remains the strongest price-to-performance choice for WordPress sites and small WooCommerce stores—provided you lock in at least 24 months and budget for year-two/year-five renewal.',
        affiliateSlug: 'hostinger',
        ctaLabel: 'Check Hostinger Plans',
        plans: [
          { name: 'Premium', price: '$2.99', term: '/mo (48m)', specs: '100 sites · 100 GB SSD', highlight: false },
          { name: 'Business', price: '$3.99', term: '/mo (48m)', specs: '100 sites · 200 GB NVMe · Daily backups', highlight: true },
          { name: 'Cloud Startup', price: '$7.99', term: '/mo (48m)', specs: '300 sites · 3 GB RAM · Dedicated IP', highlight: false },
        ],
      },
      faqs: [
        {
          question: 'Does Hostinger include a free domain on all plans?',
          answer:
            'Yes, annual and multi-year Premium, Business, and Cloud plans include a free domain registration for the first year.',
        },
        {
          question: 'Which Hostinger data center is fastest for India and US traffic?',
          answer:
            'Choose Mumbai for Indian audiences and US East (Boston/Asheville) paired with Cloudflare or Hostinger CDN for global visitors.',
        },
      ],
      contentHtml: `
        <h2>How we tested Hostinger over 90 days</h2>
        <p>Marketing pages promise 99.9% uptime and "blazing speed," so we provisioned a real <strong>Hostinger Business</strong> instance running WordPress 6.7, WooCommerce, and 25 sample products—paid out of pocket with zero vendor tuning.</p>
        <h2>Global TTFB &amp; LiteSpeed cache performance</h2>
        <p>With LiteSpeed Cache and Redis object caching enabled inside hPanel, cached HTML responses averaged <strong>165ms from US East</strong> and <strong>190ms from Mumbai</strong>. Uncached PHP checkout requests stayed under 540ms up to 50 concurrent virtual users.</p>
        <h3>Uptime &amp; load stability</h3>
        <p>Over 90 days of 60-second HTTP probes, Hostinger recorded <strong>99.98% uptime</strong> with two sub-3-minute maintenance windows.</p>
        <h2>The renewal pricing reality check</h2>
        <p>Hostinger's headline pricing assumes a 48-month commitment. When that initial term ends, Business renews closer to standard industry rates. Even factoring in renewal, the 4-year total cost of ownership beats comparable managed hosts by 40%–55%.</p>
      `,
    },
    {
      type: 'guide',
      title: 'How to Set Up Hostinger WordPress + LiteSpeed Cache in 15 Minutes',
      slug: 'hostinger-wordpress-litespeed-setup-guide',
      excerpt:
        'A clean, no-fluff walkthrough: DNS records, free SSL enforcement, PHP 8.3 tuning, and optimal LiteSpeed Cache presets.',
      coverImage:
        'https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=1200&q=80',
      coverImageAlt: 'Developer workstation configuring server settings',
      category: catMap['setup-guides']._id,
      tags: [tagMap.hostinger._id, tagMap.wordpress._id, tagMap.litespeed._id],
      tagNames: ['Hostinger', 'WordPress', 'LiteSpeed'],
      status: 'published',
      publishedAt: new Date(now - 5 * 86400000),
      featured: false,
      showOnHome: true,
      markets: ['us', 'in'],
      views: 3120,
      contentHtml: `
        <h2>1. Pick the right region during onboarding</h2>
        <p>Select the data center closest to your buyers—not necessarily where you sit. If 80% of traffic is in India, pick Mumbai; for North America, pick US East.</p>
        <h2>2. Enforce HTTPS and PHP 8.3</h2>
        <p>Inside hPanel &rarr; <strong>Advanced &rarr; PHP Configuration</strong>, switch to PHP 8.3 and enable <code>opcache</code>. Then verify Force HTTPS is toggled on under Security &rarr; SSL.</p>
        <h2>3. Configure LiteSpeed Cache without breaking CSS</h2>
        <p>Use the <strong>Recommended</strong> preset first, enable Guest Mode only after verifying mobile layouts, and turn on Object Cache (Redis on Business+ plans) to slash database query latency.</p>
      `,
    },
    {
      type: 'blog',
      title: 'Web Hosting Renewal Traps: How 12, 24, and 48-Month Terms Actually Compare',
      slug: 'web-hosting-renewal-traps-explained',
      excerpt:
        'Introductory "$2.99/mo" banners rarely tell the full 3-year cost story. Here is the exact spreadsheet method we use to evaluate true hosting TCO.',
      coverImage:
        'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1200&q=80',
      coverImageAlt: 'Analytics chart comparing multi-year hosting pricing',
      category: catMap['pricing-deals']._id,
      tags: [tagMap['renewal-pricing']._id, tagMap.hostinger._id],
      tagNames: ['Renewal Pricing', 'Hostinger'],
      status: 'published',
      publishedAt: new Date(now - 8 * 86400000),
      featured: false,
      showOnHome: true,
      markets: ['us', 'in'],
      views: 2490,
      contentHtml: `
        <h2>Why month-to-month hosting is usually a bad deal</h2>
        <p>Shared hosts price 1-month billing high to discourage short-term spam signups. On a 1-month cycle, you also lose the free first-year domain registration.</p>
        <h2>Calculate 36-month Total Cost of Ownership (TCO)</h2>
        <p>Always add: <code>(Intro Rate × Intro Months) + (Renewal Rate × Remaining Months) + Domain Renewal</code>. That single number exposes whether a "cheap" host is genuinely affordable in year two.</p>
      `,
    },
    {
      type: 'review',
      title: 'Cloudways Review 2026: Pay-As-You-Go Cloud Without Renewal Shock',
      slug: 'cloudways-review-2026',
      excerpt:
        'Want dedicated DigitalOcean or Vultr NVMe servers without touching SSH or committing for 4 years? Here is where Cloudways shines and where Hostinger wins.',
      coverImage:
        'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1200&q=80',
      coverImageAlt: 'Global cloud network visualization',
      category: catMap['hosting-reviews']._id,
      tags: [tagMap.cloudways._id, tagMap['cloud-hosting']._id, tagMap.wordpress._id],
      tagNames: ['Cloudways', 'Cloud Hosting', 'WordPress'],
      status: 'published',
      publishedAt: new Date(now - 11 * 86400000),
      featured: false,
      showOnHome: true,
      markets: ['us', 'in'],
      views: 1940,
      review: {
        providerName: 'Cloudways',
        rating: 4.5,
        pros: [
          'Transparent monthly billing with zero renewal markup',
          'One-click staging, vertical RAM scaling, and Redis',
          'Choice of DigitalOcean, Vultr, AWS, or GCP',
        ],
        cons: [
          'No built-in email hosting (requires add-on or Google Workspace)',
          'Higher starting monthly price than shared hosts',
        ],
        verdict:
          'Cloudways is ideal once a site outgrows shared hosting or needs predictable monthly agency billing without multi-year lock-in.',
        affiliateSlug: 'cloudways',
        ctaLabel: 'Try Cloudways Free',
        plans: [
          { name: 'DO Standard 1GB', price: '$14', term: '/mo', specs: '1 vCPU · 25 GB SSD', highlight: false },
          { name: 'DO Premium 2GB', price: '$28', term: '/mo', specs: '1 vCPU · 50 GB NVMe', highlight: true },
        ],
      },
      contentHtml: `
        <h2>No contracts, no surprise invoices</h2>
        <p>Unlike traditional hosts that triple prices at renewal, Cloudways charges the same transparent monthly rate from month one to month forty-eight.</p>
        <h2>Performance under concurrency</h2>
        <p>Our 2GB DigitalOcean Premium node handled 120 concurrent WooCommerce requests with zero 502 errors thanks to Varnish + Nginx + Redis.</p>
      `,
    },
    {
      type: 'guide',
      title: 'Cloudflare DNS + SSL Setup for Faster Global Hosting',
      slug: 'cloudflare-dns-ssl-setup-guide',
      excerpt:
        'Cut DNS lookup overhead under 15ms and add edge caching in front of your origin host without breaking WordPress admin sessions.',
      coverImage:
        'https://images.unsplash.com/photo-1544197150-b99a580bb7a8?auto=format&fit=crop&w=1200&q=80',
      coverImageAlt: 'Fiber network cables and server routing hardware',
      category: catMap['setup-guides']._id,
      tags: [tagMap.wordpress._id, tagMap['cloud-hosting']._id],
      tagNames: ['WordPress', 'Cloud Hosting'],
      status: 'published',
      publishedAt: new Date(now - 14 * 86400000),
      featured: false,
      showOnHome: true,
      markets: ['us', 'in'],
      views: 1620,
      contentHtml: `
        <h2>Always use SSL Full (Strict)</h2>
        <p>Never leave Cloudflare on "Flexible" SSL—it creates redirect loops and leaves origin traffic unencrypted. Install an origin certificate on your host and enable <strong>Full (Strict)</strong>.</p>
        <h2>Bypass cache for wp-admin</h2>
        <p>Create a Cache Rule ensuring <code>/wp-admin*</code> and <code>/wp-login.php</code> always bypass edge HTML caching.</p>
      `,
    },
    {
      type: 'blog',
      title: 'Hostinger Cloud vs Cloudways: Which Managed Stack Wins in 2026?',
      slug: 'hostinger-cloud-vs-cloudways-2026',
      excerpt:
        'Both sit around the mid-tier budget mark—one wins on upfront 48-month value and bundled email, the other wins on scaling flexibility.',
      coverImage:
        'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1200&q=80',
      coverImageAlt: 'Close-up of enterprise server circuit board',
      category: catMap.benchmarks._id,
      tags: [tagMap.hostinger._id, tagMap.cloudways._id, tagMap['cloud-hosting']._id],
      tagNames: ['Hostinger', 'Cloudways', 'Cloud Hosting'],
      status: 'published',
      publishedAt: new Date(now - 18 * 86400000),
      featured: false,
      showOnHome: true,
      markets: ['us', 'in'],
      views: 2875,
      contentHtml: `
        <h2>Head-to-head summary</h2>
        <p>Choose <strong>Hostinger Cloud Startup</strong> if you want free domain + email + LiteSpeed Enterprise bundled for a predictable 4-year price. Choose <strong>Cloudways</strong> if you deploy multiple client apps and need hourly scaling.</p>
      `,
    },
  ];

  const postsToInsert = samplePostsRaw.map((p) => ({
    ...p,
    readingTime: calculateReadingTime(p.contentHtml),
    lastUpdatedAt: p.publishedAt,
  }));
  const insertedPosts = await Post.insertMany(postsToInsert);

  // HomeConfig
  await HomeConfig.create({
    key: 'default',
    hero: {
      eyebrow: 'INDEPENDENT HOSTING BENCHMARKS',
      headline: 'Find the right web hosting for your stack.',
      subtext:
        'Independent hosting reviews, real-world TTFB benchmarks, renewal price breakdowns, and practical setup guides — starting with Hostinger.',
      primaryCtaLabel: 'Compare Hosting Plans',
      primaryCtaHref: '/compare',
      secondaryCtaLabel: 'Read Hostinger Review',
      secondaryCtaHref: '/reviews/hostinger-review-2026',
      showArtwork: true,
    },
    featuredPostId: insertedPosts[0]._id,
    featuredPlanIds: plans.map((p) => p._id),
    offersTitle: 'Verified hosting deals & plan breakdowns',
    offersSubtitle: 'Switch markets or billing terms anytime — no hidden renewal surprises.',
    trustTitle: 'Why trust Haus of Stack',
    trustSubtitle: 'Real accounts, live 60-second uptime probes, and full renewal math.',
    featureCards: [
      {
        icon: 'gauge',
        title: 'Live production benchmarks',
        body: 'We buy standard retail hosting plans and run 90-day TTFB, concurrency, and PHP worker stress tests.',
        source: 'Methodology · 60s probe intervals',
        variant: 'light',
      },
      {
        icon: 'calculator',
        title: 'True 36-month TCO math',
        body: 'Intro promos look great on banners. We calculate multi-year renewal totals including domains & backups.',
        source: 'Pricing Audit · US & IN markets',
        variant: 'dark',
      },
      {
        icon: 'shield',
        title: 'Zero paid placements',
        body: 'Affiliate commissions never buy ratings. Weak support or throttling drops a host’s score immediately.',
        source: 'Editorial Independence Charter',
        variant: 'light',
      },
      {
        icon: 'terminal',
        title: 'Practical setup playbooks',
        body: 'Every review is paired with copy-pasteable DNS, SSL, and LiteSpeed Cache guides to get live fast.',
        source: 'Step-by-step stack guides',
        variant: 'dark',
      },
    ],
    latestTitle: 'Latest reviews, benchmarks & guides',
    comparisonTitle: 'Compare hosting plans by billing term',
    comparisonSubtitle: 'Toggle 1, 12, 24, or 48 months to inspect true effective monthly rates.',
    faqsTitle: 'Web hosting questions, answered',
    faqs: [
      {
        question: 'Why does hosting cost less on a 48-month plan than monthly?',
        answer:
          'Providers discount multi-year upfront commitments heavily (often 60%–75%) because customer retention over 2–4 years reduces churn and support acquisition costs.',
      },
      {
        question: 'Is Hostinger good for WordPress and WooCommerce beginners?',
        answer:
          'Yes. Its LiteSpeed Enterprise stack, built-in object caching on Business+, and beginner-friendly hPanel make it one of the fastest entry-to-mid stacks available.',
      },
      {
        question: 'How does Haus of Stack make money?',
        answer:
          'When you click a /go/ link and buy a hosting plan, the provider pays us a referral commission at zero extra cost to you. Our test methodology remains strictly independent.',
      },
      {
        question: 'Can I switch hosting later if my traffic grows?',
        answer:
          'Yes. WordPress migrations to managed cloud hosts like Hostinger Cloud or Cloudways take under 30 minutes using automated migration tools.',
      },
    ],
    banner: {
      eyebrow: 'EDITOR PICK • 2026',
      title: 'Launch on NVMe LiteSpeed infrastructure for up to 71% off',
      body: 'Lock in Hostinger Business or Cloud Startup with free domain registration, SSL, and automated backups.',
      ctaLabel: 'Claim Hostinger Offer',
      ctaHref: '/go/hostinger',
      affiliateSlug: 'hostinger',
    },
  });

  // NavigationConfig
  await NavigationConfig.create({
    key: 'default',
    headerLinks: [
      { label: 'Reviews', href: '/reviews' },
      { label: 'Guides', href: '/guides' },
      { label: 'Compare', href: '/compare' },
      { label: 'Blog', href: '/blog' },
      { label: 'About', href: '/about' },
    ],
    headerCta: {
      label: 'Hosting Deals',
      href: '/compare',
    },
    footerColumns: [
      {
        title: 'Editorial',
        links: [
          { label: 'Hosting Reviews', href: '/reviews' },
          { label: 'Setup Guides', href: '/guides' },
          { label: 'All Articles', href: '/blog' },
          { label: 'Plan Comparison', href: '/compare' },
        ],
      },
      {
        title: 'Top Stacks',
        links: [
          { label: 'Hostinger Review', href: '/reviews/hostinger-review-2026' },
          { label: 'Cloudways Review', href: '/reviews/cloudways-review-2026' },
          { label: 'LiteSpeed Setup', href: '/guides/hostinger-wordpress-litespeed-setup-guide' },
          { label: 'Renewal Math Guide', href: '/blog/web-hosting-renewal-traps-explained' },
        ],
      },
      {
        title: 'Company & Legal',
        links: [
          { label: 'About Us', href: '/about' },
          { label: 'Contact', href: '/contact' },
          { label: 'Affiliate Disclosure', href: '/affiliate-disclosure' },
          { label: 'Privacy Policy', href: '/privacy-policy' },
          { label: 'Terms of Use', href: '/terms' },
        ],
      },
    ],
    socialLinks: [
      { platform: 'github', label: 'GitHub', href: 'https://github.com' },
      { platform: 'x', label: 'X / Twitter', href: 'https://x.com' },
      { platform: 'youtube', label: 'YouTube', href: 'https://youtube.com' },
    ],
    disclosureText:
      'Haus of Stack is reader-supported. When you purchase hosting through our links, we may earn an affiliate commission at no extra cost to you.',
    copyrightText: '© {year} Haus of Stack. Independent web hosting reviews & setup guides.',
  });

  // SiteSettings
  await SiteSettings.create({
    key: 'default',
    siteName: 'Haus of Stack',
    tagline: 'Haus of Stack — Find the Right Web Hosting for Your Website',
    defaultSeoTitle: 'Haus of Stack — Find the Right Web Hosting for Your Website',
    defaultSeoDescription:
      'Independent hosting reviews, plan breakdowns and practical setup guides to help you choose the right web hosting, starting with Hostinger.',
    defaultMarket: 'us',
    enabledMarkets: ['us', 'in'],
  });

  // Static Pages
  await Page.insertMany([
    {
      title: 'About Haus of Stack',
      slug: 'about',
      pageType: 'standard',
      status: 'published',
      contentHtml: `
        <h2>Independent web hosting testing without the fluff</h2>
        <p><strong>Haus of Stack</strong> was built to replace recycled "Top 10 Hosting" listicles with real benchmarks, transparent renewal math, and practical stack tutorials.</p>
        <h3>How we fund our tests</h3>
        <p>We purchase retail hosting accounts anonymously, monitor uptime and TTFB continuously, and earn reader-supported affiliate commissions only when you decide a host fits your project.</p>
      `,
      seo: {
        title: 'About Haus of Stack — Methodology & Editorial Standards',
        description: 'Learn how Haus of Stack benchmarks web hosts independently across US and India regions.',
      },
    },
    {
      title: 'Contact Us',
      slug: 'contact',
      pageType: 'contact',
      status: 'published',
      contentHtml: `
        <h2>Get in touch with our editorial team</h2>
        <p>Have a hosting plan you want us to benchmark, spotted a pricing update, or need help troubleshooting a setup guide? Send us a note below.</p>
      `,
      seo: {
        title: 'Contact Haus of Stack',
        description: 'Reach out to Haus of Stack for corrections, hosting questions, or editorial inquiries.',
      },
    },
    {
      title: 'Affiliate Disclosure',
      slug: 'affiliate-disclosure',
      pageType: 'standard',
      status: 'published',
      contentHtml: `
        <h2>Reader-supported transparency</h2>
        <p>Haus of Stack participates in affiliate marketing programs with web hosting providers including Hostinger and Cloudways. When you click outbound links formatted as <code>/go/...</code> and purchase a service, we may earn a commission at no additional cost to you.</p>
        <p>Commissions never dictate our review ratings, pros/cons lists, or benchmark data.</p>
      `,
    },
    {
      title: 'Privacy Policy',
      slug: 'privacy-policy',
      pageType: 'standard',
      status: 'published',
      contentHtml: `
        <h2>Privacy Policy</h2>
        <p>We respect your privacy. Analytics scripts (such as GA4 or GTM) are only loaded after you grant consent via the cookie banner. Outbound affiliate click logs store an irreversible salted SHA-256 hash rather than raw IP addresses.</p>
      `,
    },
    {
      title: 'Terms of Use',
      slug: 'terms',
      pageType: 'standard',
      status: 'published',
      contentHtml: `
        <h2>Terms of Use</h2>
        <p>All benchmark results, pricing tables, and guides on Haus of Stack are provided for informational purposes. Hosting providers frequently update promotional pricing; always confirm final checkout totals on the provider's site.</p>
      `,
    },
  ]);

  if (!quiet) console.log('[seed] Sample data seeded successfully!');
}
