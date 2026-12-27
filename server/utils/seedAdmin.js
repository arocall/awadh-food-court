import { User } from '../models/User.js';
import { env } from '../config/env.js';

export async function ensureSeedAdmin({ forceResetPassword = false } = {}) {
  const { username, email, password } = env.adminSeed;

  if (!password || password.length < 8) {
    console.warn(
      '[SEED] Skipping admin seed: set ADMIN_PASSWORD (min 8 chars) in your environment variables.'
    );
    return { status: 'skipped' };
  }

  const existingAdmin = await User.findOne({
    $or: [{ username }, { email }],
  }).select('+passwordHash');

  if (existingAdmin) {
    if (forceResetPassword) {
      existingAdmin.role = 'admin';
      existingAdmin.username = username;
      existingAdmin.email = email;
      existingAdmin.isActive = true;
      existingAdmin.passwordHash = await User.hashPassword(password);
      await existingAdmin.save();
      console.log(`[SEED] Updated admin account "${username}" (${email}).`);
      return { status: 'updated', username, email };
    }
    console.log(`[SEED] Admin account "${existingAdmin.username}" already exists — no changes made.`);
    return { status: 'exists', username: existingAdmin.username, email: existingAdmin.email };
  }

  const anyAdminCount = await User.countDocuments({ role: 'admin' });
  if (anyAdminCount > 0 && !forceResetPassword) {
    console.log('[SEED] An admin account already exists — skipping auto-seed.');
    return { status: 'exists' };
  }

  const passwordHash = await User.hashPassword(password);
  await User.create({
    role: 'admin',
    username,
    email,
    passwordHash,
    isActive: true,
  });

  console.log(`[SEED] Created admin account "${username}" (${email}) in MongoDB.`);
  return { status: 'created', username, email };
}
