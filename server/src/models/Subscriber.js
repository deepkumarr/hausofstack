import mongoose from 'mongoose';

const subscriberSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    market: { type: String, enum: ['us', 'in'], default: 'us' },
    source: { type: String, default: 'footer' },
    status: { type: String, enum: ['active', 'unsubscribed'], default: 'active' },
  },
  { timestamps: true }
);

export default mongoose.model('Subscriber', subscriberSchema);
