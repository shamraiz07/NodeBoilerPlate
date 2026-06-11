const { Schema, model } = require("mongoose");

const categoriesSchema = new Schema(
  {
    title: { type: String, trim: true, default: null },
    plaidCategoryId: { type: Number, default: null },
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
    type: { type: String, default: "user" },
  },
  { timestamps: true }
);
const Categories = model("Categories", categoriesSchema);

module.exports = Categories;