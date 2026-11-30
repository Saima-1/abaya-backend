import User from '../models/User.js';
import Product from '../models/Product.js';
import { asyncHandler, HttpError } from '../middleware/error.js';

export const getWishlist = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).populate('wishlist');
  res.json({ wishlist: user.wishlist });
});

export const toggleWishlist = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  if (!(await Product.exists({ _id: productId }))) throw new HttpError(404, 'Product not found.');
  const has = req.user.wishlist.some((id) => id.toString() === productId);
  req.user.wishlist = has ? req.user.wishlist.filter((id) => id.toString() !== productId) : [...req.user.wishlist, productId];
  await req.user.save();
  res.json({ saved: !has, wishlist: req.user.wishlist });
});
