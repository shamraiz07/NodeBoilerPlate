class Controller {
  constructor() {
    this.service = require("../services/auth.service");
  }

  async signUp(req, res) {
    await this.service.signUp(req, res);
  }

  async signIn(req, res) {
    await this.service.signIn(req, res);
  }

  async verifyOTP(req, res) {
    await this.service.verifyOTP(req, res);
  }

  async resendOTP(req, res) {
    await this.service.resendOTP(req, res);
  }

  async socialLogin(req, res) {
    await this.service.socialLogin(req, res);
  }
  async arrayEnrollProducts(req, res) {
    await this.service.arrayEnrollProducts(req, res);
  }
  async checkArrayOnBoardingStatus(req, res) {
    await this.service.checkArrayOnBoardingStatus(req, res);
  }

  async signOut(req, res) {
    await this.service.signOut(req, res);
  }

  async getArrayToken(req, res) {
    await this.service.getArrayToken(req, res);
  }

  async getPlaidLinkToken(req, res) {
    await this.service.getPlaidLinkToken(req, res);
  }

  async getPlaidToken(req, res) {
    await this.service.getPlaidToken(req, res);
  }

  async forgotPassword(req, res) {
    await this.service.forgotPassword(req, res);
  }

  async resetPassword(req, res) {
    await this.service.resetPassword(req, res);
  }

  async updateProfile(req, res) {
    await this.service.updateProfile(req, res);
  }

  async updateBiometric(req, res) {
    await this.service.updateBiometric(req, res);
  }

  async getProfile(req, res) {
    await this.service.getProfile(req, res);
  }

  async updatePassword(req, res) {
    await this.service.updatePassword(req, res);
  }

  async deleteAccount(req, res) {
    await this.service.deleteAccount(req, res);
  }

  async checkAvailability(req, res) {
    await this.service.checkAvailability(req, res);
  }
  async submitFeedback(req, res) {
    await this.service.submitFeedback(req, res);
  }
}

module.exports = new Controller();
