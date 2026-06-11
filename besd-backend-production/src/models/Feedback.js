const { Schema, model } = require("mongoose");

const feedbackSchema = new Schema(
  {
   feature:{
    type: String,
    trim: true,
    required: true
   },
   rating:{
    type: Number,
    required: true,
    min: 1,
    max: 5
   },
   comment:{
    type: String,
    trim: true,
    default: null
   },
   userId: {
    type: Schema.Types.ObjectId,
    ref: "User",
   },
  },
  { timestamps: true }
);
const Feedback = model("Feedback", feedbackSchema);

module.exports = Feedback;