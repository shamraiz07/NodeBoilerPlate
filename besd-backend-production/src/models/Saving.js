const { Schema, model } = require("mongoose");

const savingsSchema = new Schema(
  {
    goalTitle: { type: String, trim: true, default: null },
    targetAmount: { type: Number, default: 0 },
    targetDate: { type: String, default: null },
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
    amounts: [
      {
        amount: { type: Number, default: 0 },
        date: { type: Date, default: null },
      },
    ],
  },
  { timestamps: true }
);
const Savings = model("Savings", savingsSchema);

module.exports = Savings;