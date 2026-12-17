/**
 * Server entry point for SpendWise backend.
 *
 * Responsibilities:
 *   - Load environment variables via dotenv
 *   - Connect to MongoDB
 *   - Initialize Express app
 *   - Start HTTP server on the configured port
 *
 * Single-user mode: everything assumes userId = 'user_1'.
 */

// Load .env file (must be first, before any other import that uses process.env)
require('dotenv').config();

const mongoose = require('mongoose');
const app = require('./app');
const { connectDB } = require('./config/db');

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    // Connect to MongoDB
    await connectDB();

    // Start HTTP server using the already-configured Express app
    const server = app.listen(PORT, () => {
      console.log(`🚀 SpendWise backend running at http://localhost:${PORT}`);
      console.log(`📅 Environment: ${process.env.NODE_ENV || 'development'}`);
    });

    // Graceful shutdown handling (optional but good practice)
    process.on('SIGTERM', async () => {
      console.log('🛑 SIGTERM received — shutting down gracefully');
      await mongoose.disconnect();
      server.close();
      process.exit(0);
    });

    process.on('SIGINT', async () => {
      console.log('🛑 SIGINT received — shutting down gracefully');
      await mongoose.disconnect();
      server.close();
      process.exit(0);
    });
  } catch (err) {
    console.error('❌ Failed to start server:', err.message);
    process.exit(1);
  }
};

startServer();
