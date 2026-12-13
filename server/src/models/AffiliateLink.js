import mongoose from 'mongoose';

const affiliateLinkSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    product: { type: String, default: '', trim: true, maxlength: 120 },
    provider: { type: mongoose.Schema.Types.ObjectId, ref: 'Provider', default: null },
    destinations: {
      us: { type: String, required: true, trim: true },
      in: { type: String, default: '', trim: true },
    },
    isActive: { type: Boolean, default: true },
    clicksCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export default mongoose.model('AffiliateLink', affiliateLinkSchema);
