import { Router } from 'express';
import { z } from 'zod';
import { Stall } from '../models/Stall.js';
import { User } from '../models/User.js';
import { MenuItem } from '../models/MenuItem.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { singleImageUpload } from '../middleware/upload.js';
import {
  asyncHandler,
  isValidObjectId,
  parseBoolean,
  parseWithSchema,
} from '../middleware/validate.js';
import {
  deleteImage,
  deleteManyImages,
  uploadImageBuffer,
} from '../config/cloudinary.js';
import { isCloudinaryConfigured } from '../config/env.js';
import { generateNextStallCode, generateUniqueSlug } from '../utils/slug.js';

const router = Router();

router.use(requireAuth, requireRole('admin'));

const createStallSchema = z.object({
  name: z.string().trim().min(2, 'Stall name must be at least 2 characters.').max(80),
  stallCode: z
    .string()
    .trim()
    .min(2, 'Stall ID must be at least 2 characters.')
    .max(32)
    .regex(/^[a-zA-Z0-9_-]+$/, 'Stall ID can only contain letters, numbers, hyphens, and underscores.')
    .optional(),
  tagline: z.string().trim().max(140).optional().default(''),
  description: z.string().trim().max(500).optional().default(''),
  locationHint: z.string().trim().max(80).optional().default(''),
  username: z
    .string()
    .trim()
    .min(3, 'Username must be at least 3 characters.')
    .max(40)
    .regex(/^[a-zA-Z0-9._-]+$/, 'Username can only contain letters, numbers, dots, underscores, and hyphens.'),
  email: z.string().trim().email('Please provide a valid email address.').max(120),
  password: z.string().min(6, 'Password must be at least 6 characters long.').max(100),
});

const updateStallSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  stallCode: z
    .string()
    .trim()
    .min(2)
    .max(32)
    .regex(/^[a-zA-Z0-9_-]+$/, 'Stall ID can only contain letters, numbers, hyphens, and underscores.')
    .optional(),
  tagline: z.string().trim().max(140).optional(),
  description: z.string().trim().max(500).optional(),
  locationHint: z.string().trim().max(80).optional(),
  isActive: z.any().optional(),
  removeImage: z.any().optional(),
  username: z
    .string()
    .trim()
    .min(3)
    .max(40)
    .regex(/^[a-zA-Z0-9._-]+$/, 'Username can only contain letters, numbers, dots, underscores, and hyphens.')
    .optional(),
  email: z.string().trim().email('Please provide a valid email address.').max(120).optional(),
  password: z.string().min(6, 'Password must be at least 6 characters long.').max(100).optional(),
});

const resetPasswordSchema = z.object({
  newPassword: z.string().min(6, 'New password must be at least 6 characters long.').max(100),
});

router.get(
  '/overview',
  asyncHandler(async (_req, res) => {
    const [totalStalls, activeStalls, totalMenuItems, totalBestSellers] = await Promise.all([
      Stall.countDocuments(),
      Stall.countDocuments({ isActive: true }),
      MenuItem.countDocuments(),
      MenuItem.countDocuments({ isBestSeller: true }),
    ]);

    res.json({
      totalStalls,
      activeStalls,
      totalMenuItems,
      totalBestSellers,
      cloudinaryConfigured: isCloudinaryConfigured(),
    });
  })
);

router.get(
  '/suggest-code',
  asyncHandler(async (_req, res) => {
    const code = await generateNextStallCode();
    res.json({ stallCode: code });
  })
);

router.get(
  '/stalls',
  asyncHandler(async (_req, res) => {
    const stalls = await Stall.find()
      .populate('ownerId', 'username email loginId isActive lastLoginAt')
      .sort({ displayOrder: 1, createdAt: -1 })
      .lean();

    const counts = await MenuItem.aggregate([
      {
        $group: {
          _id: '$stallId',
          menuCount: { $sum: 1 },
          bestSellerCount: {
            $sum: { $cond: ['$isBestSeller', 1, 0] },
          },
        },
      },
    ]);

    const countMap = new Map(counts.map((c) => [String(c._id), c]));

    const enriched = stalls.map((stall) => {
      const c = countMap.get(String(stall._id)) || { menuCount: 0, bestSellerCount: 0 };
      return {
        _id: stall._id,
        name: stall.name,
        slug: stall.slug,
        stallCode: stall.stallCode,
        tagline: stall.tagline,
        description: stall.description,
        locationHint: stall.locationHint,
        imageUrl: stall.imageUrl,
        isActive: stall.isActive,
        createdAt: stall.createdAt,
        menuCount: c.menuCount,
        bestSellerCount: c.bestSellerCount,
        owner: stall.ownerId
          ? {
              id: stall.ownerId._id,
              username: stall.ownerId.username,
              email: stall.ownerId.email,
              loginId: stall.ownerId.loginId,
              isActive: stall.ownerId.isActive,
              lastLoginAt: stall.ownerId.lastLoginAt,
            }
          : null,
      };
    });

    res.json({ stalls: enriched });
  })
);

