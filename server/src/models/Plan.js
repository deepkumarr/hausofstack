import mongoose from 'mongoose';

const termPriceSchema = new mongoose.Schema(
  {
    price: { type: Number, required: true, min: 0 },
    originalPrice: { type: Number, default: 0, min: 0 },
    discountPct: { type: Number, default: 0, min: 0, max: 99 },
  },
  { _id: false }
);

const marketPricingSchema = new mongoose.Schema(
  {
    currency: { type: String, default: 'USD' },
    symbol: { type: String, default: '$' },
    terms: {
      1: { type: termPriceSchema, default: () => ({ price: 0, originalPrice: 0, discountPct: 0 }) },
      12: { type: termPriceSchema, default: () => ({ price: 0, originalPrice: 0, discountPct: 0 }) },
      24: { type: termPriceSchema, default: () => ({ price: 0, originalPrice: 0, discountPct: 0 }) },
      48: { type: termPriceSchema, default: () => ({ price: 0, originalPrice: 0, discountPct: 0 }) },
    },
  },
  { _id: false }
);

const planSchema = new mongoose.Schema(
  {
    provider: { type: mongoose.Schema.Types.ObjectId, ref: 'Provider', required: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    kindLabel: { type: String, default: 'Managed Hosting', trim: true },
    tagline: { type: String, default: '', trim: true, maxlength: 220 },
    bestFor: { type: String, default: '', trim: true, maxlength: 160 },
    badge: { type: String, default: '', trim: true, maxlength: 60 },
    imageUrl: { type: String, default: '' },
    features: [{ type: String, trim: true }],
    pricing: {
      us: { type: marketPricingSchema, default: () => ({ currency: 'USD', symbol: '$' }) },
      in: { type: marketPricingSchema, default: () => ({ currency: 'INR', symbol: '₹' }) },
    },
    affiliateSlug: { type: String, default: '', trim: true },
    isFeatured: { type: Boolean, default: false },
    showOnHome: { type: Boolean, default: true },
    markets: {
      type: [{ type: String, enum: ['us', 'in'] }],
      default: ['us', 'in'],
    },
    order: { type: Number, default: 0, index: true },
  },
  { timestamps: true }
);

export default mongoose.model('Plan', planSchema);
