import mongoose from 'mongoose';

const mediaSchema = new mongoose.Schema(
  {
    filename: { type: String, required: true },
    originalName: { type: String, required: true },
    title: { type: String, default: '' },
    altText: { type: String, default: '' },
    mimeType: { type: String, required: true },
    size: { type: Number, required: true },
    width: { type: Number, default: 0 },
    height: { type: Number, default: 0 },
    url: { type: String, required: true },
    webpUrl: { type: String, default: '' },
    variants: {
      sm: { type: String, default: '' },
      md: { type: String, default: '' },
    },
    driver: { type: String, enum: ['local', 'cloudinary'], default: 'local' },
    publicId: { type: String, default: '' },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

export default mongoose.model('Media', mediaSchema);
