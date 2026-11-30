import { z } from 'zod';
import User from '../models/User.js';
import { signToken } from '../middleware/auth.js';
import { asyncHandler, HttpError } from '../middleware/error.js';

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Enter your full name.'),
  email: z.string().trim().email('Enter a valid email address.'),
  password: z.string().min(6, 'Use at least 6 characters.'),
});
const loginSchema = z.object({ email: z.string().trim().email(), password: z.string().min(1) });
const updateSchema = z.object({
  name: z.string().trim().min(2).optional(),
  phone: z.string().trim().optional(),
  addresses: z.array(z.object({ label: z.string().optional(), address: z.string().min(5), city: z.string().min(2) })).optional(),
});
const passwordSchema = z.object({ currentPassword: z.string().min(1), newPassword: z.string().min(6, 'Use at least 6 characters.') });

export const register = asyncHandler(async (req, res) => {
  const data = registerSchema.parse(req.body);
  if (await User.findOne({ email: data.email.toLowerCase() })) throw new HttpError(409, 'An account with this email already exists. Log in instead.');
  const user = await User.create(data); // role is always "customer" here
  res.status(201).json({ token: signToken(user._id), user: user.toSafe() });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = loginSchema.parse(req.body);
  const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
  if (!user || !(await user.matchPassword(password))) throw new HttpError(401, 'Email or password is incorrect.');
  res.json({ token: signToken(user._id), user: user.toSafe() });
});

export const me = (req, res) => res.json({ user: req.user.toSafe() });

export const updateMe = asyncHandler(async (req, res) => {
  Object.assign(req.user, updateSchema.parse(req.body));
  await req.user.save();
  res.json({ user: req.user.toSafe() });
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = passwordSchema.parse(req.body);
  const user = await (await import('../models/User.js')).default.findById(req.user._id).select('+password');
  if (!(await user.matchPassword(currentPassword))) throw new HttpError(400, 'Your current password is incorrect.');
  user.password = newPassword;
  await user.save();
  res.json({ message: 'Password updated.' });
});
