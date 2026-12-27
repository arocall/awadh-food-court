import mongoose from 'mongoose';
import { env, isMongoConfigured } from './env.js';

export async function connectDB() {
  if (!isMongoConfigured()) {
    console.warn('[DB WARN] MONGO_URI is not configured yet. Copy .env.example to .env and add your MongoDB URI.');
    return false;
  }

  try {
    mongoose.set('strictQuery', true);
    await mongoose.connect(env.mongoUri, {
      serverSelectionTimeoutMS: 10000,
    });
    console.log(`[DB] Connected to MongoDB (${mongoose.connection.name})`);
    return true;
  } catch (err) {
    console.error('[DB ERROR] Failed to connect to MongoDB:', err.message);
    return false;
  }
}

export function isDbReady() {
  return mongoose.connection.readyState === 1;
}
