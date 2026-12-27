import { Router } from 'express';
import { z } from 'zod';
import { Stall } from '../models/Stall.js';
import { MenuItem } from '../models/MenuItem.js';
import { requireAuth, requireStallOwner } from '../middleware/auth.js';
import { singleImageUpload } from '../middleware/upload.js';
import {
  asyncHandler,
  isValidObjectId,
  parseBoolean,
  parseWithSchema,
} from '../middleware/validate.js';
import { deleteImage, uploadImageBuffer } from '../config/cloudinary.js';
import { isCloudinaryConfigured } from '../config/env.js';

const router = Router();

// Every route here is strictly scoped to req.stallId from the verified session.
router.use(requireAuth, requireStallOwner);

const updateProfileSchema = z.object({
  name: z.string().trim().min(2, 'Stall name must be at least 2 characters.').max(80).optional(),
  tagline: z.string().trim().max(140).optional(),
  description: z.string().trim().max(500).optional(),
  locationHint: z.string().trim().max(80).optional(),
  removeImage: z.any().optional(),
});

const menuItemCreateSchema = z.object({
  name: z.string().trim().min(2, 'Item name must be at least 2 characters.').max(90),
  description: z.string().trim().max(300).optional().default(''),
  price: z.coerce
    .number({ invalid_type_error: 'Price must be a valid number.' })
    .min(0, 'Price cannot be negative.')
    .max(100000, 'Price seems too high.'),
  category: z.string().trim().min(1).max(40).optional().default('Specials'),
  isBestSeller: z.any().optional(),
  isAvailable: z.any().optional(),
  isVeg: z.enum(['veg', 'non-veg', 'none']).optional().default('veg'),
});

const menuItemUpdateSchema = z.object({
  name: z.string().trim().min(2).max(90).optional(),
  description: z.string().trim().max(300).optional(),
  price: z.coerce.number().min(0).max(100000).optional(),
  category: z.string().trim().min(1).max(40).optional(),
  isBestSeller: z.any().optional(),
  isAvailable: z.any().optional(),
  isVeg: z.enum(['veg', 'non-veg', 'none']).optional(),
  removeImage: z.any().optional(),
});

router.get(
  '/me',
  asyncHandler(async (req, res) => {
    const stall = await Stall.findById(req.stallId).select('-imagePublicId').lean();
    if (!stall) {
      return res.status(404).json({ error: 'Stall not found.' });
    }

    const [totalItems, bestSellers, availableItems] = await Promise.all([
      MenuItem.countDocuments({ stallId: req.stallId }),
      MenuItem.countDocuments({ stallId: req.stallId, isBestSeller: true }),
      MenuItem.countDocuments({ stallId: req.stallId, isAvailable: true }),
    ]);

    res.json({
      stall,
      stats: { totalItems, bestSellers, availableItems },
      cloudinaryConfigured: isCloudinaryConfigured(),
    });
  })
);

router.patch(
  '/me',
  singleImageUpload('image'),
  asyncHandler(async (req, res) => {
    const data = parseWithSchema(updateProfileSchema, req.body);

    const stall = await Stall.findById(req.stallId);
    if (!stall) {
      return res.status(404).json({ error: 'Stall not found.' });
    }

    if (data.name !== undefined) stall.name = data.name;
    if (data.tagline !== undefined) stall.tagline = data.tagline;
    if (data.description !== undefined) stall.description = data.description;
    if (data.locationHint !== undefined) stall.locationHint = data.locationHint;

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
      },
    });
  })
);

router.get(
  '/menu',
  asyncHandler(async (req, res) => {
    const items = await MenuItem.find({ stallId: req.stallId })
      .select('-imagePublicId')
      .sort({ isBestSeller: -1, category: 1, displayOrder: 1, createdAt: -1 })
      .lean();

    res.json({ items });
  })
);

router.post(
  '/menu',
  singleImageUpload('image'),
  asyncHandler(async (req, res) => {
    const data = parseWithSchema(menuItemCreateSchema, req.body);

    let uploaded = { imageUrl: '', imagePublicId: '' };
    if (req.file) {
      uploaded = await uploadImageBuffer(req.file.buffer, `menu/${req.stallId}`);
    }

    let item;
    try {
      item = await MenuItem.create({
        stallId: req.stallId,
        name: data.name,
        description: data.description,
        price: Number(data.price.toFixed(2)),
        category: data.category || 'Specials',
        imageUrl: uploaded.imageUrl,
        imagePublicId: uploaded.imagePublicId,
        isBestSeller: parseBoolean(data.isBestSeller, false),
        isAvailable: parseBoolean(data.isAvailable, true),
        isVeg: data.isVeg,
      });
    } catch (err) {
      if (uploaded.imagePublicId) await deleteImage(uploaded.imagePublicId);
      throw err;
    }

    const safeItem = item.toObject();
    delete safeItem.imagePublicId;
    res.status(201).json({ item: safeItem });
  })
);

router.patch(
  '/menu/:itemId',
  singleImageUpload('image'),
  asyncHandler(async (req, res) => {
    if (!isValidObjectId(req.params.itemId)) {
      return res.status(400).json({ error: 'Invalid menu item ID.' });
    }

    const data = parseWithSchema(menuItemUpdateSchema, req.body);

    // Ownership check enforced directly in the MongoDB filter
    const item = await MenuItem.findOne({
      _id: req.params.itemId,
      stallId: req.stallId,
    });

    if (!item) {
      return res.status(404).json({ error: 'Menu item not found in your stall.' });
    }

    if (data.name !== undefined) item.name = data.name;
    if (data.description !== undefined) item.description = data.description;
    if (data.price !== undefined) item.price = Number(data.price.toFixed(2));
    if (data.category !== undefined) item.category = data.category;
    if (data.isVeg !== undefined) item.isVeg = data.isVeg;
    if (data.isBestSeller !== undefined) {
      item.isBestSeller = parseBoolean(data.isBestSeller, item.isBestSeller);
    }
    if (data.isAvailable !== undefined) {
      item.isAvailable = parseBoolean(data.isAvailable, item.isAvailable);
    }

    const shouldRemoveImage = parseBoolean(data.removeImage, false);
    if (req.file) {
      const uploaded = await uploadImageBuffer(req.file.buffer, `menu/${req.stallId}`);
      const oldPublicId = item.imagePublicId;
      item.imageUrl = uploaded.imageUrl;
      item.imagePublicId = uploaded.imagePublicId;
      if (oldPublicId) await deleteImage(oldPublicId);
    } else if (shouldRemoveImage && item.imagePublicId) {
      const oldPublicId = item.imagePublicId;
      item.imageUrl = '';
      item.imagePublicId = '';
      await deleteImage(oldPublicId);
    }

    await item.save();

    const safeItem = item.toObject();
    delete safeItem.imagePublicId;
    res.json({ item: safeItem });
  })
);

router.delete(
  '/menu/:itemId',
  asyncHandler(async (req, res) => {
    if (!isValidObjectId(req.params.itemId)) {
      return res.status(400).json({ error: 'Invalid menu item ID.' });
    }

    const item = await MenuItem.findOneAndDelete({
      _id: req.params.itemId,
      stallId: req.stallId,
    });

    if (!item) {
      return res.status(404).json({ error: 'Menu item not found in your stall.' });
    }

    if (item.imagePublicId) {
      await deleteImage(item.imagePublicId);
    }

    res.json({ ok: true, message: `Deleted "${item.name}".` });
  })
);

export default router;
