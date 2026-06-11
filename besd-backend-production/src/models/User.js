const { Schema, model } = require("mongoose");
const bcrypt = require("bcrypt");

const userSchema = new Schema(
  {
    firstName: { type: String, trim: true, default: null },
    lastName: { type: String, trim: true, default: null },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      sparse: true,
      index: true,
    },
    phoneNumber: { type: String, trim: true, default: null },
    socialToken: { type: String, trim: true, default: null },
    deviceToken: { type: String, trim: true, default: null },
    dob: { type: String, trim: true, default: null },
    address: { type: String, trim: true, default: null },
    city: { type: String, trim: true, default: null },
    state: { type: String, trim: true, default: null },
    zipCode: { type: String, trim: true, default: null },
    arrayUserId: { type: String, trim: true, default: null },
    arrayToken: { type: String, trim: true, default: null },
    plaidToken: { type: String, trim: true, default: null },
    arrayTokenExpiry: { type: Date, default: null },
    password: { type: String, trim: true, default: null },
    otp: { type: Number, default: null },
    otpExpiry: { type: Date, default: null },
    resetToken: { type: String, default: null },
    resetTokenExpiry: { type: Date, default: null },
    authProvider: {
      type: String,
      enum: ["google", "apple", "phone", "email", "fingerprint", "faceId"],
      trim: true,
      default: "email",
    },
    mfaKey: { type: String, trim: true, default: null },
    role: {
      type: String,
      enum: ["vendor", "user", "business", "admin"],
      trim: true,
      default: "user",
    },
    isActive: { type: Boolean, default: true },
    isVerified: { type: Boolean, default: false },
    isDeleted: { type: Boolean, default: false },
    isNotificationEnabled: { type: Boolean, default: false },
    isProfileCompleted: { type: Boolean, default: false },
    avatar: { type: String, trim: true, default: null },
  },
  { timestamps: true }
);

userSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  try {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

userSchema.methods.comparePassword = async function (candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

userSchema.set("toJSON", {
  transform: function (doc, ret) {
    delete ret.password;
    delete ret.socialToken;
    delete ret.deviceToken;
    delete ret.otp;
    delete ret.otpExpiry;
    delete ret.__v;
    return ret;
  },
});

const User = model("User", userSchema);

module.exports = User;
