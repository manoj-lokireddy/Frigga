/**
 * Transaction model for SpendWise.
 *
 * Fields:
 *   - userId: simple string id (single-user mode, so always 'user_1')
 *   - description: text description of the transaction
 *   - amount: positive/negative number (positive = income, negative = expense)
 *   - category: e.g. 'food', 'transport', 'utilities', etc.
 *   - date: ISO date string (defaults to today)
 *   - createdAt / updatedAt: mongoose timestamps
 */

const mongoose = require('mongoose');
const { Schema } = mongoose;

const transactionSchema = new Schema(
  {
    description: {
      type: String,
      required: [true, 'Please add a description'],
      trim: true,
      maxlength: [100, 'Description cannot be more than 100 characters'],
    },
    amount: {
      type: Number,
      required: [true, 'Please add an amount'],
    },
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
    date: {
      type: String,
      default: Date.now,
    },
  },
  { timestamps: true }
);

// Index for faster queries by date
transactionSchema.index({ date: -1 });

module.exports = mongoose.model('Transaction', transactionSchema);