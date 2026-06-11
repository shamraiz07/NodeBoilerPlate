const { Schema, model } = require("mongoose");

const purchasedSubscriptionsSchema = new Schema(
  {
    subscriptionName: { type: String, trim: true, default: null },
    subscriptionCost: { type: Number, default: 0 },
    billingCycle: { type: String, default: null },
    nextBillingCycle: { type: String, default: null },
    categoryId: {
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
const PurchasedSubscriptions = model(
  "PurchasedSubscriptions",
  purchasedSubscriptionsSchema
);

module.exports = PurchasedSubscriptions;
