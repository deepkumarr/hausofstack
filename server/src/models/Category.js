import mongoose from 'mongoose';

const categorySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    description: { type: String, default: '', maxlength: 400 },
    color: { type: String, default: '#6B46E5' },
    icon: { type: String, default: 'layers' },
  },
  { timestamps: true }
);

export default mongoose.model('Category', categorySchema);
