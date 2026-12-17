/**
 * Budget model for SpendWise.
 *
 * Fields:
 *   - userId: simple string id (single-user mode)
 *   - category: matches Transaction.category enum
 *   - amount: allocated budget for this category
 *   - period: YYYY-MM (e.g. '2025-01') to support monthly budgets
 *   - createdAt / updatedAt: mongoose timestamps
 */

const mongoose = require('mongoose');
const { Schema } = mongoose;

const budgetSchema = new Schema(
  {
    category: {
      type: String,
      required: [true, 'Please add a category'],
      trim: true,
      enum: [
        'food',
        'transport',
        'utilities',
        'entertainment',
        'shopping',
        'health',
        'other',
      ],
      default: 'other',
    },
    amount: {
      type: Number,
      required: [true, 'Please add a budget amount'],
      min: [0, 'Budget amount must be positive'],
    },
    period: {
      type: String,
      required: [true, 'Please add a period'],
      match: [/^\d{4}-\d{2}$/, 'Period must be in YYYY-MM format'],
    },
  },
  { timestamps: true }
);

// Index to ensure one budget per category per period
budgetSchema.index({ category: 1, period: 1 }, { unique: true });

module.exports = mongoose.model('Budget', budgetSchema);