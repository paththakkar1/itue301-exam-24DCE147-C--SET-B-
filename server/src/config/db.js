import mongoose from 'mongoose';

/**
 * Connect to MongoDB using Mongoose.
 * @param {string} uri - MongoDB connection URI.
 */
export async function connectDB(uri) {
  await mongoose.connect(uri);
  console.log(`MongoDB connected: ${mongoose.connection.host}`);
}
