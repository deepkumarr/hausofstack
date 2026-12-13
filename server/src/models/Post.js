import mongoose from 'mongoose';

const reviewPlanSchema = new mongoose.Schema(
  {
    name: { type: String, trim: true, required: true },
    price: { type: String, trim: true, default: '' },
    term: { type: String, trim: true, default: '/mo' },
    specs: { type: String, trim: true, default: '' },
    highlight: { type: Boolean, default: false },
  },
  { _id: false }
);

const faqItemSchema = new mongoose.Schema(
  {
    question: { type: String, trim: true, required: true },
    answer: { type: String, trim: true, required: true },
  },
  { _id: false }
);

const postSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ['blog', 'review', 'guide'], default: 'blog', index: true },
    title: { type: String, required: true, trim: true, maxlength: 220 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    excerpt: { type: String, default: '', maxlength: 600 },
    contentHtml: { type: String, default: '' },
    coverImage: { type: String, default: '' },
    coverImageAlt: { type: String, default: '' },
    coverImageWidth: { type: Number, default: 1200 },
    coverImageHeight: { type: Number, default: 675 },
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', default: null },
    tags: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Tag' }],
    tagNames: [{ type: String, trim: true }],
    authorName: { type: String, default: 'Haus of Stack Editorial', trim: true },
    authorRole: { type: String, default: 'Infrastructure & Hosting Analyst', trim: true },
    status: {
      type: String,
      enum: ['draft', 'published', 'scheduled'],
      default: 'draft',
      index: true,
    },
    publishedAt: { type: Date, default: null, index: true },
    lastUpdatedAt: { type: Date, default: Date.now },
    featured: { type: Boolean, default: false, index: true },
    showOnHome: { type: Boolean, default: true },
    markets: {
      type: [{ type: String, enum: ['us', 'in'] }],
      default: ['us', 'in'],
    },
    readingTime: { type: Number, default: 4 },
    views: { type: Number, default: 0 },
    seo: {
      title: { type: String, default: '' },
      description: { type: String, default: '' },
      ogImage: { type: String, default: '' },
      canonical: { type: String, default: '' },
      noindex: { type: Boolean, default: false },
    },
    review: {
      providerName: { type: String, default: '' },
      rating: { type: Number, min: 0, max: 5, default: 4.5 },
      pros: [{ type: String, trim: true }],
      cons: [{ type: String, trim: true }],
      verdict: { type: String, default: '' },
      affiliateSlug: { type: String, default: '' },
      ctaLabel: { type: String, default: 'Visit host' },
      plans: [reviewPlanSchema],
    },
    faqs: [faqItemSchema],
    relatedPosts: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Post' }],
    isDeleted: { type: Boolean, default: false, index: true },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

postSchema.index({ status: 1, isDeleted: 1, publishedAt: -1 });
postSchema.index({ type: 1, status: 1, isDeleted: 1, publishedAt: -1 });
postSchema.index({
  title: 'text',
  excerpt: 'text',
  contentHtml: 'text',
  tagNames: 'text',
});

export default mongoose.model('Post', postSchema);
