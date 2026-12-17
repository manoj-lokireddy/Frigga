/**
 * Transaction routes for SpendWise.
 *
 * Endpoints (all prefixed with /api):
 *   POST   /transactions          -> create a new transaction
 *   GET    /transactions          -> list all transactions
 *   GET    /transactions/:id      -> get a single transaction
 *   PUT    /transactions/:id      -> update a transaction
 *   DELETE /transactions/:id      -> delete a transaction
 *
 * Single-user mode: every transaction carries userId = 'user_1'.
 */

const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const Transaction = require('../models/Transaction');
const handleValidationErrors = require('../middlewares/validate');

/**
 * Validation rules for transaction creation (POST).
 */
const transactionValidationRules = [
  body('description')
    .trim()
    .notEmpty()
    .withMessage('Description is required')
    .isLength({ max: 100 })
    .withMessage('Description cannot exceed 100 characters'),
  body('amount')
    .notEmpty()
    .withMessage('Amount is required')
    .isNumeric()
    .withMessage('Amount must be a number')
    .toFloat(),
  body('category')
    .trim()
    .notEmpty()
    .withMessage('Category is required')
    .isIn([
      'food',
      'transport',
      'utilities',
      'entertainment',
      'shopping',
      'health',
      'other',
    ])
    .withMessage('Invalid category'),
  body('date')
    .optional()
    .isISO8601()
    .withMessage('Date must be a valid ISO 8601 date string'),
];

/**
 * Validation rules for transaction update (PUT) — fields optional.
 */
const updateTransactionValidationRules = [
  body('description')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Description cannot be empty')
    .isLength({ max: 100 })
    .withMessage('Description cannot exceed 100 characters'),
  body('amount')
    .optional()
    .isNumeric()
    .withMessage('Amount must be a number')
    .toFloat(),
  body('category')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Category cannot be empty')
    .isIn([
      'food',
      'transport',
      'utilities',
      'entertainment',
      'shopping',
      'health',
      'other',
    ])
    .withMessage('Invalid category'),
  body('date')
    .optional()
    .isISO8601()
    .withMessage('Date must be a valid ISO 8601 date string'),
];

/**
 * Create a new transaction.
 * In single-user mode, userId is fixed to 'user_1'.
 */
const createTransaction = async (req, res, next) => {
  try {
    const { description, amount, category, date } = req.body;

    const userId = 'user_1';

    const transaction = new Transaction({
      userId,
      description,
      amount,
      category,
      date: date ? date : new Date().toISOString().split('T')[0],
    });

    const saved = await transaction.save();
    res.status(201).json({
      success: true,
      data: saved,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Get all transactions, newest first.
 */
const getTransactions = async (req, res, next) => {
  try {
    const transactions = await Transaction.find().sort({ date: -1 });
    res.json({
      success: true,
      data: transactions,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Get a single transaction by ID.
 */
const getTransactionById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const transaction = await Transaction.findById(id);
    if (!transaction) {
      return res.status(404).json({
        success: false,
        message: 'Transaction not found',
      });
    }
    res.json({
      success: true,
      data: transaction,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Update a transaction by ID.
 */
const updateTransaction = async (req, res, next) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    const transaction = await Transaction.findByIdAndUpdate(
      id,
      updates,
      { new: true, runValidators: true }
    );

    if (!transaction) {
      return res.status(404).json({
        success: false,
        message: 'Transaction not found',
      });
    }

    res.json({
      success: true,
      data: transaction,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Delete a transaction by ID.
 */
const deleteTransaction = async (req, res, next) => {
  try {
    const { id } = req.params;
    const deleted = await Transaction.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: 'Transaction not found',
      });
    }
    res.json({
      success: true,
      message: 'Transaction deleted',
    });
  } catch (err) {
    next(err);
  }
};

router.post(
  '/transactions',
  ...transactionValidationRules,
  handleValidationErrors,
  createTransaction
);
router.get('/transactions', getTransactions);
router.get('/transactions/:id', getTransactionById);
router.put(
  '/transactions/:id',
  ...updateTransactionValidationRules,
  handleValidationErrors,
  updateTransaction
);
router.delete('/transactions/:id', deleteTransaction);

module.exports = router;