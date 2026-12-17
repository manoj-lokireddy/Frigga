/**
 * Budget routes for SpendWise.
 *
 * Endpoints (all prefixed with /api):
 *   POST   /budgets          -> create a new budget
 *   GET    /budgets          -> list all budgets
 *   GET    /budgets/:id      -> get a single budget
 *   PUT    /budgets/:id      -> update a budget
 *   DELETE /budgets/:id      -> delete a budget
 *
 * Single-user mode: every budget carries userId = 'user_1'.
 *
 * Budget period is YYYY-MM (e.g., '2025-01') to support monthly budgets.
 */

const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const Budget = require('../models/Budget');
const handleValidationErrors = require('../middlewares/validate');

/**
 * Validation rules for budget creation (POST).
 */
const budgetValidationRules = [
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
  body('amount')
    .notEmpty()
    .withMessage('Amount is required')
    .isNumeric()
    .withMessage('Amount must be a number')
    .toFloat()
    .isFloat({ min: 0 })
    .withMessage('Amount must be positive'),
  body('period')
    .notEmpty()
    .withMessage('Period is required')
    .matches(/^\d{4}-\d{2}$/)
    .withMessage('Period must be in YYYY-MM format (e.g., 2025-01)'),
];

/**
 * Validation rules for budget update (PUT) – fields optional.
 */
const updateBudgetValidationRules = [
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
  body('amount')
    .optional()
    .isNumeric()
    .withMessage('Amount must be a number')
    .toFloat()
    .isFloat({ min: 0 })
    .withMessage('Amount must be positive'),
  body('period')
    .optional()
    .matches(/^\d{4}-\d{2}$/)
    .withMessage('Period must be in YYYY-MM format (e.g., 2025-01)'),
];

/**
 * Create a new budget.
 * In single-user mode, userId is fixed to 'user_1'.
 */
const createBudget = async (req, res, next) => {
  try {
    const { category, amount, period } = req.body;

    const userId = 'user_1';

    const budget = new Budget({
      userId,
      category,
      amount,
      period,
    });

    const saved = await budget.save();
    res.status(201).json({
      success: true,
      data: saved,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Get all budgets.
 */
const getBudgets = async (req, res, next) => {
  try {
    const budgets = await Budget.find().sort({ period: -1, category: 1 });
    res.json({
      success: true,
      data: budgets,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Get a single budget by ID.
 */
const getBudgetById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const budget = await Budget.findById(id);
    if (!budget) {
      return res.status(404).json({
        success: false,
        message: 'Budget not found',
      });
    }
    res.json({
      success: true,
      data: budget,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Update a budget by ID.
 */
const updateBudget = async (req, res, next) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    const budget = await Budget.findByIdAndUpdate(
      id,
      updates,
      { new: true, runValidators: true }
    );

    if (!budget) {
      return res.status(404).json({
        success: false,
        message: 'Budget not found',
      });
    }

    res.json({
      success: true,
      data: budget,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Delete a budget by ID.
 */
const deleteBudget = async (req, res, next) => {
  try {
    const { id } = req.params;
    const deleted = await Budget.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: 'Budget not found',
      });
    }
    res.json({
      success: true,
      message: 'Budget deleted',
    });
  } catch (err) {
    next(err);
  }
};

router.post(
  '/budgets',
  ...budgetValidationRules,
  handleValidationErrors,
  createBudget
);
router.get('/budgets', getBudgets);
router.get('/budgets/:id', getBudgetById);
router.put(
  '/budgets/:id',
  ...updateBudgetValidationRules,
  handleValidationErrors,
  updateBudget
);
router.delete('/budgets/:id', deleteBudget);

module.exports = router;