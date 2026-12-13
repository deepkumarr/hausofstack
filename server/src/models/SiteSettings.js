import mongoose from 'mongoose';

const siteSettingsSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'default', unique: true },
    siteName: { type: String, default: 'Haus of Stack', trim: true },
    tagline: {
      type: String,
      default: 'Haus of Stack — Find the Right Web Hosting for Your Website',
      trim: true,
    },
    logoLightUrl: { type: String, default: '' },
    logoDarkUrl: { type: String, default: '' },
    faviconUrl: { type: String, default: '' },
    defaultSeoTitle: {
      type: String,
      default: 'Haus of Stack — Find the Right Web Hosting for Your Website',
    },
    defaultSeoDescription: {
      type: String,
      default:
        'Independent hosting reviews, plan breakdowns and practical setup guides to help you choose the right web hosting, starting with Hostinger.',
    },
    defaultOgImage: { type: String, default: '' },
    ga4Id: { type: String, default: '' },
    gtmId: { type: String, default: '' },
    themeColors: {
      ink: { type: String, default: '#151515' },
      ink2: { type: String, default: '#1f1f1f' },
      ivory: { type: String, default: '#F3F1EB' },
      lime: { type: String, default: '#C8F03C' },
      lime2: { type: String, default: '#B4DF1E' },
      violet: { type: String, default: '#6B46E5' },
    },
    defaultMarket: { type: String, enum: ['us', 'in'], default: 'us' },
    enabledMarkets: {
      type: [{ type: String, enum: ['us', 'in'] }],
      default: ['us', 'in'],
    },
    affiliateDisclosure: {
      type: String,
      default:
        'Disclosure: Some links on this page are affiliate links. If you sign up through them, Haus of Stack may earn a commission at zero extra cost to you. Our rankings and benchmark scores remain 100% independent.',
    },
    customHeadScripts: { type: String, default: '' },
    robotsExtras: { type: String, default: '' },
    maintenanceMode: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.model('SiteSettings', siteSettingsSchema);
