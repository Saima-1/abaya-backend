// Vercel serverless entry. All routes are rewritten here by vercel.json.
import app from '../src/app.js';
import connectDB from '../src/config/db.js';

export default async function handler(req, res) {
  try {
    await connectDB();
  } catch (err) {
    console.error('DB connection failed:', err.message);
    return res.status(503).json({ message: 'Database is unavailable. Try again shortly.' });
  }
  return app(req, res);
}
