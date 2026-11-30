import { z } from 'zod';
import Product from '../models/Product.js';
import Review from '../models/Review.js';
import { asyncHandler, HttpError } from '../middleware/error.js';

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const SORTS = {
  featured: { featured: -1, createdAt: -1 },
  newest: { createdAt: -1 },
  low: { price: 1 },
  high: { price: -1 },
  rating: { rating: -1, numReviews: -1 },
};

export const listProducts = asyncHandler(async (req, res) => {
  const { q, category, color, minPrice, maxPrice, tag, sort = 'featured' } = req.query;
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(48, Math.max(1, Number(req.query.limit) || 12));
  const f = {};
  if (category) f.category = category;
  if (color) f['colors.name'] = color;
  if (tag) f.tag = tag;
  if (minPrice || maxPrice) f.price = { ...(minPrice && { $gte: Number(minPrice) }), ...(maxPrice && { $lte: Number(maxPrice) }) };
  if (q) { const r = new RegExp(esc(String(q)), 'i'); f.$or = [{ name: r }, { fabric: r }, { category: r }]; }
  const [products, total] = await Promise.all([
    Product.find(f).sort(SORTS[sort] || SORTS.featured).skip((page - 1) * limit).limit(limit),
    Product.countDocuments(f),
  ]);
  res.json({ products, page, pages: Math.ceil(total / limit), total });
});

export const getProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw new HttpError(404, 'We could not find that abaya.');
  const related = await Product.find({ category: product.category, _id: { $ne: product._id } }).limit(4);
  res.json({ product, related });
});

const productSchema = z.object({
  name: z.string().trim().min(2),
  category: z.enum(['Everyday', 'Occasion', 'Open Front', 'Butterfly', 'Kimono']),
  desc: z.string().optional(),
  fabric: z.string().optional(),
  variant: z.enum(['plain', 'embroidered', 'open', 'belted']).optional(),
  price: z.number().min(0),
  oldPrice: z.number().min(0).nullable().optional(),
  colors: z.array(z.object({ name: z.string(), hex: z.string().regex(/^#[0-9a-fA-F]{6}$/) })).min(1),
  sizes: z.array(z.string()).optional(),
  images: z.array(z.string().url()).optional(),
  tag: z.enum(['New', 'Bestseller', 'Sale']).nullable().optional(),
  stock: z.number().int().min(0).optional(),
  featured: z.boolean().optional(),
});

export const createProduct = asyncHandler(async (req, res) => {
  res.status(201).json({ product: await Product.create(productSchema.parse(req.body)) });
});

export const updateProduct = asyncHandler(async (req, res) => {
  const product = await Product.findByIdAndUpdate(req.params.id, productSchema.partial().parse(req.body), { new: true, runValidators: true });
  if (!product) throw new HttpError(404, 'Product not found.');
  res.json({ product });
});

export const deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findByIdAndDelete(req.params.id);
  if (!product) throw new HttpError(404, 'Product not found.');
  await Review.deleteMany({ product: product._id });
  res.json({ message: 'Product deleted.' });
});

// Reviews
export const listReviews = asyncHandler(async (req, res) => {
  res.json({ reviews: await Review.find({ product: req.params.id }).sort('-createdAt').limit(50) });
});

export const addReview = asyncHandler(async (req, res) => {
  const { rating, comment } = z.object({ rating: z.number().int().min(1).max(5), comment: z.string().trim().min(3).max(1000) }).parse(req.body);
  const product = await Product.findById(req.params.id);
  if (!product) throw new HttpError(404, 'Product not found.');
  await Review.findOneAndUpdate(
    { product: product._id, user: req.user._id },
    { rating, comment, name: req.user.name },
    { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true }
  );
  const [agg] = await Review.aggregate([{ $match: { product: product._id } }, { $group: { _id: null, avg: { $avg: '$rating' }, n: { $sum: 1 } } }]);
  product.rating = Math.round(agg.avg * 10) / 10;
  product.numReviews = agg.n;
  await product.save();
  res.status(201).json({ message: 'Thanks for your review.', rating: product.rating, numReviews: product.numReviews });
});
