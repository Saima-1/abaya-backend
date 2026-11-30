import { z } from 'zod';
import Coupon from '../models/Coupon.js';
import { asyncHandler, HttpError } from '../middleware/error.js';

export const priceCoupon = async (code, subtotal) => {
  if (!code) return { discount: 0, code: null };
  const c = await Coupon.findOne({ code: code.trim().toUpperCase(), active: true });
  if (!c || (c.expiresAt && c.expiresAt < new Date())) throw new HttpError(400, 'That coupon code is not valid.');
  if (subtotal < c.minSubtotal) throw new HttpError(400, `This coupon needs a subtotal of at least Rs ${c.minSubtotal.toLocaleString('en-PK')}.`);
  let discount = Math.round((subtotal * c.percent) / 100);
  if (c.maxDiscount > 0) discount = Math.min(discount, c.maxDiscount);
  return { discount, code: c.code, percent: c.percent };
};

export const validateCoupon = asyncHandler(async (req, res) => {
  const { code, subtotal } = z.object({ code: z.string().min(1), subtotal: z.number().min(0) }).parse(req.body);
  res.json(await priceCoupon(code, subtotal));
});

const couponSchema = z.object({
  code: z.string().min(3), percent: z.number().min(1).max(90), minSubtotal: z.number().min(0).optional(),
  maxDiscount: z.number().min(0).optional(), expiresAt: z.string().datetime().optional(), active: z.boolean().optional(),
});
export const listCoupons = asyncHandler(async (_req, res) => res.json({ coupons: await Coupon.find().sort('-createdAt') }));
export const createCoupon = asyncHandler(async (req, res) => res.status(201).json({ coupon: await Coupon.create(couponSchema.parse(req.body)) }));
export const updateCoupon = asyncHandler(async (req, res) => {
  const c = await Coupon.findByIdAndUpdate(req.params.id, couponSchema.partial().parse(req.body), { new: true });
  if (!c) throw new HttpError(404, 'Coupon not found.');
  res.json({ coupon: c });
});
export const deleteCoupon = asyncHandler(async (req, res) => { await Coupon.findByIdAndDelete(req.params.id); res.json({ message: 'Coupon deleted.' }); });
