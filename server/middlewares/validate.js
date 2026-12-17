/**
 * Middleware: inspects express-validator results and responds with 400 on failure.
 *
 * Usage:
 *   router.post('/transactions', transactionValidationRules, handleValidationErrors, createTransaction);
 *
 * - The validation rule arrays run before this middleware; this one reads their results.
 * - If any validation failed, it responds with 400 and the error messages.
 * - Otherwise it calls next() and the controller runs.
 */

const { validationResult } = require('express-validator');

const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array().map((err) => err.msg),
    });
  }
  next();
};

module.exports = handleValidationErrors;