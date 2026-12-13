import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import multer from 'multer';
import sharp from 'sharp';
import { v2 as cloudinary } from 'cloudinary';
import { env } from '../config/env.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const UPLOADS_DIR = path.resolve(__dirname, '../../uploads');

const ALLOWED_MIMES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/avif',
  'image/svg+xml',
]);

export const uploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: env.maxUploadMb * 1024 * 1024,
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIMES.has(file.mimetype)) {
      return cb(new Error('Unsupported image format. Allowed: JPG, PNG, WebP, GIF, AVIF, SVG.'));
    }
    return cb(null, true);
  },
});

export async function processAndStoreImage(file) {
  const extMap = {
    'image/jpeg': '.jpg',
    'image/png': '.png',
    'image/webp': '.webp',
    'image/gif': '.gif',
    'image/avif': '.avif',
    'image/svg+xml': '.svg',
  };
  const ext = extMap[file.mimetype] || '.bin';
  const baseId = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}`;
  const filename = `${baseId}${ext}`;

  if (
    env.uploadDriver === 'cloudinary' &&
    env.cloudinary.cloudName &&
    env.cloudinary.apiKey &&
    env.cloudinary.apiSecret
  ) {
    cloudinary.config({
      cloud_name: env.cloudinary.cloudName,
      api_key: env.cloudinary.apiKey,
      api_secret: env.cloudinary.apiSecret,
    });

    const uploaded = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        { folder: 'hausofstack', resource_type: 'image' },
        (err, result) => {
          if (err) reject(err);
          else resolve(result);
        }
      );
      stream.end(file.buffer);
    });

    return {
      filename: uploaded.public_id,
      url: uploaded.secure_url,
      webpUrl: uploaded.secure_url.replace(/\.[a-z0-9]+$/i, '.webp'),
      variants: {
        sm: uploaded.secure_url,
        md: uploaded.secure_url,
      },
      width: uploaded.width || 0,
      height: uploaded.height || 0,
      driver: 'cloudinary',
      publicId: uploaded.public_id,
    };
  }

  await fs.mkdir(UPLOADS_DIR, { recursive: true });

  if (file.mimetype === 'image/svg+xml') {
    const targetPath = path.join(UPLOADS_DIR, filename);
    await fs.writeFile(targetPath, file.buffer);
    return {
      filename,
      url: `/uploads/${filename}`,
      webpUrl: `/uploads/${filename}`,
      variants: { sm: `/uploads/${filename}`, md: `/uploads/${filename}` },
      width: 0,
      height: 0,
      driver: 'local',
      publicId: '',
    };
  }

  const image = sharp(file.buffer).rotate();
  const metadata = await image.metadata();

  const originalPath = path.join(UPLOADS_DIR, filename);
  await fs.writeFile(originalPath, file.buffer);

  const webpName = `${baseId}.webp`;
  const smName = `${baseId}-sm.webp`;
  const mdName = `${baseId}-md.webp`;

  await sharp(file.buffer)
    .rotate()
    .webp({ quality: 84 })
    .toFile(path.join(UPLOADS_DIR, webpName));

  await sharp(file.buffer)
    .rotate()
    .resize({ width: 480, withoutEnlargement: true })
    .webp({ quality: 80 })
    .toFile(path.join(UPLOADS_DIR, smName));

  await sharp(file.buffer)
    .rotate()
    .resize({ width: 960, withoutEnlargement: true })
    .webp({ quality: 82 })
    .toFile(path.join(UPLOADS_DIR, mdName));

  return {
    filename,
    url: `/uploads/${filename}`,
    webpUrl: `/uploads/${webpName}`,
    variants: {
      sm: `/uploads/${smName}`,
      md: `/uploads/${mdName}`,
    },
    width: metadata.width || 0,
    height: metadata.height || 0,
    driver: 'local',
    publicId: '',
  };
}

export async function removeStoredMedia(media) {
  if (!media) return;
  if (media.driver === 'cloudinary' && media.publicId) {
    try {
      await cloudinary.uploader.destroy(media.publicId);
    } catch (err) {
      console.error('[cloudinary] delete error:', err.message);
    }
    return;
  }

  const urls = [media.url, media.webpUrl, media.variants?.sm, media.variants?.md].filter(Boolean);
  const uniqueNames = new Set(urls.map((u) => path.basename(u)));
  for (const name of uniqueNames) {
    try {
      await fs.unlink(path.join(UPLOADS_DIR, name));
    } catch {
      // Ignore missing files on cleanup
    }
  }
}
