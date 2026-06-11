const Categories = require("../models/Categories");
const { handlers } = require("../utils/response-handlers");

class Service {
  async saveCategories(req, res) {
    try {
      const { title, plaidCategoryId } = req.body;

      const hasTitle = await Categories.findOne({ title });
      if (hasTitle)
        return handlers.response.failed({
          res,
          message: "Category with this title already exists",
        });

      const result = new Categories({
        title,
        plaidCategoryId,
        userId: req.user._id,
      });
      await result.save();
      return handlers.response.success({
        res,
        data: result,
        message: "Category saved",
      });
    } catch (err) {
      return handlers.response.failed({ res, message: err.message });
    }
  }

  async getCategories(req, res) {
    try {
      const categories = await Categories.find();
      return handlers.response.success({ res, data: categories });
    } catch (err) {
      return handlers.response.failed({ res, message: err.message });
    }
  }

  async updateCategory(req, res) {
    try {
      const { id } = req.params;
      const { title } = req.body;
      const updateFields = {
        ...(title !== undefined && { title }),
      };
      const updated = await Categories.findOneAndUpdate(
        { _id: id, userId: req.user._id },
        updateFields,
        { new: true }
      );
      if (!updated)
        return handlers.response.notFound({ res, message: "Not found" });
      return handlers.response.success({
        res,
        data: updated,
        message: "Category updated",
      });
    } catch (err) {
      return handlers.response.failed({ res, message: err.message });
    }
  }

  async deleteCategory(req, res) {
    try {
      const { id } = req.params;
      const deleted = await Categories.findOneAndDelete({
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
