import 'dotenv/config';
import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import Product from '../models/Product.js';
import User from '../models/User.js';
import Coupon from '../models/Coupon.js';

const C = {
  ink: { name: 'Midnight', hex: '#1b1722' }, plum: { name: 'Mulberry', hex: '#5b2a4e' }, emerald: { name: 'Emerald', hex: '#17463d' },
  navy: { name: 'Ink Navy', hex: '#1f2a4a' }, rose: { name: 'Dusty Rose', hex: '#b67e84' }, sand: { name: 'Sand', hex: '#b9a083' },
  mocha: { name: 'Mocha', hex: '#5a3d33' }, sage: { name: 'Sage', hex: '#7f8f78' },
};
const P = (name, category, price, oldPrice, colors, variant, fabric, tag, rating, desc, stock = 40) =>
  ({ name, category, price, oldPrice, colors, variant, fabric, tag, rating, desc, stock, featured: tag === 'Bestseller' || tag === 'New' });

const products = [
  P('Noor Crepe Abaya', 'Everyday', 8900, null, [C.ink, C.navy, C.mocha], 'plain', 'Japanese crepe', 'Bestseller', 4.8, 'A clean, closed abaya in matte Japanese crepe that drapes without clinging. Hidden snap cuffs and deep side pockets.'),
  P('Hayat Embroidered Cuff', 'Occasion', 14500, 16900, [C.plum, C.ink, C.emerald], 'embroidered', 'Nida with gold thread', 'New', 4.9, 'Hand-finished gold thread along the cuffs and hem. Made for Eid mornings and evening gatherings.'),
  P('Mahtab Open Front', 'Open Front', 12800, null, [C.emerald, C.ink, C.sand], 'open', 'Cotton-blend crepe', null, 4.7, 'A long open-front layer with a loose, flowing back. Wear it over any dress or trousers.'),
  P('Sahar Belted Abaya', 'Everyday', 10400, null, [C.sand, C.mocha, C.sage], 'belted', 'Soft Nida', 'New', 4.6, 'Defined at the waist with a detachable belt. Sits well on every body shape.'),
  P('Yasmin Butterfly Abaya', 'Butterfly', 11900, 13500, [C.rose, C.navy, C.ink], 'plain', 'Light chiffon crepe', null, 4.8, 'Wide butterfly sleeves that float as you move. Lightweight enough for summer.'),
  P('Zainab Kimono Abaya', 'Kimono', 9800, null, [C.mocha, C.ink, C.sage], 'open', 'Linen blend', null, 4.5, 'A relaxed kimono cut with a soft collarless neckline. Breathable and easy to layer.'),
  P('Laila Gold Trim Abaya', 'Occasion', 18500, null, [C.ink, C.plum], 'embroidered', 'Premium Nida', 'Bestseller', 5.0, 'Our statement piece. Gold trim at the hem and cuffs on a deep, heavy-drape fabric.'),
  P('Amal Daily Abaya', 'Everyday', 7500, null, [C.navy, C.ink, C.emerald], 'plain', 'Cotton crepe', null, 4.4, 'The one you reach for every morning. Simple, breathable and easy to wash.'),
  P('Rimsha Open Front Duster', 'Open Front', 13900, 15500, [C.sage, C.rose, C.ink], 'open', 'Satin crepe', 'Sale', 4.7, 'A duster-length open abaya with a satin finish and a subtle sheen.'),
  P('Dua Butterfly Belted', 'Butterfly', 12400, null, [C.plum, C.sand], 'belted', 'Soft chiffon', null, 4.6, 'Butterfly sleeves with a belted waist for a shaped silhouette.'),
  P('Inaya Eid Abaya', 'Occasion', 21500, null, [C.emerald, C.rose], 'embroidered', 'Silk-blend crepe', 'New', 4.9, 'Fine embroidery and a silk-blend finish, made for weddings and Eid.'),
  P('Safa Kimono Linen', 'Kimono', 10900, null, [C.sand, C.sage, C.mocha], 'open', 'Pure linen', null, 4.5, 'A pure linen kimono with a washed texture. It gets softer with every wear.'),
];

await connectDB();
await Product.deleteMany({});
await Product.insertMany(products);
await Coupon.updateOne({ code: 'WELCOME10' }, { code: 'WELCOME10', percent: 10, minSubtotal: 5000, maxDiscount: 3000, active: true }, { upsert: true });
await Coupon.updateOne({ code: 'EID15' }, { code: 'EID15', percent: 15, minSubtotal: 12000, maxDiscount: 5000, active: true }, { upsert: true });

const email = (process.env.ADMIN_EMAIL || 'admin@layaliabayas.pk').toLowerCase();
if (!(await User.findOne({ email }))) {
  await User.create({ name: 'Layali Admin', email, password: process.env.ADMIN_PASSWORD || 'ChangeThisNow123', role: 'admin' });
  console.log(`Admin created: ${email}`);
}
console.log(`Seeded ${products.length} products and 2 coupons.`);
await mongoose.disconnect();
