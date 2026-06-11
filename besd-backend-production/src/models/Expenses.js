const { Schema, model } = require("mongoose");

const expensesSchema = new Schema(
  {
    amount: { type: Number, default: 0 },
    transactionDate: { type: String, trim: true, default: null },
    budgetCategoryId: {
      type: Schema.Types.ObjectId,
      ref: "BudgetCategories",
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
  },
  { timestamps: true }
);
const Expenses = model("Expenses", expensesSchema);

module.exports = Expenses;