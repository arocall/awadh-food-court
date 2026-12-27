import dotenv from 'dotenv';
import crypto from 'crypto';

dotenv.config();

const isProd = process.env.NODE_ENV === 'production';

// Generate an ephemeral fallback ONLY in local dev if JWT_SECRET wasn't set yet,
// so local dev never crashes with an opaque error while prod stays strictly secured.
const devFallbackSecret = crypto.randomBytes(32).toString('hex');

if (!process.env.JWT_SECRET) {
  if (isProd) {
    console.error('[CONFIG ERROR] JWT_SECRET is missing in production environment variables.');
  } else {
    console.warn('[CONFIG WARN] JWT_SECRET not set in .env — using a temporary dev secret. Sessions reset on restart.');
  }
}

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd,
  port: Number(process.env.PORT) || 5000,
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  mongoUri: process.env.MONGO_URI || '',
  jwtSecret: process.env.JWT_SECRET || (isProd ? '' : devFallbackSecret),
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
    apiKey: process.env.CLOUDINARY_API_KEY || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET || '',
    folder: process.env.CLOUDINARY_FOLDER || 'royal-stalls',
  },
  adminSeed: {
    username: (process.env.ADMIN_USERNAME || 'admin').trim().toLowerCase(),
    email: (process.env.ADMIN_EMAIL || 'admin@example.com').trim().toLowerCase(),
    password: process.env.ADMIN_PASSWORD || '',
    autoSeed: String(process.env.AUTO_SEED_ADMIN || '').toLowerCase() === 'true',
  },
};

export function isCloudinaryConfigured() {
  return Boolean(
    env.cloudinary.cloudName &&
      env.cloudinary.apiKey &&
      env.cloudinary.apiSecret &&
      !env.cloudinary.cloudName.startsWith('your_')
  );
}

export function isMongoConfigured() {
  return Boolean(env.mongoUri && !env.mongoUri.includes('<username>'));
}