router.post(
  '/stalls',
  singleImageUpload('image'),
  asyncHandler(async (req, res) => {
    const data = parseWithSchema(createStallSchema, req.body);

    const normalizedUsername = data.username.toLowerCase();
    const normalizedEmail = data.email.toLowerCase();
    const stallCode = (data.stallCode || (await generateNextStallCode())).toUpperCase();

    // Pre-check uniqueness before uploading to Cloudinary to avoid orphan files
    const [existingUser, existingCode] = await Promise.all([
      User.findOne({
        $or: [
          { username: normalizedUsername },
          { email: normalizedEmail },
          { loginId: stallCode },
        ],
      }).lean(),
      Stall.exists({ stallCode }),
    ]);

    if (existingUser) {
      if (existingUser.username === normalizedUsername) {
        return res.status(409).json({ error: 'That username is already in use.' });
      }
      if (existingUser.email === normalizedEmail) {
        return res.status(409).json({ error: 'That email address is already in use.' });
      }
      return res.status(409).json({ error: 'That Stall ID is already assigned to another account.' });
    }
    if (existingCode) {
      return res.status(409).json({ error: `Stall ID "${stallCode}" already exists.` });
    }

    let uploaded = { imageUrl: '', imagePublicId: '' };
    if (req.file) {
      uploaded = await uploadImageBuffer(req.file.buffer, 'stalls');
    }

    let stall = null;
    let owner = null;
    try {
      const slug = await generateUniqueSlug(data.name);
      const passwordHash = await User.hashPassword(data.password);

      stall = await Stall.create({
        name: data.name,
        slug,
        stallCode,
        tagline: data.tagline,
        description: data.description,
        locationHint: data.locationHint,
        imageUrl: uploaded.imageUrl,
        imagePublicId: uploaded.imagePublicId,
        isActive: true,
      });

      owner = await User.create({
        role: 'stall',
        username: normalizedUsername,
        email: normalizedEmail,
        loginId: stallCode,
        passwordHash,
        stallId: stall._id,
        isActive: true,
      });

      stall.ownerId = owner._id;
      await stall.save();
    } catch (err) {
      // Roll back created docs & uploaded image if anything fails mid-way
      if (uploaded.imagePublicId) await deleteImage(uploaded.imagePublicId);
      if (owner?._id) await User.findByIdAndDelete(owner._id).catch(() => {});
      if (stall?._id) await Stall.findByIdAndDelete(stall._id).catch(() => {});
      throw err;
    }

    res.status(201).json({
      stall: {
        _id: stall._id,
        name: stall.name,
        slug: stall.slug,
        stallCode: stall.stallCode,
        tagline: stall.tagline,
        description: stall.description,
        locationHint: stall.locationHint,
        imageUrl: stall.imageUrl,
        isActive: stall.isActive,
        menuCount: 0,
        bestSellerCount: 0,
        owner: {
          id: owner._id,
          username: owner.username,
          email: owner.email,
          loginId: owner.loginId,
          isActive: owner.isActive,
        },
      },
    });
  })
);

