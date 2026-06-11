const { Schema, model } = require("mongoose");

const budgetCategoriesSchema = new Schema(
  {
    budgetLimit: { type: Number, default: 0 },
    budgetFor: {
      type: String,
      default: "monthly",
      enum: ["monthly", "yearly", "weekly"],
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
    categoryId: {
      type: Schema.Types.ObjectId,
      ref: "Categories",
    },
  },
  { timestamps: true }
);
const BudgetCategories = model("BudgetCategories", budgetCategoriesSchema);

module.exports = BudgetCategories;
