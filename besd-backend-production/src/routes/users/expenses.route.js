const express = require('express');
const router = express.Router();
const expensesController = require('../../controllers/expenses.controller');
const { authenticateJwt } = require('../../middlewares/auth.middleware');

router.post('/', authenticateJwt, expensesController.createExpense.bind(expensesController));
router.get('/', authenticateJwt, expensesController.getExpenses.bind(expensesController));
router.get('/expenseTracking', authenticateJwt, expensesController.getExpenseTracking.bind(expensesController));
router.get('/expenseTracking/:id', authenticateJwt, expensesController.getExpenseTrackingByCategoryId.bind(expensesController));
router.get('/:id', authenticateJwt, expensesController.getExpenseById.bind(expensesController));
router.put('/:id', authenticateJwt, expensesController.updateExpense.bind(expensesController));
router.delete('/:id', authenticateJwt, expensesController.deleteExpense.bind(expensesController));

module.exports = router;
