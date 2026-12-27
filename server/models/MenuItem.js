import mongoose from 'mongoose';

const menuItemSchema = new mongoose.Schema(
  {
    stallId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Stall',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 90,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 300,
      default: '',
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    category: {
      type: String,
      trim: true,
      maxlength: 40,
      default: 'Specials',
    },
    imageUrl: {
      type: String,
      trim: true,
      default: '',
    },
    imagePublicId: {
      type: String,
      trim: true,
      default: '',
    },
    isBestSeller: {
      type: Boolean,
      default: false,
    },
    isAvailable: {
      type: Boolean,
      default: true,
    },
    isVeg: {
      type: String,
      enum: ['veg', 'non-veg', 'none'],
      default: 'veg',
    },
    displayOrder: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

menuItemSchema.index({ stallId: 1, isBestSeller: -1, category: 1, displayOrder: 1 });

export const MenuItem = mongoose.model('MenuItem', menuItemSchema);
