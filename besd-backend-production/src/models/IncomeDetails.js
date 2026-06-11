const { Schema, model } = require("mongoose");

const incomeDetailsSchema = new Schema(
  {
    incomeSource: { type: String, trim: true, default: null },
    monthlyIncome: { type: Number, default: 0 },
    payFrequency: { type: String, trim: true, default: null },
    nextPayDate: { type: String, trim: true, default: null },
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
  },
  { timestamps: true }
);
const IncomeDetails = model("IncomeDetails", incomeDetailsSchema);

module.exports = IncomeDetails;