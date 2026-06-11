const Expenses = require("../models/Expenses");
const Categories = require("../models/BudgetCategories");
const { handlers } = require("../utils/response-handlers");

class Service {
  async createExpense(req, res) {
    try {
      const { amount, budgetCategoryId, transactionDate } = req.body;
      const data = {
        amount,
        budgetCategoryId,
        transactionDate,
        userId: req.user._id,
      };
      const expense = new Expenses(data);
      const result = await expense.save();
      return handlers.response.success({
        res,
        data: result,
        message: "Expense created",
      });
    } catch (err) {
      return handlers.response.failed({ res, message: err.message });
    }
  }

  async getExpenses(req, res) {
    try {
      const expenses = await Expenses.find({ userId: req.user._id })
        .populate({
          path: 'budgetCategoryId',
          populate: {
            path: 'categoryId',
          },
        });
      console.log(expenses);
      return handlers.response.success({ res, data: { expenses } });
    } catch (err) {
      return handlers.response.failed({ res, message: err.message });
    }
  }
  async getExpenseTracking(req, res) {
    try {
      const now = new Date();

      const expenses = await Expenses.find({
        userId: req.user._id,
      }).populate("budgetCategoryId");

      let totalMonthlyExpenses = 0;

      const monthlyExpenses = expenses.filter(exp => {
        const expenseDate = new Date(exp.transactionDate);
        return (
          expenseDate.getMonth() === now.getMonth() &&
          expenseDate.getFullYear() === now.getFullYear()
        );
      });

      monthlyExpenses.forEach(exp => {
        totalMonthlyExpenses += exp.amount;
      });

      const userCategories = await Categories.find({
        userId: req.user._id,
      }).populate("categoryId");

      const expenseByCategories = userCategories.map(category => {
        const spent = monthlyExpenses
          .filter(
            exp =>
              exp.budgetCategoryId &&
              exp.budgetCategoryId._id.toString() ===
              category._id.toString()
          )
          .reduce((sum, exp) => sum + exp.amount, 0);
        return {
          categoryId: category._id,
          categoryName: category.categoryId.title,
          categoryMonthlyLimit: category.budgetLimit,
          spent,
        };
      });

      const totalMonthlyLimit = userCategories.reduce(
        (sum, cat) => sum + (cat.budgetLimit || 0),
        0
      );

      const budgetRemaining = totalMonthlyLimit - totalMonthlyExpenses;

      const rawPercentage = totalMonthlyLimit
        ? (totalMonthlyExpenses / totalMonthlyLimit) * 100
        : 0;

      const demographics = {
        totalMonthlyExpenses,
        totalMonthlyLimit,
        budgetRemaining,
        percentageUsed: Math.min(rawPercentage, 100).toFixed(2),
        isBudgetExceeded: totalMonthlyExpenses > totalMonthlyLimit,
      };

      return handlers.response.success({
        res,
        data: {
          expenses,
          demographics,
          expenseByCategories,
        },
      });
    } catch (err) {
      return handlers.response.failed({
        res,
        message: err.message,
      });
    }
  }
  async getExpenseTrackingByCategoryId(req, res) {
    try {
      const { id } = req.params;
      const now = new Date();

      if (!id) {
        return handlers.response.failed({
          res,
          message: "Category ID is required",
        });
      }

      const category = await Categories.findOne({
        _id: id,
        userId: req.user._id,
      });

      if (!category) {
        return handlers.response.unavailable({
          res,
          message: "Category not found",
        });
      }

      const expenses = await Expenses.find({
        userId: req.user._id,
        budgetCategoryId: id,
      }).populate("budgetCategoryId");

      const monthlyExpenses = expenses.filter(exp => {
        const expenseDate = new Date(exp.transactionDate);
        return (
          expenseDate.getMonth() === now.getMonth() &&
          expenseDate.getFullYear() === now.getFullYear()
        );
      });

      const totalMonthlyExpenses = monthlyExpenses.reduce(
        (sum, exp) => sum + (exp.amount || 0),
        0
      );

      const totalMonthlyLimit = category.budgetLimit || 0;
      const budgetRemaining = totalMonthlyLimit - totalMonthlyExpenses;

      const rawPercentage = totalMonthlyLimit
        ? (totalMonthlyExpenses / totalMonthlyLimit) * 100
        : 0;

      const demographics = {
        totalMonthlyExpenses,
        totalMonthlyLimit,
        budgetRemaining,
        percentageUsed: Math.min(rawPercentage, 100).toFixed(2),
        isBudgetExceeded: totalMonthlyExpenses > totalMonthlyLimit,
      };

      const expenseByCategories = [
        {
          categoryId: category._id,
          categoryName: category.categoryName,
          categoryMonthlyLimit: category.budgetLimit,
          spent: totalMonthlyExpenses,
        },
      ];

      return handlers.response.success({
        res,
        data: {
          expenses: monthlyExpenses,
          demographics,
          expenseByCategories,
        },
      });
    } catch (err) {
      return handlers.response.failed({
        res,
        message: err.message,
      });
    }
  }

  async getExpenseById(req, res) {
    try {
      const { id } = req.params;
      const expense = await Expenses.findOne({
        _id: id,
        userId: req.user._id,
      }).populate("budgetCategoryId");
      if (!expense)
        return handlers.response.unavailable({
          res,
          message: "Expense not found",
        });
      return handlers.response.success({ res, data: expense });
    } catch (err) {
      return handlers.response.failed({ res, message: err.message });
    }
  }

  async updateExpense(req, res) {
    try {
      const { id } = req.params;
      const updateFields = req.body;
      const updated = await Expenses.findOneAndUpdate(
        { _id: id, userId: req.user._id },
        updateFields,
        { new: true }
      );
      if (!updated)
        return handlers.response.unavailable({
          res,
          message: "Expense not found",
        });
      return handlers.response.success({
        res,
        data: updated,
        message: "Expense updated",
      });
    } catch (err) {
      return handlers.response.failed({ res, message: err.message });
    }
  }

  async deleteExpense(req, res) {
    try {
      const { id } = req.params;
      const deleted = await Expenses.findOneAndDelete({
        _id: id,
        userId: req.user._id,
      });
      if (!deleted)
        return handlers.response.unavailable({
          res,
          message: "Expense not found",
        });
      return handlers.response.success({ res, message: "Expense deleted" });
    } catch (err) {
      return handlers.response.failed({ res, message: err.message });
    }
  }
}

module.exports = new Service();
