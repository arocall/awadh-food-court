import { Router } from 'express';
import { Stall } from '../models/Stall.js';
import { MenuItem } from '../models/MenuItem.js';
import { asyncHandler } from '../middleware/validate.js';
import { escapeRegex } from '../utils/slug.js';

const router = Router();

router.get(
  '/stalls',
  asyncHandler(async (req, res) => {
    const search = String(req.query.search || '').trim();
    const match = { isActive: true };

    if (search) {
      const rx = new RegExp(escapeRegex(search), 'i');
      // Match stalls by name/tagline/code/location OR by any dish name/category they serve
      const matchingDishStallIds = await MenuItem.distinct('stallId', {
        $or: [{ name: rx }, { category: rx }, { description: rx }],
      });

      match.$or = [
        { name: rx },
        { tagline: rx },
        { stallCode: rx },
        { locationHint: rx },
        ...(matchingDishStallIds.length ? [{ _id: { $in: matchingDishStallIds } }] : []),
      ];
    }

    const stalls = await Stall.aggregate([
      { $match: match },
      { $sort: { displayOrder: 1, createdAt: 1 } },
      {
        $lookup: {
          from: 'menuitems',
          let: { stallId: '$_id' },
          pipeline: [
            { $match: { $expr: { $eq: ['$stallId', '$$stallId'] } } },
            { $sort: { isBestSeller: -1, displayOrder: 1, createdAt: 1 } },
            {
              $project: {
                name: 1,
                price: 1,
                isBestSeller: 1,
                isAvailable: 1,
              },
            },
          ],
          as: 'menuSummary',
        },
      },
      {
        $project: {
          _id: 1,
          name: 1,
          slug: 1,
          stallCode: 1,
          tagline: 1,
          description: 1,
          locationHint: 1,
          imageUrl: 1,
          displayOrder: 1,
          menuCount: { $size: '$menuSummary' },
          bestSellerCount: {
            $size: {
              $filter: {
                input: '$menuSummary',
                as: 'item',
                cond: { $eq: ['$$item.isBestSeller', true] },
              },
            },
          },
          topPicks: {
            $slice: [
              {
                $filter: {
                  input: '$menuSummary',
                  as: 'item',
                  cond: {
                    $and: [
                      { $eq: ['$$item.isBestSeller', true] },
                      { $ne: ['$$item.isAvailable', false] },
                    ],
                  },
                },
              },
              3,
            ],
          },
        },
      },
    ]);

    res.json({ stalls });
  })
);

router.get(
  '/stalls/:slug',
  asyncHandler(async (req, res) => {
    const slug = String(req.params.slug || '').trim().toLowerCase();
    const stall = await Stall.findOne({ slug, isActive: true }).select(
      '-imagePublicId -ownerId'
    );

    if (!stall) {
      return res.status(404).json({ error: 'Stall not found.' });
    }

    const items = await MenuItem.find({ stallId: stall._id })
      .select('-imagePublicId')
      .sort({ isBestSeller: -1, isAvailable: -1, category: 1, displayOrder: 1, name: 1 })
      .lean();

    const bestSellers = items.filter((item) => item.isBestSeller && item.isAvailable);
    const categories = [...new Set(items.map((item) => item.category || 'Specials'))];

    res.json({
      stall,
      bestSellers,
      items,
      categories,
    });
  })
);

export default router;
