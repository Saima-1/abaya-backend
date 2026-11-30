import Order from '../models/Order.js';
import User from '../models/User.js';
import Product from '../models/Product.js';
import { asyncHandler } from '../middleware/error.js';

export const stats = asyncHandler(async (_req, res) => {
  const live = { status: { $ne: 'Cancelled' } };
  const since = new Date(Date.now() - 7 * 86400000);
  const [revenue, byStatus, daily, top, users, products, lowStock, recent] = await Promise.all([
    Order.aggregate([{ $match: live }, { $group: { _id: null, total: { $sum: '$total' }, orders: { $sum: 1 } } }]),
    Order.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Order.aggregate([{ $match: { ...live, createdAt: { $gte: since } } }, { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, revenue: { $sum: '$total' }, orders: { $sum: 1 } } }, { $sort: { _id: 1 } }]),
    Order.aggregate([{ $match: live }, { $unwind: '$items' }, { $group: { _id: '$items.name', sold: { $sum: '$items.qty' }, revenue: { $sum: { $multiply: ['$items.price', '$items.qty'] } } } }, { $sort: { sold: -1 } }, { $limit: 5 }]),
    User.countDocuments({ role: 'customer' }),
    Product.countDocuments(),
    Product.find({ stock: { $lte: 5 } }).select('name stock').limit(10),
    Order.find().sort('-createdAt').limit(5).populate('user', 'name'),
  ]);
  res.json({
    revenue: revenue[0]?.total || 0, orders: revenue[0]?.orders || 0, customers: users, products,
    ordersByStatus: Object.fromEntries(byStatus.map((s) => [s._id, s.count])), last7Days: daily, topProducts: top, lowStock, recentOrders: recent,
  });
});

export const listUsers = asyncHandler(async (_req, res) => res.json({ users: await User.find().sort('-createdAt').limit(200) }));
