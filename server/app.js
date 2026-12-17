/**
 * Express app configuration for SpendWise backend.
 *
 * This file:
 *   - sets up CORS, JSON body parsing
 *   - mounts all API routes under /api
 *   - registers global error handler (must be last middleware)
 *
 * Entry point (server.js) imports this and starts the server after DB connection.
 */

const express = require('express');
const cors = require('cors');

// Route imports
const transactionRoutes = require('./routes/transactionRoutes');
const budgetRoutes = require('./routes/budgetRoutes');
const summaryRoutes = require('./routes/summaryRoutes');

// Middleware imports
const errorHandler = require('./middlewares/errorHandler');

const app = express();

/**
 * Middleware
 */
// Enable CORS for all origins (adjust for production)
app.use(cors());

// Parse JSON bodies (limit for safety)
app.use(express.json({ limit: '10kb' }));

// Parse URL-encoded bodies
app.use(express.urlencoded({ extended: true }));

/**
 * Request ID middleware (simple, for debugging / logging)
 */
app.use((req, res, next) => {
  req.id = Math.random().toString(36).substring(2, 10);
  res.setHeader('X-Request-ID', req.id);
  next();
});

/**
 * API Routes (all prefixed with /api)
 */
app.use('/api', transactionRoutes);
app.use('/api', budgetRoutes);
app.use('/api', summaryRoutes);

/**
 * Health check endpoint (not under /api)
 */
app.get('/health', (req, res) => {
  res.json({
    success: true,
    status: 'ok',
    timestamp: new Date().toISOString(),
  });
});

/**
 * 404 handler for unknown routes (must come before errorHandler)
 */
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.method} ${req.path} not found`,
  });
});

/**
 * Global error handler (must be last middleware registered)
 * This catches errors thrown in async route handlers via next(err).
 */
app.use(errorHandler);

module.exports = app;