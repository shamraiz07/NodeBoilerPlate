
class Controller {
  constructor() {
    this.service = require("../services/expenses.service");
  }

  async createExpense(req, res) {
    await this.service.createExpense(req, res);
  }

  async getExpenses(req, res) {
    await this.service.getExpenses(req, res);
  }
  async getExpenseTracking(req, res) {
    await this.service.getExpenseTracking(req, res);
  }
  async getExpenseTrackingByCategoryId(req, res) {
    await this.service.getExpenseTrackingByCategoryId(req, res);
  }

  async getExpenseById(req, res) {
    await this.service.getExpenseById(req, res);
  }

  async updateExpense(req, res) {
    await this.service.updateExpense(req, res);
  }

  async deleteExpense(req, res) {
    await this.service.deleteExpense(req, res);
  }
}

module.exports = new Controller();
