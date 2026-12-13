import mongoose from 'mongoose';

const featureCardSchema = new mongoose.Schema(
  {
    icon: { type: String, default: 'gauge' },
    title: { type: String, required: true, trim: true },
    body: { type: String, required: true, trim: true },
    source: { type: String, default: '' },
    variant: { type: String, enum: ['light', 'dark'], default: 'light' },
  },
  { _id: false }
);

const faqSchema = new mongoose.Schema(
  {
    question: { type: String, required: true, trim: true },
    answer: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const sectionOrderSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    label: { type: String, required: true },
    visible: { type: Boolean, default: true },
  },
  { _id: false }
);

const homeConfigSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'default', unique: true },
    hero: {
      eyebrow: { type: String, default: 'INDEPENDENT HOSTING BENCHMARKS' },
      headline: { type: String, default: 'Find the right web hosting for your stack.' },
      subtext: {
        type: String,
        default:
          'Independent hosting reviews, real-world TTFB benchmarks, renewal price breakdowns, and practical setup guides — starting with Hostinger.',
      },
      primaryCtaLabel: { type: String, default: 'Explore Hosting Deals' },
      primaryCtaHref: { type: String, default: '/compare' },
      secondaryCtaLabel: { type: String, default: 'Read Hostinger Review' },
      secondaryCtaHref: { type: String, default: '/reviews/hostinger-review-2026' },
      showArtwork: { type: Boolean, default: true },
    },
    featuredPostId: { type: mongoose.Schema.Types.ObjectId, ref: 'Post', default: null },
    featuredPlanIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Plan' }],
    offersTitle: { type: String, default: 'Top verified hosting offers' },
    offersSubtitle: {
      type: String,
      default: 'Transparent intro vs renewal pricing across billing terms.',
    },
    trustTitle: { type: String, default: 'Why trust Haus of Stack' },
    trustSubtitle: {
      type: String,
      default: 'Every benchmark runs on live production nodes we pay for ourselves.',
    },
    featureCards: [featureCardSchema],
    latestTitle: { type: String, default: 'Latest reviews & setup guides' },
    comparisonTitle: { type: String, default: 'Compare plans by billing term' },
    comparisonSubtitle: {
      type: String,
      default: 'Switch billing commitment to see true effective monthly cost.',
    },
    faqsTitle: { type: String, default: 'Hosting questions, answered' },
    faqs: [faqSchema],
    banner: {
      eyebrow: { type: String, default: 'EDITOR PICK • 2026' },
      title: { type: String, default: 'Launch faster on NVMe LiteSpeed infrastructure' },
      body: {
        type: String,
        default:
          'Get up to 78% off Hostinger Business & Cloud Startup plans with free domain, SSL, and automated weekly backups.',
      },
      ctaLabel: { type: String, default: 'Claim Hostinger Deal' },
      ctaHref: { type: String, default: '/go/hostinger' },
      affiliateSlug: { type: String, default: 'hostinger' },
    },
    sectionsOrder: {
      type: [sectionOrderSchema],
      default: [
        { id: 'hero', label: 'Hero & Stack Artwork', visible: true },
        { id: 'featured', label: 'Featured Article', visible: true },
        { id: 'offers', label: 'Hosting Offers Grid', visible: true },
        { id: 'trust', label: 'Why Trust Us / How We Test', visible: true },
        { id: 'latest', label: 'Latest Articles Grid', visible: true },
        { id: 'pricing', label: 'Plan Comparison Strip', visible: true },
        { id: 'faqs', label: 'FAQ Accordion', visible: true },
        { id: 'banner', label: 'Affiliate CTA Banner', visible: true },
      ],
    },
  },
  { timestamps: true }
);

export default mongoose.model('HomeConfig', homeConfigSchema);
