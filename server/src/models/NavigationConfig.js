import mongoose from 'mongoose';

const navLinkSchema = new mongoose.Schema(
  {
    label: { type: String, required: true, trim: true },
    href: { type: String, required: true, trim: true },
    isExternal: { type: Boolean, default: false },
  },
  { _id: false }
);

const footerColumnSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    links: [navLinkSchema],
  },
  { _id: false }
);

const socialLinkSchema = new mongoose.Schema(
  {
    platform: { type: String, required: true, trim: true },
    label: { type: String, required: true, trim: true },
    href: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const navigationConfigSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'default', unique: true },
    headerLinks: {
      type: [navLinkSchema],
      default: [
        { label: 'Reviews', href: '/reviews' },
        { label: 'Guides', href: '/guides' },
        { label: 'Compare', href: '/compare' },
        { label: 'Blog', href: '/blog' },
        { label: 'About', href: '/about' },
      ],
    },
    headerCta: {
      label: { type: String, default: 'Compare Deals' },
      href: { type: String, default: '/compare' },
    },
    footerColumns: [footerColumnSchema],
    socialLinks: [socialLinkSchema],
    disclosureText: {
      type: String,
      default:
        'Haus of Stack is reader-supported. When you purchase hosting through our links, we may earn an affiliate commission at no extra cost to you.',
    },
    copyrightText: {
      type: String,
      default: '© {year} Haus of Stack. Independent hosting benchmarks & editorial.',
    },
  },
  { timestamps: true }
);

export default mongoose.model('NavigationConfig', navigationConfigSchema);
