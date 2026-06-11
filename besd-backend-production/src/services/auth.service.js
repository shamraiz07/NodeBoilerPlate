const { handlers } = require("../utils/response-handlers");
const {
  emailValidator,
  generateOTPExpiry,
  generateToken,
  generateOTP,
} = require("../utils/helpers");
const bcrypt = require("bcrypt");
const sendMail = require("../config/nodemailer");
const mongoose = require("mongoose");
const User = require("../models/User");
const Feedback = require("../models/Feedback");
const logger = require("../config/logger");
const twilio = require("twilio");
const twilioClient = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
const nodemailer = require("nodemailer");
const transporter = nodemailer.createTransport({
 service: "gmail",
 auth: {
 user: process.env.EMAIL_USER,
 pass: process.env.EMAIL_PASS,
 },
});
const {
  ARRAY_APP_KEY,
  ARRAY_URL,
  ARRAY_CLIENT_TOKEN,
  PLAID_URL,
  PLAID_CLIENT_ID,
  PLAID_SECRET,
} = require("../config/env");
const { default: axios } = require("axios");
const e = require("express");
const { addMinutes } = require("date-fns");

class Service {
  constructor() {
    this.user = User;
    this.feedback = Feedback;
  }

  async signUp(req, res) {
    try {
      const {
        email,
        password,
        firstName,
        lastName,
        dob,
        phoneNumber,
        role,
        ssn,
        address,
        city,
        state,
        zipCode,
      } = req.body;
      const avatar = req.file ? req.file.location : null;

      if (!email && !phoneNumber) {
        return handlers.response.error({
          res,
          message: "Email or phone number is required...",
        });
      }
      if (
        !password ||
        !firstName ||
        !lastName ||
        // !dob ||
        !phoneNumber ||
        !role ||
        // !ssn ||
        !address ||
        !city ||
        !state ||
        !zipCode ||
        !email
      ) {
        return handlers.response.error({
          res,
          message: "All fields are required...",
        });
      }
      // Age validation
      if (dob) {
        const birthDate = new Date(dob);
        const today = new Date();
        let age = today.getFullYear() - birthDate.getFullYear();
        const monthDiff = today.getMonth() - birthDate.getMonth();
        if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
          age--;
        }
        if (age < 18) {
          return handlers.response.error({ res, message: "User must be at least 18 years old." });
        }
      }

      // Validate email if provided
      if (email && !emailValidator(email)) {
        return handlers.response.error({ res, message: "Invalid email..." });
      }

      const query = { role };
      if (email && phoneNumber) {
        query.$or = [{ email }, { phoneNumber }];
      } else if (email) {
        query.email = email;
      } else if (phoneNumber) {
        query.phoneNumber = phoneNumber;
      }

      const existingUser = await this.user.findOne(query);
      if (existingUser && existingUser.isVerified) {
        return handlers.response.error({
          res,
          message: "User with this email or phone number already exists...",
        });
      }

      const otpExpiry = generateOTPExpiry(10);
      const otp = 123456;
      // const otp = generateOTP();

      let user;
      if (existingUser && !existingUser.isVerified) {
        existingUser.otp = otp;
        existingUser.otpExpiry = otpExpiry;
        if (email) existingUser.email = email;
        if (phoneNumber) existingUser.phoneNumber = phoneNumber;
        if (dob) existingUser.dob = dob;
        if (firstName) existingUser.firstName = firstName;
        if (lastName) existingUser.lastName = lastName;
        if (password) existingUser.password = password;
        if (avatar) existingUser.avatar = avatar;
        if (address) existingUser.address = address;
        if (city) existingUser.city = city;
        if (state) existingUser.state = state;
        if (zipCode) existingUser.zipCode = zipCode;
        user = await existingUser.save();
      } else {
        const arrayPayload = {
          address: {
            street: address,
            city: city,
            state: state,
            zip: zipCode,
          },
          appKey: ARRAY_APP_KEY,
          firstName: firstName,
          lastName: lastName,
          ssn: ssn || null,
          dob: dob || null,
          email: email,
          phoneNumber: phoneNumber,
          language: "en-US",
        };
        let arrayUserId = null;
        if (role === "user") {
          try {
            const arrayResponse = await axios.post(`${ARRAY_URL}/user/v2`, arrayPayload);
            arrayUserId = arrayResponse.data.userId;
          } catch (error) {
            logger.error({
              message: "Array user creation failed, but continuing with local signup",
              error: error.response ? error.response.data : error.message,
            });
            // We continue even if Array fails to allow local testing
          }
        }

        user = await this.user.create({
          email: email || null,
          phoneNumber: phoneNumber || null,
          role,
          authProvider: "email",
          otp,
          otpExpiry,
          arrayUserId: arrayUserId,
          isProfileCompleted: false,
          firstName: firstName || null,
          lastName: lastName || null,
          password: password || null,
          avatar: avatar || null,
          dob: dob || null,
          address: address || null,
          city: city || null,
          state: state || null,
          zipCode: zipCode || null,
        });
      }

      // Send OTP via email if email is provided
      if (email) {
        await sendMail(
          user.email,
          "Email Verification OTP",
          `Your email verification OTP is: ${otp}\n\nThis OTP will expire in 10 minutes.`
        );
      }
      // TODO: Send OTP via SMS if only phone number is provided

      return handlers.response.success({
        res,
        message: `User registered successfully. OTP sent to ${email ? "email" : "phone"
          }.`,
        data: { userId: user._id },
      });
    } catch (error) {
      logger.error({ message: error.message });
      return handlers.response.failed({ res, message: error.message });
    }
  }

  async signIn(req, res) {
    try {
      const { email, phoneNumber, deviceToken, role, password } = req.body;

      // At least one identifier (email or phone) is required
      if (!email && !phoneNumber) {
        return handlers.response.error({
          res,
          message: "Email or phone number is required...",
        });
      }

      if (!deviceToken || !role || !password) {
        return handlers.response.error({
          res,
          message: "Device token, role, and password are required...",
        });
      }

      if (!["user", "business"].includes(role)) {
        return handlers.response.error({ res, message: "Invalid role..." });
      }

      // Validate email if provided
      if (email && !emailValidator(email)) {
        return handlers.response.error({ res, message: "Invalid email..." });
      }

      // Find user by email or phone number
      const query = { role };
      if (email) {
        query.email = email;
      } else if (phoneNumber) {
        query.phoneNumber = phoneNumber;
      }

      const user = await this.user.findOne(query);
      if (!user) {
        return handlers.response.unavailable({
          res,
          message: "Account not found. Please sign up first.",
        });
      }

      const isMatch = await bcrypt.compare(password, user.password);
      if (!isMatch) {
        return handlers.response.error({
          res,
          message: "Incorrect password.",
        });
      }

      if (!user.isActive) {
        return handlers.response.unavailable({
          res,
          message: "Account is deactivated. Please contact support.",
        });
      }

      if (user.isDeleted) {
        return handlers.response.error({
          res,
          message: "Login failed. This account is no longer active.",
        });
      }

      if (!user.isVerified) {
        return handlers.response.error({
          res,
          message: "Account not verified. Please verify your account first.",
        });
      }

      const otpExpiry = generateOTPExpiry(10);
      const otp = 123456;
      // const otp = generateOTP();

      user.otp = otp;
      user.otpExpiry = otpExpiry;
      user.deviceToken = deviceToken;
      await user.save();

      // Send OTP via email if email exists
      if (user.email) {
        await sendMail(
          user.email,
          "Login OTP",
          `Your login OTP is: ${otp}\n\nThis OTP will expire in 10 minutes.`
        );
      }
      // TODO: Send OTP via SMS if only phone number exists

      return handlers.response.success({
        res,
        message: `OTP sent to ${user.email ? "email" : "phone"}`,
        data: { userId: user._id },
      });
    } catch (error) {
      logger.error({ message: error.message });
      return handlers.response.failed({ res, message: error.message });
    }
  }

  async verifyOTP(req, res) {
    try {
      const { userId, otp, type } = req.body;

      if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
        return handlers.response.error({ res, message: "Invalid User ID..." });
      }

      if (!otp) {
        return handlers.response.error({ res, message: "OTP is required..." });
      }

      const user = await this.user.findById(userId);
      if (!user) {
        return handlers.response.unavailable({
          res,
          message: "User not found...",
        });
      }

      if (!user.otp || !user.otpExpiry) {
        return handlers.response.unavailable({
          res,
          message: "OTP not found or expired. Please request a new one...",
        });
      }

      const currentTime = new Date();
      if (user.otpExpiry.getTime() <= currentTime.getTime()) {
        user.otp = null;
        user.otpExpiry = null;
        await user.save();

        return handlers.response.error({ res, message: "OTP has expired..." });
      }

      if (user.otp !== Number(otp)) {
        return handlers.response.error({ res, message: "Invalid OTP..." });
      }

      const payload = { _id: user._id };
      const authToken = generateToken(payload);
      user.otp = null;
      user.otpExpiry = null;
      user.isVerified = true;
      user.isDeleted = false;
      await user.save();
      if (type && type === "forgot") {
        const resetToken = generateToken({ _id: user._id }, {}, "15m");
        const resetExpiry = new Date(Date.now() + 15 * 60 * 1000);
        user.resetTokenExpiry = resetExpiry;
        user.resetToken = resetToken;
        await user.save();

        return handlers.response.success({
          res,
          message: "OTP Verification Successful",
          data: { user, resetToken },
        });
      }
      return handlers.response.success({
        res,
        message: "OTP Verification Successful",
        data: { user, token: authToken },
      });
    } catch (error) {
      logger.error({ message: error.message });
      return handlers.response.failed({ res, message: error.message });
    }
  }

  async resendOTP(req, res) {
    try {
      const { userId } = req.body;

      if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
        return handlers.response.error({ res, message: "Invalid User ID..." });
      }

      const user = await this.user.findById(userId);
      if (!user) {
        return handlers.response.unavailable({
          res,
          message: "User not found...",
        });
      }

      const otp = 123456;
      // const otp = generateOTP();
      user.otp = otp;
      user.otpExpiry = generateOTPExpiry(10);
      await user.save();

      // Send OTP via email if email exists
      if (user.email) {
        await sendMail(
          user.email,
          "Email Verification OTP",
          `Your email verification OTP is: ${otp}\n\nThis OTP will expire in 10 minutes.`
        );
      }
      // TODO: Send OTP via SMS if only phone number exists

      return handlers.response.success({
        res,
        message: `OTP resent successfully to ${user.email ? "email" : "phone"}`,
      });
    } catch (error) {
      logger.error({ message: error.message });
      return handlers.response.failed({ res, message: error.message });
    }
  }

  async socialLogin(req, res) {
    try {
      const {
        role,
        authProvider,
        phoneNumber,
        email,
        socialToken,
        deviceToken,
      } = req.body;

      if (!role || !authProvider ) {
        return handlers.response.error({
          res,
          message:
            "Role, auth provider, device token, and social token are required...",
        });
      }

      if (!["user", "business"].includes(role)) {
        return handlers.response.error({ res, message: "Invalid role..." });
      }

      if (
        !["phone", "google", "apple", "fingerprint", "faceId"].includes(
          authProvider
        )
      ) {
        return handlers.response.error({
          res,
          message: "Invalid Auth Provider...",
        });
      }

      let user;

      if (authProvider === "phone") {
        if (!phoneNumber) {
          return handlers.response.error({
            res,
            message: "Phone number is required...",
          });
        }

        user = await this.user.findOne({
          phoneNumber,
          role,
        });

        if (user && !user.isActive) {
          return handlers.response.unavailable({
            res,
            message: "Account is deactivated. Please contact support.",
          });
        }

        if (!user) {
          user = await this.user.create({
            role,
            phoneNumber,
            authProvider,
            deviceToken,
            socialToken,
            isVerified: true,
          });
        }

        const authToken = generateToken({ _id: user._id });
         await twilioClient.messages.create({
          body: ``,
          from: process.env.TWILIO_PHONE_NUMBER,
          to: phoneNumber,
        });


        const generatedOTP = Math.floor(100000 + Math.random() * 900000).toString();
          await twilioClient.messages.create({
            body: `Your OTP for login is: ${generatedOTP}`,
            from: process.env.TWILIO_PHONE_NUMBER,
            to: phoneNumber,
          });
        user.deviceToken = deviceToken;
        user.otp = generatedOTP
        user.socialToken = socialToken;
        await user.save();

        return handlers.response.success({
          res,
          message: user.isNew
            ? "User registered successfully"
            : "Login successful",
          data: { user, token: authToken },
        });
      } else if (authProvider === "google" || authProvider === "apple") {
        if (!email) {
          return handlers.response.error({
            res,
            message: "Email is required for social login...",
          });
        }

        user = await this.user.findOne({ email, role });

        if (!user) {
          user = await this.user.create({
            role,
            email,
            authProvider,
            deviceToken,
            socialToken,
            isVerified: true,
          });
        } else if (user.authProvider !== authProvider) {
          return handlers.response.error({
            res,
            message:
              "This email is already registered with . Please use that method to login.",
          });
        }

        
        const authToken = generateToken({ _id: user._id });
        user.deviceToken = deviceToken;
        user.socialToken = socialToken;
        await user.save();

        return handlers.response.success({
          res,
          message: user.isNew
            ? "User registered successfully"
            : "Login successful",
          data: { user, token: authToken },
        });
      } else if (authProvider === "fingerprint" || authProvider === "faceId") {
        user = await this.user.findOne({
          role,
          authProvider,
          mfaKey: socialToken,
        });

        if (!user) {
          return handlers.response.unavailable({
            res,
            message:
              "No account found for the provided device. Please login using email/phone and set up biometric login.",
          });
        }
        if (user && !user.isActive) {
          return handlers.response.unavailable({
            res,
            message: "Account is deactivated. Please contact support.",
          });
        }
        const authToken = generateToken({ _id: user._id });
        user.deviceToken = deviceToken;
        await user.save();

        return handlers.response.success({
          res,
          message: "Login successful",
          data: { user, token: authToken },
        });
      } else {
        return handlers.response.error({
          res,
          message: "Something went wrong",
        });
      }
    } catch (error) {
      logger.error({ message: error.message });
      return handlers.response.failed({ res, message: error.message });
    }
  }

  async arrayEnrollProducts(req, res) {
    try {
      if (!req.user || !req.user._id) {
        return handlers.response.unauthorized({
          res,
          message: "User not logged in...",
        });
      }

      const user = await this.user.findById(req.user._id);
      if (!user) {
        return handlers.response.unavailable({
          res,
          message: "User not found...",
        });
      }

      await axios
        .post(
          `${ARRAY_URL}/monitoring/v2/batch`,
          {
            userId: user.arrayUserId,
            enrollmentCode: [
              "autoProductRefresh",
              "creditScoreChangeAlertEfx",
              "creditScoreChangeAlertExp",
              "creditScoreChangeAlertTui",
              // "creditScoreCoach",
              // "creditScoreDetails",
              "efx1bInstantMonitoring",
              "efx1bStandardMonitoring",
              "efx1bStandardMonitoringReportScorePMPM",
              "exp1bInstantMonitoring",
              "exp1bStandardMonitoring",
              "exp1bStandardMonitoringWithScoreTracker",
              "exp2bStandardMonitoring",
              "exp3bStandardMonitoring",
              "expNonTraditionalMonitoring",
              "expScoreSimulator",
              "idpAutoTitleMonitoring",
              "idpBreachedFreeScan",
              "idpBreachedMonitoring",
              "idpBreachedFamilyMonitoring",
              "idpBundle1Insurance1mmRestoreBundleMonitoring",
              "idpBundle2Monitoring",
              "idpChangeOfAddressMonitoring",
              "idpCourtRecordsMonitoring",
              "idpDarkWebMonitoring",
              "idpDarkWebMonitoringV2",
              "idpDarkWebMonitoringV2Medical",
              "idpFinancialThresholdMonitoring",
              "idpHomeTitleMonitoring",
              "idpInsurance1mmRestore",
              "idpInsurance1MRestore",
              "idpInsurance1MRestorePlusFamily",
              "idpInsurance1MRestorePlusSpouse",
              "idpInsurance3MCashRecoveryPro",
              "idpInsurance3MCashRecoveryProPlusFamily",
              "idpInsurance3MCashRecoveryProPlusSpouse",
              "idpInsurance3MRestore",
              "idpInsurance3MRestorePlusSpouse",
              "idpInsurance5MCashRecoveryPro",
              "idpInsurance5MCashRecoveryProPlusFamily",
              "idpInsurance5MCashRecoveryProPlusSpouse",
              "idpNeighborhoodWatch",
              "idpNeighborhoodWatch3Address",
              "idpSocialMediaMonitoring",
              "idpSSN10Monitoring",
              "idpSSNMonitoring",
              "idpSSNUnlimitedMonitoring",
              "idpSurfaceWebMonitoring",
              "idpTelecomSpoofingMonitoring",
              "mcmCreditProtection",
              "ppPIPMonitoringAndRemoval",
              "ppPIPMonitoringAndRemovalStandalone",
              "ppPIPApiMonitoringAndRemoval",
              "ppPIPScanOnly",
              "scoreTrackerAutoExp",
              "smTransactionSourcePlaid",
              "subscriptionManagerEnrichmentAndCancellation",
              "subscriptionManagerEnrichmentOnly",
              "tui1bCreditLock",
              "tui1bEnhancedMonitoring",
              "tui1bInstantEnhancedMonitoring",
              "tui1bInstantMonitoring",
              "tui1bScoreSimulator",
              "tui1bStandardMonitoring",
            ],
          },
          {
            headers: {
              "x-credmo-client-token": ARRAY_CLIENT_TOKEN,
              "x-array-user-token": user.arrayToken,
            },
          }
        )
        .then(async (response) => {

          return handlers.response.success({
            res,
            message: "Products enrolled successfully in Array service",
            data: response.data,
          });
        })
        .catch((error) => {
          logger.error({
            message: "Array product enrollment failed",
            error: error.message,
          });
          console.log("array enroll ERROR>>>, ", error)
          throw new Error("Failed to enroll products in Array service");
        });
    } catch (error) {
      logger.error({ message: error.message });
      return handlers.response.failed({ res, message: error.message });
    }
  }

  async checkArrayOnBoardingStatus(req, res) {
    try {
      const user = await User.findById(req.user._id);
      if (!user) {
        return handlers.response.error({
          res,
          message: "Unable to find User",
        });
      }
      if (user.arrayToken) {
        return handlers.response.success({
          res,
          message: "User has completed onBoarding",
          data: { isOnBoarded: true },
        });
      } else {
        return handlers.response.success({
          res,
          message: "User has not completed onBoarding",
          data: { isOnBoarded: false },
        });
      }
    } catch (error) {
      logger.error({ message: error.message });
      return handlers.response.failed({ res, message: error.message });
    }
  }

  async updateBiometric(req, res) {
    try {
      if (!req.user || !req.user._id) {
        return handlers.response.unauthorized({
          res,
          message: "User not logged in...",
        });
      }
      const { authProvider, socialToken } = req.body;

      if (!authProvider || !socialToken) {
        return handlers.response.error({
          res,
          message: "Auth provider and social token are required",
        });
      }
      const user = await this.user.findById(req.user._id);
      if (!user) {
        return handlers.response.unavailable({
          res,
          message: "User not found...",
        });
      }
      user.authProvider = authProvider;
      user.mfaKey = socialToken;
      await user.save();

      return handlers.response.success({
        res,
        message: "Biometric updated successfully",
        data: { user },
      });
    } catch (error) {
      logger.error({ message: error.message });
      return handlers.response.failed({ res, message: error.message });
    }
  }

  async updateProfile(req, res) {
    const updates = req.body;
    const { phoneNumber, firstName, lastName, dob, ssn, address, city, state, zipCode } = req.body
    try {
      if (!req.user || !req.user._id) {
        return handlers.response.unauthorized({
          res,
          message: "User not logged in...",
        });
      }
      const avatar = req.file ? req.file.location : null;


      // Handle avatar upload
      if (req.file) updates.avatar = req.file.location;

      const user = await this.user.findById(req.user._id);
      if (!user) {
        return handlers.response.unavailable({
          res,
          message: "User not found...",
        });
      }
      if (user.role === "user") {
        const arrayPayload = {
          address: {
            street: address,
            city: city,
            state: state,
            zip: zipCode,
          },
          appKey: ARRAY_APP_KEY,
          firstName: firstName,
          lastName: lastName,
          ssn: ssn,
          dob: dob,
          email: user.email,
          phoneNumber: phoneNumber,
          language: "en-US",
        };
        let arrayUserId = null;
        if (user.role === "user") {
          await axios
            .post(`${ARRAY_URL}/user/v2`, arrayPayload)
            .then((response) => {
              arrayUserId = response.data.userId;
            })
            .catch((error) => {
              logger.error({
                message: "Array user creation failed",
                error: error.message,
              });
              throw new Error("Failed to create user in Array service");
            });
        }




        user.phoneNumber = phoneNumber;
        user.firstName = firstName;
        user.lastName = lastName;
        user.dob = dob;
        user.address = address;
        user.city = city;
        user.state = state;
        user.zipCode = zipCode;
        user.avatar = avatar;

      } else {

        Object.assign(user, updates);
      }

      await user.save();

      return handlers.response.success({
        res,
        message: "Profile updated successfully",
        data: { user },
      });
    } catch (error) {
      logger.error({ message: error.message });
      return handlers.response.failed({ res, message: error.message });
    }
  }

  async deleteAccount(req, res) {
    try {
      if (!req.user || !req.user._id) {
        return handlers.response.unauthorized({
          res,
          message: "User not logged in...",
        });
      }

      await this.user.findByIdAndUpdate(req.user._id, { isDeleted: true });

      return handlers.response.success({
        res,
        message: "User account deleted successfully",
      });
    } catch (error) {
      logger.error({ message: error.message });
      return handlers.response.failed({ res, message: error.message });
    }
  }

  async updatePassword(req, res) {
    try {
      if (!req.user || !req.user._id) {
        return handlers.response.unauthorized({
          res,
          message: "User not logged in...",
        });
      }

      const { currentPassword, newPassword } = req.body;

      if (!currentPassword || !newPassword) {
        return handlers.response.error({
          res,
          message: "Current and new passwords are required",
        });
      }

      const user = await this.user.findById(req.user._id);
      if (!user) {
        return handlers.response.unavailable({
          res,
          message: "User not found...",
        });
      }

      const isMatch = await user.comparePassword(currentPassword);
      if (!isMatch) {
        return handlers.response.error({
          res,
          message: "Current password is incorrect",
        });
      }

      user.password = newPassword;
      await user.save();

      return handlers.response.success({
        res,
        message: "Password updated successfully",
      });
    } catch (error) {
      logger.error({ message: error.message });
      return handlers.response.failed({ res, message: error.message });
    }
  }

  async getProfile(req, res) {
    try {
      if (!req.user || !req.user._id) {
        return handlers.response.unauthorized({
          res,
          message: "User not logged in...",
        });
      }

      const user = await this.user.findById(req.user._id);
      if (!user) {
        return handlers.response.unavailable({
          res,
          message: "User not found...",
        });
      }

      return handlers.response.success({
        res,
        message: "User profile retrieved successfully",
        data: { user },
      });
    } catch (error) {
      logger.error({ message: error.message });
      return handlers.response.failed({ res, message: error.message });
    }
  }

  async forgotPassword(req, res) {
    try {
      const { email, role } = req.body;

      if (!email || !emailValidator(email)) {
        return handlers.response.error({ res, message: "Invalid email..." });
      }
      if (!role) {
        return handlers.response.error({
          res,
          message: "Role is required...",
        });
      }

      if (!["user", "business"].includes(role)) {
        return handlers.response.error({ res, message: "Invalid role..." });
      }

      const user = await this.user.findOne({ email, role });
      if (!user) {
        return handlers.response.unavailable({
          res,
          message: "User not found...",
        });
      }

      const otp = generateOTP();
      user.otp = otp;
      user.otpExpiry = generateOTPExpiry(10);
      await user.save();

      // Send OTP via email
      await sendMail(
        user.email,
        "Password Reset OTP",
        `Your password reset OTP is: ${otp}\n\nThis OTP will expire in 10 minutes.`
      );

      return handlers.response.success({
        res,
        message:
          "If this email exists, we’ve sent an OTP to reset your password.",
        data: { userId: user._id },
      });
    } catch (error) {
      logger.error({ message: error.message });
      return handlers.response.failed({ res, message: error.message });
    }
  }

  async resetPassword(req, res) {
    try {
      const { newPassword, resetToken, userId } = req.body;
      if (!newPassword || !resetToken) {
        return handlers.response.error({
          res,
          message: "New password and reset token are required",
        });
      }

      const user = await this.user.findById(userId);
      if (!user) {
        return handlers.response.unavailable({
          res,
          message: "User not found...",
        });
      }
      const currentTime = new Date();
      if (
        !user.resetToken ||
        user.resetToken !== resetToken ||
        user.resetTokenExpiry.getTime() <= currentTime.getTime()
      ) {
        return handlers.response.error({
          res,
          message: "Invalid or expired reset token",
        });
      }

      user.password = newPassword;
      user.resetToken = null;
      user.resetTokenExpiry = null;
      await user.save();

      return handlers.response.success({
        res,
        message: "Password reset successfully",
      });
    } catch (error) {
      logger.error({ message: error.message });
      return handlers.response.failed({ res, message: error.message });
    }
  }
  async signOut(req, res) {
    try {
      if (!req.user || !req.user._id) {
        return handlers.response.unauthorized({
          res,
          message: "User not logged in...",
        });
      }

      const user = await this.user.findById(req.user._id);
      if (!user) {
        return handlers.response.unavailable({
          res,
          message: "User not found...",
        });
      }

      user.deviceToken = null;
      await user.save();

      return handlers.response.success({
        res,
        message: "User signed out successfully",
      });
    } catch (error) {
      logger.error({ message: error.message });
      return handlers.response.failed({ res, message: error.message });
    }
  }

  async getArrayToken(req, res) {
    try {
      if (!req.user || !req.user._id) {
        return handlers.response.unauthorized({
          res,
          message: "User not logged in...",
        });
      }

      const user = await this.user.findById(req.user._id);
      if (!user) {
        return handlers.response.unavailable({
          res,
          message: "User not found...",
        });
      }

      if (
        user.arrayTokenExpiry &&
        user.arrayToken &&
        user.arrayTokenExpiry > new Date()
      ) {
        return handlers.response.success({
          res,
          message: "Token generated successfully",
          data: {
            arrayToken: user.arrayToken,
            expiry: user.arrayTokenExpiry,
          },
        });
      }

      await axios
        .post(
          `${ARRAY_URL}/authenticate/v2/usertoken`,
          {
            userId: user.arrayUserId,
            appKey: ARRAY_APP_KEY,
            ttlInMinutes: "60",
          },
          {
            headers: {
              "x-credmo-client-token": ARRAY_CLIENT_TOKEN,
            },
          }
        )
        .then(async (response) => {
          user.arrayToken = response.data.userToken;
          user.arrayTokenExpiry = addMinutes(new Date(), 60);
          await user.save();
        })
        .catch((error) => {
          logger.error({
            message: "Array user creation failed",
            error: error.message,
          });
          throw new Error("Failed to create user in Array service");
        });

      return handlers.response.success({
        res,
        message: "Token generated successfully",
        data: {
          arrayToken: user.arrayToken,
          expiry: user.arrayTokenExpiry,
        },
      });
    } catch (error) {
      logger.error({ message: error.message });
      return handlers.response.failed({ res, message: error.message });
    }
  }

  async getPlaidLinkToken(req, res) {
    try {
      if (!req.user || !req.user._id) {
        return handlers.response.unauthorized({
          res,
          message: "User not logged in...",
        });
      }

      const user = await this.user.findById(req.user._id);
      if (!user) {
        return handlers.response.unavailable({
          res,
          message: "User not found...",
        });
      }

      let linkToken = null;
      await axios
        .post(`${PLAID_URL}/link/token/create`, {
          client_id: PLAID_CLIENT_ID,
          secret: PLAID_SECRET,
          client_name: "BESD",
          country_codes: ["US"],
          language: "en",
          user: {
            client_user_id: user._id.toString(),
          },
          redirect_uri:
            "https://api.besdfinancehub.com/api/v1/plaid/oauth-redirect",
          products: [
            // "auth",
            // "identity",
            "transactions",
            "liabilities",
            "investments",
          ],
        })
        .then(async (response) => {
          linkToken = response.data.link_token;
        })
        .catch((error) => {
          logger.error({
            message: "Plaid failed",
            error: error.response.data.error_message,
          });
          throw new Error(error.response.data.error_message);
        });

      return handlers.response.success({
        res,
        message: "Token generated successfully",
        data: {
          linkToken: linkToken,
        },
      });
    } catch (error) {
      logger.error({ message: error.message });
      return handlers.response.failed({ res, message: error.message });
    }
  }

  async getPlaidToken(req, res) {
    try {
      if (!req.user || !req.user._id) {
        return handlers.response.unauthorized({
          res,
          message: "User not logged in...",
        });
      }
      if (!req.body.publicToken) {
        return handlers.response.error({
          res,
          message: "Public token is required",
        });
      }

      const user = await this.user.findById(req.user._id);
      if (!user) {
        return handlers.response.unavailable({
          res,
          message: "User not found...",
        });
      }

      await axios
        .post(`${PLAID_URL}/item/public_token/exchange`, {
          client_id: PLAID_CLIENT_ID,
          secret: PLAID_SECRET,
          public_token: req.body.publicToken,
        })
        .then(async (response) => {
          user.plaidToken = response.data.access_token;
          await user.save();
        })
        .catch((error) => {
          logger.error({
            message: "Plaid failed",
            error: error.message,
          });
          throw new Error("Failed to create user in Plaid service");
        });
      const updatedUser = await User.findByIdAndUpdate(
        req.user._id,
        { isProfileCompleted: true },
        { new: true }
      );
      return handlers.response.success({
        res,
        message: "Token generated successfully",
        data: {
          linkToken: user.plaidToken,
        },
      });
    } catch (error) {
      logger.error({ message: error.message });
      return handlers.response.failed({ res, message: error.message });
    }
  }

  async checkAvailability(req, res) {
    try {
      const { email, phoneNumber } = req.body;

      // At least one identifier is required
      if (!email && !phoneNumber) {
        return handlers.response.error({
          res,
          message: "Email or phone number is required to check availability...",
        });
      }

      // Validate email format if provided
      if (email && !emailValidator(email)) {
        return handlers.response.error({
          res,
          message: "Invalid email format...",
        });
      }

      const result = {
        email: null,
        phoneNumber: null,
      };

      // Check email availability
      if (email) {
        const query = { email };

        const emailExists = await this.user
          .findOne(query)
          .select("_id email role isVerified");

        if (emailExists) {
          result.email = {
            available: false,
            exists: true,
            message: "Email already exists",
            verified: emailExists.isVerified,
            role: emailExists.role,
          };
        } else {
          result.email = {
            available: true,
            exists: false,
            message: "Email is available",
          };
        }
      }

      // Check phone number availability
      if (phoneNumber) {
        const query = { phoneNumber };
        if (role) query.role = role;

        const phoneExists = await this.user
          .findOne(query)
          .select("_id phoneNumber role isVerified");

        if (phoneExists) {
          result.phoneNumber = {
            available: false,
            exists: true,
            message: "Phone number already exists",
            verified: phoneExists.isVerified,
            role: phoneExists.role,
          };
        } else {
          result.phoneNumber = {
            available: true,
            exists: false,
            message: "Phone number is available",
          };
        }
      }

      // Determine overall availability
      const isAvailable =
        (!email || result.email.available) &&
        (!phoneNumber || result.phoneNumber.available);

      return handlers.response.success({
        res,
        message: isAvailable
          ? "Credentials are available"
          : "One or more credentials already exist",
        data: {
          available: isAvailable,
          ...result,
        },
      });
    } catch (error) {
      logger.error({ message: error.message });
      return handlers.response.failed({ res, message: error.message });
    }
  }
  async submitFeedback(req, res) {
    try {
      const { feature, rating, comment } = req.body;

      if (!feature || !rating) {
        return handlers.response.error({
          res,
          message: "Feature and rating are required",
        });
      }

      const feedback = await this.feedback.create({
        userId: req.user._id,
        feature,
        rating,
        comment,
      });
      return handlers.response.success({
        res,
        message: "Feedback submitted successfully",
        data: feedback,
      });
    } catch (error) {
      logger.error({ message: error.message });
      return handlers.response.failed({ res, message: error.message });
    }
  }
}

module.exports = new Service();
