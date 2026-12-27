import mongoose from 'mongoose';
import { connectDB } from './config/db.js';
import { ensureSeedAdmin } from './utils/seedAdmin.js';

const forceResetPassword = process.argv.includes('--force');

async function run() {
  const connected = await connectDB();
  if (!connected) {
    console.error('[SEED ERROR] Cannot seed admin without a valid MONGO_URI.');
    process.exit(1);
  }

  const result = await ensureSeedAdmin({ forceResetPassword });
  if (result.status === 'skipped') {
    await mongoose.disconnect();
    process.exit(1);
  }

  await mongoose.disconnect();
  console.log('[SEED] Done.');
}

run().catch(async (err) => {
  console.error('[SEED ERROR]', err);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
