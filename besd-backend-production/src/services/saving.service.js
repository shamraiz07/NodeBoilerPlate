const { handlers } = require("../utils/response-handlers");
const Savings = require("../models/Saving");

exports.createSaving = async (req, res) => {
  try {
    const { goalTitle, targetAmount, targetDate } = req.body;
    const userId = req.user._id;
    const saving = new Savings({ goalTitle, targetAmount, targetDate, userId });
    await saving.save();

    return handlers.response.success({
      res,
      data: saving,
      message: "Saving created",
    });
  } catch (err) {
    return handlers.response.failed({ res, message: err.message });
  }
};

exports.addAmount = async (req, res) => {
  try {
    const { savingId } = req.params;
    const { amount } = req.body;
    const saving = await Savings.findOne({
      _id: savingId,
      userId: req.user._id,
    });
    if (!saving) throw new Error("Saving not found");
    saving.amounts.push({ amount, date: new Date() });
    await saving.save();

    return handlers.response.success({
      res,
      data: saving,
      message: "Amount added to saving",
    });
  } catch (err) {
    return handlers.response.failed({ res, message: err.message });
  }
};

exports.getMySavings = async (req, res) => {
  try {
    const savings = await Savings.find({ userId: req.user._id });
    const result = savings.map((s) => {
      const totalAmount = s.amounts.reduce((sum, a) => sum + a.amount, 0);
      return {
        _id: s._id,
        goalTitle: s.goalTitle,
        targetAmount: s.targetAmount,
        targetDate: s.targetDate,
        totalAmount,
        createdAt: s.createdAt,
        updatedAt: s.updatedAt,
      };
    });
    return handlers.response.success({
      res,
      data: result,
      message: "Savings retrieved successfully",
    });
  } catch (err) {
    return handlers.response.failed({ res, message: err.message });
  }
};
exports.getMySavingsById = async (req, res) => {
  try {
    const savings = await Savings.find({ userId: req.user._id,_id:req.params.id });
    const result = savings.map((s) => {
      const totalAmount = s.amounts.reduce((sum, a) => sum + a.amount, 0);
      return {
        _id: s._id,
        goalTitle: s.goalTitle,
        targetAmount: s.targetAmount,
        targetDate: s.targetDate,
        totalAmount,
        createdAt: s.createdAt,
        updatedAt: s.updatedAt,
      };
    });
    return handlers.response.success({
      res,
      data: result,
      message: "Savings retrieved successfully",
    });
  } catch (err) {
    return handlers.response.failed({ res, message: err.message });
  }
};
exports.editMySavings = async (req, res) => {
  try {
    const { id } = req.params;
    const { goalTitle, targetAmount, targetDate } = req.body;
    const userId = req.user._id;

    const saving = await Savings.findOneAndUpdate(
      { _id: id, userId },
      { goalTitle, targetAmount, targetDate },
      { new: true }
    );
    if (!saving) throw new Error("Saving not found or not authorized");

    return handlers.response.success({
      res,
      data: saving,
      message: "Saving updated successfully",
    });
  } catch (err) {
    return handlers.response.failed({ res, message: err.message });
  }
};

exports.deleteSaving = async (req, res) => {
  try {
    const { savingId } = req.params;
    const userId = req.user._id;
    const saving = await Savings.findOneAndDelete({ _id: savingId, userId });
    if (!saving) throw new Error("Saving not found or not authorized");

    return handlers.response.success({
      res,
      data: null,
      message: "Saving deleted successfully",
    });
  } catch (err) {
    return handlers.response.failed({ res, message: err.message });
  }
};
