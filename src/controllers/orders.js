import { z } from 'zod';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import { asyncHandler, HttpError } from '../middleware/error.js';
import { priceCoupon } from './coupons.js';

export const FREE_DELIVERY_FROM = 15000;
export const DELIVERY_FEE = 300;

const orderSchema = z.object({
  items: z.array(z.object({
    productId: z.string().length(24),
    color: z.string().min(1), size: z.string().min(1),
    qty: z.number().int().min(1).max(10),
  })).min(1, 'Your bag is empty.'),
  shipping: z.object({
    name: z.string().trim().min(3, 'Enter your full name.'),
    email: z.string().trim().email('Enter a valid email address.'),
    phone: z.string().trim().regex(/^(\+92|0)?3\d{9}$/, 'Enter a Pakistani mobile number, like 0300 1234567.'),
    address: z.string().trim().min(8, 'Enter your full delivery address.'),
    city: z.string().trim().min(2),
    note: z.string().max(300).optional(),
  }),
  paymentMethod: z.enum(['cod', 'card', 'easypaisa', 'jazzcash']).default('cod'),
  couponCode: z.string().optional(),
});

// Prices always come from the database, never from the client.
export const createOrder = asyncHandler(async (req, res) => {
  const body = orderSchema.parse({ ...req.body, shipping: { ...req.body.shipping, phone: String(req.body.shipping?.phone || '').replace(/[\s-]/g, '') } });
  const products = await Product.find({ _id: { $in: body.items.map((i) => i.productId) } });
  const byId = Object.fromEntries(products.map((p) => [p.id, p]));

  const items = body.items.map((i) => {
    const p = byId[i.productId];
    if (!p) throw new HttpError(400, 'One of the abayas in your bag is no longer available.');
    const color = p.colors.find((c) => c.name === i.color);
    if (!color) throw new HttpError(400, `${p.name} is not available in ${i.color}.`);
    if (!p.sizes.includes(i.size)) throw new HttpError(400, `${p.name} is not available in size ${i.size}.`);
    return { product: p._id, name: p.name, price: p.price, qty: i.qty, size: i.size, color: { name: color.name, hex: color.hex } };
  });

  // Reserve stock atomically, roll back if any line fails.
  const reserved = [];
  try {
    for (const it of items) {
      const ok = await Product.updateOne({ _id: it.product, stock: { $gte: it.qty } }, { $inc: { stock: -it.qty } });
      if (!ok.modifiedCount) throw new HttpError(409, `${it.name} does not have enough stock. Reduce the quantity or remove it.`);
      reserved.push(it);
    }
    const subtotal = items.reduce((n, i) => n + i.price * i.qty, 0);
    const { discount, code } = await priceCoupon(body.couponCode, subtotal);
    const delivery = subtotal - discount >= FREE_DELIVERY_FROM ? 0 : DELIVERY_FEE;
    const order = await Order.create({
      orderNumber: 'LY' + Date.now().toString().slice(-7) + Math.floor(Math.random() * 90 + 10),
      user: req.user._id, items, shipping: body.shipping, paymentMethod: body.paymentMethod,
      subtotal, discount, delivery, total: subtotal - discount + delivery, couponCode: code,
    });
    // For card / Easypaisa / JazzCash: create the payment session here and return its URL.
    res.status(201).json({ order });
  } catch (e) {
    await Promise.all(reserved.map((it) => Product.updateOne({ _id: it.product }, { $inc: { stock: it.qty } })));
    throw e;
  }
});

export const myOrders = asyncHandler(async (req, res) => res.json({ orders: await Order.find({ user: req.user._id }).sort('-createdAt') }));

export const getOrder = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order || (order.user.toString() !== req.user._id.toString() && req.user.role !== 'admin')) throw new HttpError(404, 'Order not found.');
  res.json({ order });
});

export const cancelOrder = asyncHandler(async (req, res) => {
  const order = await Order.findOne({ _id: req.params.id, user: req.user._id });
  if (!order) throw new HttpError(404, 'Order not found.');
  if (!['Processing', 'Confirmed'].includes(order.status)) throw new HttpError(400, 'This order has already shipped and can no longer be cancelled.');
  await restock(order);
  order.status = 'Cancelled';
  await order.save();
  res.json({ order });
});

const restock = (order) => Promise.all(order.items.map((i) => Product.updateOne({ _id: i.product }, { $inc: { stock: i.qty } })));

// Admin
export const allOrders = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1), limit = 20;
  const f = req.query.status ? { status: req.query.status } : {};
  const [orders, total] = await Promise.all([Order.find(f).sort('-createdAt').skip((page - 1) * limit).limit(limit).populate('user', 'name email'), Order.countDocuments(f)]);
  res.json({ orders, page, pages: Math.ceil(total / limit), total });
});

export const updateOrder = asyncHandler(async (req, res) => {
  const data = z.object({
    status: z.enum(['Processing', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled']).optional(),
    paymentStatus: z.enum(['unpaid', 'paid', 'refunded']).optional(),
    trackingNumber: z.string().optional(),
  }).parse(req.body);
  const order = await Order.findById(req.params.id);
  if (!order) throw new HttpError(404, 'Order not found.');
  if (data.status === 'Cancelled' && order.status !== 'Cancelled') await restock(order);
  if (data.status === 'Delivered' && order.paymentMethod === 'cod') data.paymentStatus = 'paid';
  Object.assign(order, data);
  await order.save();
  res.json({ order });
});
