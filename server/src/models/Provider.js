import mongoose from 'mongoose';

const providerSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    logoUrl: { type: String, default: '' },
    brandColor: { type: String, default: '#6B46E5' },
    websiteUrl: { type: String, default: '' },
    description: { type: String, default: '', maxlength: 500 },
    affiliateSlug: { type: String, default: '', trim: true },
    markets: {
      type: [{ type: String, enum: ['us', 'in'] }],
      default: ['us', 'in'],
    },
    order: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export default mongoose.model('Provider', providerSchema);