router.patch(
  '/stalls/:id',
  singleImageUpload('image'),
  asyncHandler(async (req, res) => {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: 'Invalid stall ID.' });
    }

    const rawBody = { ...req.body };
    if (rawBody.password === '') delete rawBody.password;
    const data = parseWithSchema(updateStallSchema, rawBody);

    const stall = await Stall.findById(req.params.id);
    if (!stall) {
      return res.status(404).json({ error: 'Stall not found.' });
    }

    const owner = stall.ownerId ? await User.findById(stall.ownerId).select('+passwordHash') : null;

    // Validate potential unique conflicts on stallCode / username / email
    if (data.stallCode && data.stallCode.toUpperCase() !== stall.stallCode) {
      const codeUpper = data.stallCode.toUpperCase();
      const conflictStall = await Stall.exists({ stallCode: codeUpper, _id: { $ne: stall._id } });
      const conflictUser = await User.exists({
        loginId: codeUpper,
        ...(owner ? { _id: { $ne: owner._id } } : {}),
      });
      if (conflictStall || conflictUser) {
        return res.status(409).json({ error: `Stall ID "${codeUpper}" is already in use.` });
      }
      stall.stallCode = codeUpper;
      if (owner) owner.loginId = codeUpper;
    }

    if (owner) {
      if (data.username && data.username.toLowerCase() !== owner.username) {
        const lower = data.username.toLowerCase();
        const conflict = await User.exists({ username: lower, _id: { $ne: owner._id } });
        if (conflict) return res.status(409).json({ error: 'That username is already in use.' });
        owner.username = lower;
      }
      if (data.email && data.email.toLowerCase() !== owner.email) {
        const lower = data.email.toLowerCase();
        const conflict = await User.exists({ email: lower, _id: { $ne: owner._id } });
        if (conflict) return res.status(409).json({ error: 'That email address is already in use.' });
        owner.email = lower;
      }
      if (data.password) {
        owner.passwordHash = await User.hashPassword(data.password);
      }
    }

    if (data.name !== undefined) stall.name = data.name;
    if (data.tagline !== undefined) stall.tagline = data.tagline;
    if (data.description !== undefined) stall.description = data.description;
    if (data.locationHint !== undefined) stall.locationHint = data.locationHint;
    if (data.isActive !== undefined) {
      const active = parseBoolean(data.isActive, stall.isActive);
      stall.isActive = active;
      if (owner) owner.isActive = active;
    }

    const shouldRemoveImage = parseBoolean(data.removeImage, false);
    if (req.file) {
      const uploaded = await uploadImageBuffer(req.file.buffer, 'stalls');
      const oldPublicId = stall.imagePublicId;
      stall.imageUrl = uploaded.imageUrl;
      stall.imagePublicId = uploaded.imagePublicId;
      if (oldPublicId) await deleteImage(oldPublicId);
    } else if (shouldRemoveImage && stall.imagePublicId) {
      const oldPublicId = stall.imagePublicId;
      stall.imageUrl = '';
      stall.imagePublicId = '';
      await deleteImage(oldPublicId);
    }

    await stall.save();
    if (owner) await owner.save();

    res.json({
      stall: {
        _id: stall._id,
        name: stall.name,
        slug: stall.slug,
        stallCode: stall.stallCode,
        tagline: stall.tagline,
        description: stall.description,
        locationHint: stall.locationHint,
        imageUrl: stall.imageUrl,
        isActive: stall.isActive,
        owner: owner
          ? {
              id: owner._id,
              username: owner.username,
              email: owner.email,
              loginId: owner.loginId,
              isActive: owner.isActive,
              lastLoginAt: owner.lastLoginAt,
            }
          : null,
      },
    });
  })
);

router.post(
  '/stalls/:id/reset-password',
  asyncHandler(async (req, res) => {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: 'Invalid stall ID.' });
    }
    const { newPassword } = parseWithSchema(resetPasswordSchema, req.body);

    const stall = await Stall.findById(req.params.id);
    if (!stall || !stall.ownerId) {
      return res.status(404).json({ error: 'Stall owner account not found.' });
    }

    const owner = await User.findById(stall.ownerId).select('+passwordHash');
    if (!owner) {
      return res.status(404).json({ error: 'Stall owner account not found.' });
    }

    owner.passwordHash = await User.hashPassword(newPassword);
    await owner.save();

    res.json({ ok: true, message: `Password updated for ${stall.name}.` });
  })
);

router.delete(
  '/stalls/:id',
  asyncHandler(async (req, res) => {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: 'Invalid stall ID.' });
    }

    const stall = await Stall.findById(req.params.id);
    if (!stall) {
      return res.status(404).json({ error: 'Stall not found.' });
    }

    const menuItems = await MenuItem.find({ stallId: stall._id }).select('imagePublicId').lean();
    const publicIds = [
      stall.imagePublicId,
      ...menuItems.map((item) => item.imagePublicId),
    ].filter(Boolean);

    await Promise.all([
      MenuItem.deleteMany({ stallId: stall._id }),
      stall.ownerId ? User.findByIdAndDelete(stall.ownerId) : Promise.resolve(),
      Stall.findByIdAndDelete(stall._id),
    ]);

    // Cleanup images in Cloudinary after DB deletion succeeds
    await deleteManyImages(publicIds);

    res.json({ ok: true, message: `Removed "${stall.name}" and its menu items.` });
  })
);

export default router;
