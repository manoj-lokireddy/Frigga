/**
 * Config helper: connects to MongoDB.
 *
 * In single-user / development mode we point at localhost:27017.
 * Adjust MONGODB_URI env var when running on a remote instance.
 */
const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/spendwise', {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log('✅ MongoDB connected (default: mongodb://127.0.0.1:27017/spendwise)');
  } catch (err) {
    console.error('❌ MongoDB connection failed:', err.message);
    process.exit(1);
  }
};

module.exports = { connectDB };
