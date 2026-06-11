
class Controller {
  constructor() {
    this.service = require("../services/financialGoals.service");
  }

  async createFinancialGoal(req, res) {
    await this.service.createFinancialGoal(req, res);
  }

  async getFinancialGoals(req, res) {
    await this.service.getFinancialGoals(req, res);
  }

  async updateFinancialGoal(req, res) {
    await this.service.updateFinancialGoal(req, res);
  }

  async deleteFinancialGoal(req, res) {
    await this.service.deleteFinancialGoal(req, res);
  }
}

module.exports = new Controller();
