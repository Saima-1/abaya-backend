import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { protect, adminOnly } from '../middleware/auth.js';
import * as auth from '../controllers/auth.js';
import * as products from '../controllers/products.js';
import * as wishlist from '../controllers/wishlist.js';
import * as orders from '../controllers/orders.js';
import * as coupons from '../controllers/coupons.js';
import * as admin from '../controllers/admin.js';

const r = Router();
const authLimit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, message: { message: 'Too many attempts. Try again in a few minutes.' } });

r.get('/health', (_req, res) => res.json({ status: 'ok', time: new Date().toISOString() }));

// Auth and profile
r.post('/auth/register', authLimit, auth.register);
r.post('/auth/login', authLimit, auth.login);
r.get('/auth/me', protect, auth.me);
r.put('/auth/me', protect, auth.updateMe);
r.put('/auth/password', protect, auth.changePassword);

// Catalogue
r.get('/products', products.listProducts);
r.get('/products/:id', products.getProduct);
r.get('/products/:id/reviews', products.listReviews);
r.post('/products/:id/reviews', protect, products.addReview);

// Wishlist
r.get('/wishlist', protect, wishlist.getWishlist);
r.post('/wishlist/:productId', protect, wishlist.toggleWishlist);

// Coupons and orders
r.post('/coupons/validate', coupons.validateCoupon);
r.post('/orders', protect, orders.createOrder);
r.get('/orders/mine', protect, orders.myOrders);
r.get('/orders/:id', protect, orders.getOrder);
r.put('/orders/:id/cancel', protect, orders.cancelOrder);

// Admin
const a = Router();
a.use(protect, adminOnly);
a.get('/stats', admin.stats);
a.get('/users', admin.listUsers);
a.post('/products', products.createProduct);
a.put('/products/:id', products.updateProduct);
a.delete('/products/:id', products.deleteProduct);
a.get('/orders', orders.allOrders);
a.put('/orders/:id', orders.updateOrder);
a.get('/coupons', coupons.listCoupons);
a.post('/coupons', coupons.createCoupon);
a.put('/coupons/:id', coupons.updateCoupon);
a.delete('/coupons/:id', coupons.deleteCoupon);
r.use('/admin', a);

export default r;
