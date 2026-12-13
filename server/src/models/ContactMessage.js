import mongoose from 'mongoose';

const contactMessageSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, lowercase: true, trim: true },
    subject: { type: String, default: 'General inquiry', trim: true, maxlength: 200 },
    message: { type: String, required: true, trim: true, maxlength: 4000 },
    status: { type: String, enum: ['unread', 'read'], default: 'unread', index: true },
  },
  { timestamps: true }
);

export default mongoose.model('ContactMessage', contactMessageSchema);
