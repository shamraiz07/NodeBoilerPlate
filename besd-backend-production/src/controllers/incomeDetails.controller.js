
class Controller {
  constructor() {
    this.service = require("../services/incomeDetails.service");
  }

  async createIncomeDetail(req, res) {
    await this.service.createIncomeDetail(req, res);
  }

  async getIncomeDetails(req, res) {
    await this.service.getIncomeDetails(req, res);
  }

  async updateIncomeDetail(req, res) {
    await this.service.updateIncomeDetail(req, res);
  }

  async deleteIncomeDetail(req, res) {
    await this.service.deleteIncomeDetail(req, res);
  }
}

module.exports = new Controller();
