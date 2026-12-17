/**
 * Summary routes for SpendWise.
 *
 * Endpoints:
 *   GET /summary?month=YYYY-MM -> returns a summary of transactions and budget data for the specified month.
 *
 * Single-user mode: data is aggregated for userId = 'user_1'.
 *
 * The summary includes:
 *   - total income (transactions with amount > 0)
 *   - total expenses (transactions with amount < 0)
 *   - net balance (income - expenses)
 *   - budget allocations for the month (sum of budget amounts for the period)
 *   - budget variance (actual vs. budgeted)
 *
 * If month is not provided, defaults to the current month.
 */

const express = require('express');
const router = express.Router();
const { query, validationResult } = require('express-validator');
const Transaction = require('../models/Transaction');
const Budget = require('../models/Budget');
const handleValidationErrors = require('../middlewares/validate');

/**
 * Validation rules for the month query parameter.
 * Format: YYYY-MM (e.g., 2025-01)
 */
const monthValidationRules = [
  query('month')
    .optional()
    .isString()
    .isLength({ min: 7, max: 7 })
    .withMessage('Month must be in YYYY-MM format')
    .matches(/^\d{4}-\d{2}$/)
    .withMessage('Month must be in YYYY-MM format (e.g., 2025-01)'),
];

/**
 * Helper: calculate total income, expenses, and net for transactions in a given month.
 *
 * @param {string} month - 'YYYY-MM'
 * @returns {{income: number, expenses: number, net: number} | {error: string}}
 */
const calculateTransactionSummary = async (month) => {
  const [yearStr, monthStr] = month.split('-');
  const year = parseInt(yearStr, 10);
  const monthIndex = parseInt(monthStr, 10) - 1; // JS Date months are 0-based

  // Validate date components
  if (isNaN(year) || isNaN(monthIndex) || monthIndex < 0 || monthIndex > 11) {
    return { error: 'Invalid month' };
  }

  // Aggregate transactions for the month using a regex on the date field
  const transactions = await Transaction.find({
    date: { $regex: `^${yearStr}-${monthStr}` },
  }).lean();

  let income = 0;
  let expenses = 0;

  transactions.forEach((t) => {
    if (t.amount > 0) income += t.amount;
    else expenses += t.amount; // expenses are negative numbers
  });

  return {
    income,
    expenses,
    net: income + expenses, // because expenses are negative
  };
};

/**
 * Helper: get total budgeted amount for a given month.
 *
 * @param {string} month - 'YYYY-MM'
 * @returns {{totalBudgeted: number}}
 */
const getBudgetSummaryForMonth = async (month) => {
  const budgets = await Budget.find({
    period: month,
  }).lean();

  let totalBudgeted = 0;
  budgets.forEach((b) => {
    totalBudgeted += b.amount;
  });

  return { totalBudgeted };
};

/**
 * GET /summary?month=YYYY-MM
 */
const getSummary = async (req, res, next) => {
  try {
    // Read validation result (populated by the monthValidationRules middleware above)
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array().map((e) => e.msg),
      });
    }

    const month = req.query.month || new Date().toISOString().slice(0, 7); // default to current month

    // Calculate transaction summary
    const transactionSummary = await calculateTransactionSummary(month);
    if (transactionSummary.error) {
      return res.status(400).json({
        success: false,
        message: transactionSummary.error,
      });
    }

    // Get budget summary for the same month
    const budgetSummary = await getBudgetSummaryForMonth(month);
    const totalBudgeted = budgetSummary.totalBudgeted;

    // Compute variance (actual net vs budgeted)
    const variance = transactionSummary.net - totalBudgeted;

    // Build response
    res.json({
      success: true,
      data: {
        month,
        transactionSummary: {
          income: transactionSummary.income,
          expenses: Math.abs(transactionSummary.expenses), // convert to positive for display
          net: transactionSummary.net,
        },
        budgetSummary: {
          totalBudgeted,
          variance,
          variancePercentage: totalBudgeted !== 0 ? (variance / totalBudgeted) * 100 : 0,
        },
      },
    });
  } catch (err) {
    next(err);
  }
};

router.get(
  '/summary',
  monthValidationRules,
  handleValidationErrors,
  getSummary
);

module.exports = router;