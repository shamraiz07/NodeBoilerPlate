const { Schema, model } = require("mongoose");

const financialGoalsSchema = new Schema(
  {
    goalType: { type: String, trim: true, default: null },
    goalName: { type: String, trim: true, default: null },
    targetAmount: { type: Number, default: 0 },
    targetDate: { type: String, default: null },
    monthlyContribution: { type: Number, trim: true, default: null },
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
    categoryId: {
      type: Schema.Types.ObjectId,
      ref: "BudgetCategories",
    },
  },
  { timestamps: true }
);
const FinancialGoals = model("FinancialGoals", financialGoalsSchema);

module.exports = FinancialGoals;
