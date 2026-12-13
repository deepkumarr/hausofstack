import mongoose from 'mongoose';

const clickLogSchema = new mongoose.Schema(
  {
    affiliateLink: { type: mongoose.Schema.Types.ObjectId, ref: 'AffiliateLink', required: true },
    slug: { type: String, required: true, index: true },
    product: { type: String, default: '' },
    offer: { type: String, default: '' },
    placement: { type: String, default: '' },
    plan: { type: String, default: '' },
    market: { type: String, enum: ['us', 'in'], default: 'us', index: true },
    pagePath: { type: String, default: '/' },
    ipHash: { type: String, default: '' },
    userAgent: { type: String, default: '' },
    referer: { type: String, default: '' },
  },
  { timestamps: true }
);

clickLogSchema.index({ createdAt: -1 });
clickLogSchema.index({ slug: 1, createdAt: -1 });

export default mongoose.model('ClickLog', clickLogSchema);
