import mongoose from 'mongoose';

const orderSchema = new mongoose.Schema({
  orderNumber: { type: String, unique: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  items: [{
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    name: String, price: Number, qty: Number, size: String,
    color: { name: String, hex: String, _id: false },
    _id: false,
  }],
  shipping: { name: String, email: String, phone: String, address: String, city: String, note: String },
  paymentMethod: { type: String, enum: ['cod', 'card', 'easypaisa', 'jazzcash'], default: 'cod' },
  paymentStatus: { type: String, enum: ['unpaid', 'paid', 'refunded'], default: 'unpaid' },
  status: { type: String, enum: ['Processing', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled'], default: 'Processing', index: true },
  subtotal: Number, discount: { type: Number, default: 0 }, delivery: Number, total: Number,
  couponCode: String,
  trackingNumber: String,
}, { timestamps: true });

export default mongoose.models.Order || mongoose.model('Order', orderSchema);
