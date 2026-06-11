const FinancialGoals = require("../models/FinancialGoals");
const { handlers } = require("../utils/response-handlers");

class Service {
  async createFinancialGoal(req, res) {
    try {
      const {
        goalType,
        goalName,
        targetAmount,
        targetDate,
        monthlyContribution,
        categoryId
      } = req.body;
      
      const goal = new FinancialGoals({
        goalType,
        goalName,
        targetAmount,
        targetDate,
        monthlyContribution,
        categoryId,
        userId: req.user._id
      });
      await goal.save();
      return handlers.response.success({ res, data: goal, message: "Goal created" });
    } catch (err) {
      return handlers.response.failed({ res, message: err.message });
    }
  }

  async getFinancialGoals(req, res) {
    try {
      const goals = await FinancialGoals.findOne({ userId: req.user._id });
      return handlers.response.success({ res, data: goals });
    } catch (err) {
      return handlers.response.failed({ res, message: err.message });
    }
  }

  async updateFinancialGoal(req, res) {
    try {
      const { id } = req.params;
      const {
        goalType,
        goalName,
        targetAmount,
        targetDate,
        monthlyContribution,
        categoryId
      } = req.body;
      const updateFields = {
        ...(goalType !== undefined && { goalType }),
        ...(goalName !== undefined && { goalName }),
        ...(targetAmount !== undefined && { targetAmount }),
        ...(targetDate !== undefined && { targetDate }),
        ...(monthlyContribution !== undefined && { monthlyContribution }),
        ...(categoryId !== undefined && { categoryId })
      };
      const updated = await FinancialGoals.findOneAndUpdate(
        { _id: id, userId: req.user._id },
        updateFields,
        { new: true }
      );
      if (!updated) return handlers.response.notFound({ res, message: "Not found" });
      return handlers.response.success({ res, data: updated, message: "Goal updated" });
    } catch (err) {
      return handlers.response.failed({ res, message: err.message });
    }
  }

  async deleteFinancialGoal(req, res) {
    try {
      const { id } = req.params;
      const deleted = await FinancialGoals.findOneAndDelete({ _id: id, userId: req.user._id });
      if (!deleted) return handlers.response.notFound({ res, message: "Not found" });
      return handlers.response.success({ res, message: "Deleted" });
    } catch (err) {
      return handlers.response.failed({ res, message: err.message });
    }
  }
}

module.exports = new Service();
