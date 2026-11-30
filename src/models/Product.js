import mongoose from 'mongoose';

const productSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  category: { type: String, required: true, enum: ['Everyday', 'Occasion', 'Open Front', 'Butterfly', 'Kimono'], index: true },
  desc: { type: String, default: '' },
  fabric: String,
  variant: { type: String, enum: ['plain', 'embroidered', 'open', 'belted'], default: 'plain' },
  price: { type: Number, required: true, min: 0 },
  oldPrice: { type: Number, default: null },
  colors: [{ name: String, hex: String, _id: false }],
  sizes: { type: [String], default: ['52', '54', '56', '58', '60'] },
  images: [String],
  tag: { type: String, enum: [null, 'New', 'Bestseller', 'Sale'], default: null },
  stock: { type: Number, default: 50, min: 0 },
  featured: { type: Boolean, default: false },
  rating: { type: Number, default: 0 },
  numReviews: { type: Number, default: 0 },
}, { timestamps: true });

export default mongoose.models.Product || mongoose.model('Product', productSchema);
