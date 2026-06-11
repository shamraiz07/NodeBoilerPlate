const { Schema, model } = require("mongoose");

const assetsSchema = new Schema(
  {
    plaidAssetToken: { type: String, default: null },
    plaidReportId: { type: String, default: null },
    reportData: { type: Object, default: {} },
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
  },
  { timestamps: true }
);
const Assets = model("Assets", assetsSchema);

module.exports = Assets;
