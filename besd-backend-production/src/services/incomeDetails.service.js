const IncomeDetails = require("../models/IncomeDetails");
const User = require("../models/User");
const { handlers } = require("../utils/response-handlers");

class Service {
  async createIncomeDetail(req, res) {
    try {
      const {
        incomeSource,
        monthlyIncome,
        payFrequency,
        nextPayDate
      } = req.body;
      const incomeDetail = new IncomeDetails({
        incomeSource,
        monthlyIncome,
        payFrequency,
        nextPayDate,
        userId: req.user._id
      });
      await incomeDetail.save();
      // const updatedUser = await User.findByIdAndUpdate(
      //   req.user._id,
      //   { isProfileCompleted: true },
      //   { new: true }
      // );
      return handlers.response.success({ res, data: incomeDetail, message: "Income detail created" });
    } catch (err) {
      return handlers.response.failed({ res, message: err.message });
    }
  }

  async getIncomeDetails(req, res) {
    try {
      const details = await IncomeDetails.findOne({ userId: req.user._id });
      return handlers.response.success({ res, data: details });
    } catch (err) {
      return handlers.response.failed({ res, message: err.message });
    }
  }

  async updateIncomeDetail(req, res) {
    try {
      const { id } = req.params;
      const {
        incomeSource,
        monthlyIncome,
        payFrequency,
        nextPayDate
      } = req.body;
      const updateFields = {
        ...(incomeSource !== undefined && { incomeSource }),
        ...(monthlyIncome !== undefined && { monthlyIncome }),
        ...(payFrequency !== undefined && { payFrequency }),
        ...(nextPayDate !== undefined && { nextPayDate })
      };
      const updated = await IncomeDetails.findOneAndUpdate(
        { _id: id, userId: req.user._id },
        updateFields,
        { new: true }
      );
      if (!updated) return handlers.response.notFound({ res, message: "Not found" });
      return handlers.response.success({ res, data: updated, message: "Income detail updated" });
    } catch (err) {
      return handlers.response.failed({ res, message: err.message });
    }
  }

  async deleteIncomeDetail(req, res) {
    try {
      const { id } = req.params;
      const deleted = await IncomeDetails.findOneAndDelete({ _id: id, userId: req.user._id });
      if (!deleted) return handlers.response.notFound({ res, message: "Not found" });
      return handlers.response.success({ res, message: "Deleted" });
    } catch (err) {
      return handlers.response.failed({ res, message: err.message });
    }
  }
}

module.exports = new Service();
