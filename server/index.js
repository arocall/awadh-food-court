import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import compression from 'compression';

import { env, isCloudinaryConfigured, isMongoConfigured } from './config/env.js';
import { connectDB, isDbReady } from './config/db.js';
import { ensureSeedAdmin } from './utils/seedAdmin.js';

import authRoutes from './routes/auth.js';
import publicRoutes from './routes/public.js';
import adminRoutes from './routes/admin.js';
import stallRoutes from './routes/stall.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const clientDistPath = path.resolve(__dirname, '../client/dist');

const app = express();

// Required on Render so secure cookies and rate-limiting use real client IP/protocol
app.set('trust proxy', 1);

app.use(
  helmet({
    crossOriginEmbedderPolicy: false,
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
        imgSrc: ["'self'", 'data:', 'blob:', 'https://res.cloudinary.com'],
        connectSrc: ["'self'"],
      },
    },
  })
);

app.use(compression());
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use(cookieParser());

if (!env.isProd) {
  app.use(
    cors({
      origin: env.clientOrigin,
      credentials: true,
    })
  );
}

// Health check for Render & setup verification
app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    environment: env.nodeEnv,
    database: isDbReady() ? 'connected' : isMongoConfigured() ? 'disconnected' : 'unconfigured',
    cloudinary: isCloudinaryConfigured() ? 'configured' : 'unconfigured',
  });
});

// Return a helpful JSON error if MongoDB is not connected yet
app.use('/api', (req, res, next) => {
  if (req.path === '/health') return next();
  if (!isDbReady()) {
    return res.status(503).json({
      error: isMongoConfigured()
        ? 'Database is temporarily unavailable. Please try again in a moment.'
        : 'MongoDB is not configured yet. Add MONGO_URI to your environment variables.',
    });
  }
  next();
});

app.use('/api/auth', authRoutes);
app.use('/api/public', publicRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/stall', stallRoutes);

app.use('/api/*', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

// Serve built React frontend in production (or whenever client/dist exists)
if (fs.existsSync(clientDistPath)) {
  app.use(express.static(clientDistPath));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(clientDistPath, 'index.html'));
  });
} else {
  app.get('/', (_req, res) => {
    res.json({
      message: 'Royal Stalls API is running. Build the frontend with `npm run build` or run `npm run dev`.',
    });
  });
}

// Global error handler
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  if (err?.code === 11000) {
    const field = Object.keys(err.keyPattern || err.keyValue || {})[0] || 'field';
    return res.status(409).json({
      error: `A record with that ${field} already exists.`,
    });
  }

  if (err?.name === 'CastError') {
    return res.status(400).json({ error: 'Invalid identifier format.' });
  }

  if (err?.name === 'ValidationError') {
    const first = Object.values(err.errors || {})[0];
    return res.status(400).json({ error: first?.message || 'Validation error.' });
  }

  const statusCode = err?.statusCode || 500;
  if (statusCode >= 500) {
    console.error('[SERVER ERROR]', err);
  }
  res.status(statusCode).json({
    error: statusCode >= 500 && env.isProd ? 'Something went wrong on the server.' : err.message || 'Server error.',
  });
});

async function start() {
  const connected = await connectDB();
  if (connected && env.adminSeed.autoSeed) {
    await ensureSeedAdmin().catch((err) => {
      console.error('[SEED WARN] Auto-seed failed:', err.message);
    });
  }

  app.listen(env.port, () => {
    console.log(`[SERVER] Listening on http://localhost:${env.port} (${env.nodeEnv})`);
  });
}

start();
