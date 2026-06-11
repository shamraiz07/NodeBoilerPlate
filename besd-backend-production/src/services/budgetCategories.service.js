const BudgetCategories = require("../models/BudgetCategories");
const { handlers } = require("../utils/response-handlers");

class Service {
  async bulkSaveBudgetCategories(req, res) {
    try {
      const categories = req.body.categories.map((cat) => ({
        categoryId: cat.categoryId,
        budgetLimit: cat.budgetLimit,
        budgetFor: cat.budgetFor,
        userId: req.user._id,
      }));
      const result = await BudgetCategories.insertMany(categories);
      return handlers.response.success({
        res,
        data: result,
        message: "Budget categories saved",
      });
    } catch (err) {
      return handlers.response.failed({ res, message: err.message });
    }
  }
  async saveBudgetCategories(req, res) {
    try {
      const { categoryId, budgetLimit, budgetFor } = req.body;
      const result = new BudgetCategories({
        categoryId,
        budgetLimit,
        budgetFor,
        userId: req.user._id,
      });
      await result.save();
      return handlers.response.success({
        res,
        data: result,
        message: "Budget category saved",
      });
    } catch (err) {
      return handlers.response.failed({ res, message: err.message });
    }
  }
  async createBudgetCategories(req, res) {
    try {
      const { categoryId, monthlyBudgetLimit } = req.body;
      const newCategory = new BudgetCategories({
        categoryId,
        monthlyBudgetLimit,
        userId: req.user._id,
      });
      const result = await newCategory.save();
      return handlers.response.success({
        res,
        data: result,
        message: "Budget category created",
      });
    } catch (err) {
      return handlers.response.failed({ res, message: err.message });
    }
  }

  async getBudgetCategories(req, res) {
    try {
      const categories = await BudgetCategories.find({ userId: req.user._id }).populate('categoryId');
      return handlers.response.success({ res, data: categories });
    } catch (err) {
      return handlers.response.failed({ res, message: err.message });
    }
  }
  async getBudgetCategoryById(req, res) {
    try {
      const { id } = req.params;
      const categories = await BudgetCategories.findById(id).populate('categoryId');
      if(!categories){
        return handlers.response.notFound({ res, message: "Not found" });
      }
      if(categories.userId.toString() !== req.user._id.toString()){
        return handlers.response.unauthorized({ res, message: "Unauthorized" });
      }
      return handlers.response.success({ res, data: categories });
    } catch (err) {
      return handlers.response.failed({ res, message: err.message });
    }
  }

  async updateBudgetCategory(req, res) {
    try {
      const { id } = req.params;
      const { categoryId, budgetLimit, budgetFor } = req.body;
      const updateFields = {
        ...(categoryId !== undefined && { categoryId }),
        ...(budgetLimit !== undefined && { budgetLimit }),
        ...(budgetFor !== undefined && { budgetFor }),
      };
      const updated = await BudgetCategories.findOneAndUpdate(
        { _id: id, userId: req.user._id },
        updateFields,
        { new: true }
      );
      if (!updated)
        return handlers.response.notFound({ res, message: "Not found" });
      return handlers.response.success({
        res,
        data: updated,
        message: "Budget category updated",
      });
    } catch (err) {
      return handlers.response.failed({ res, message: err.message });
    }
  }

  async deleteBudgetCategory(req, res) {
    try {
      const { id } = req.params;
      const deleted = await BudgetCategories.findOneAndDelete({
        _id: id,
        userId: req.user._id,
      });
      if (!deleted)
        return handlers.response.notFound({ res, message: "Not found" });
      return handlers.response.success({ res, message: "Deleted" });
    } catch (err) {
      return handlers.response.failed({ res, message: err.message });
    }
  }
}

module.exports = new Service();
