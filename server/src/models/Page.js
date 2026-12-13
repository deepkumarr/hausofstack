import mongoose from 'mongoose';

const pageSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 180 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    pageType: { type: String, enum: ['standard', 'contact'], default: 'standard' },
    contentHtml: { type: String, default: '' },
    status: { type: String, enum: ['draft', 'published'], default: 'published', index: true },
    seo: {
      title: { type: String, default: '' },
      description: { type: String, default: '' },
      ogImage: { type: String, default: '' },
      canonical: { type: String, default: '' },
      noindex: { type: Boolean, default: false },
    },
  },
  { timestamps: true }
);

export default mongoose.model('Page', pageSchema);
