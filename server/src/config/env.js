import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const nodeEnv = process.env.NODE_ENV || 'development';
const isProd = nodeEnv === 'production';

if (isProd && !process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET must be defined in production environment.');
}

export const env = {
  nodeEnv,
  isProd,
  port: Number(process.env.PORT || 5000),
  mongodbUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/hausofstack',
  useInMemoryDb: process.env.USE_IN_MEMORY_DB === 'true',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  siteUrl: (process.env.SITE_URL || process.env.CLIENT_URL || 'http://localhost:5173').replace(
    /\/+$/,
    ''
  ),
  corsOrigins: (process.env.CORS_ORIGINS || 'http://localhost:5173,http://localhost:5000')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  jwtSecret: process.env.JWT_SECRET || 'dev-only-insecure-secret-change-in-env',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  cookieDomain: process.env.COOKIE_DOMAIN || undefined,
  ipHashSalt: process.env.IP_HASH_SALT || 'dev-ip-hash-salt',
  adminName: process.env.ADMIN_NAME || 'Haus Admin',
  adminEmail: process.env.ADMIN_EMAIL || 'admin@hausofstack.com',
  adminPassword: process.env.ADMIN_PASSWORD || 'ChangeMe123!',
  uploadDriver: process.env.UPLOAD_DRIVER || 'local',
  maxUploadMb: Number(process.env.MAX_UPLOAD_MB || 5),
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
    apiKey: process.env.CLOUDINARY_API_KEY || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET || '',
  },
};
