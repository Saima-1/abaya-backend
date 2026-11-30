import mongoose from 'mongoose';

// Cache the connection across serverless invocations.
const cache = globalThis._mongoCache || (globalThis._mongoCache = { conn: null, promise: null });

export default async function connectDB() {
  if (cache.conn) return cache.conn;
  if (!process.env.MONGO_URI) throw new Error('MONGO_URI is not set');
  if (!cache.promise) {
    cache.promise = mongoose.connect(process.env.MONGO_URI, { bufferCommands: false, serverSelectionTimeoutMS: 8000 });
  }
  try {
    cache.conn = await cache.promise;
  } catch (e) {
    cache.promise = null;
    throw e;
  }
  return cache.conn;
}
