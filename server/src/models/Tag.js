import mongoose from 'mongoose';

const tagSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    description: { type: String, default: '', maxlength: 300 },
    color: { type: String, default: '#C8F03C' },
  },
  { timestamps: true }
);

export default mongoose.model('Tag', tagSchema);
