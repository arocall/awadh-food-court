import { Stall } from '../models/Stall.js';

export function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '') || 'stall';
}

export async function generateUniqueSlug(name, excludeId = null) {
  const base = slugify(name).slice(0, 60);
  let candidate = base;
  let counter = 2;

  // eslint-disable-next-line no-constant-condition
  while (true) {
    const query = { slug: candidate };
    if (excludeId) query._id = { $ne: excludeId };
    const existing = await Stall.exists(query);
    if (!existing) return candidate;
    candidate = `${base}-${counter}`;
    counter += 1;
  }
}

export async function generateNextStallCode() {
  const count = await Stall.countDocuments();
  let num = count + 1;

  // Ensure uniqueness even if stalls were deleted previously
  // eslint-disable-next-line no-constant-condition
  while (true) {
    const code = `STALL-${String(num).padStart(2, '0')}`;
    const exists = await Stall.exists({ stallCode: code });
    if (!exists) return code;
    num += 1;
  }
}

export function escapeRegex(str) {
  return String(str || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
