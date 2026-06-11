class Controller {
  constructor() {
    this.service = require("../services/plaid.service");
  }
  async getTransactions(req, res) {
    await this.service.getTransactions(req, res);
  }
  async debtManagement(req, res) {
    await this.service.debtManagement(req, res);
  }
  async getBanksAccounts(req, res) {
    await this.service.getBanksAccounts(req, res);
  }
  async getMonthlyCashFlow(req, res) {
    await this.service.getMonthlyCashFlow(req, res);
  }
  async getAssetNetWorth(req, res) {
    await this.service.getAssetNetWorth(req, res);
  }
  async getSubscriptions(req, res) {
    await this.service.getSubscriptions(req, res);
  }
  async getUpcomingBills(req, res) {
    await this.service.getUpcomingBills(req, res);
  }
  async oauthRedirect(req, res) {
    await this.service.oauthRedirect(req, res);
  }
  async getInvestments(req, res) {
    await this.service.getInvestments(req, res);
  }
  async createAssetsReport(req, res) {
    await this.service.createAssetsReport(req, res);
  }
  async getDashboardData(req, res) {
    await this.service.getDashboardData(req, res);
  }

}

module.exports = new Controller();
