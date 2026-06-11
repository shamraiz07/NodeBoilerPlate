
class Controller {
  constructor() {
    this.service = require("../services/saving.service");
  }

  async createSaving(req, res) {
    await this.service.createSaving(req, res);
  }

  async addAmount(req, res) {
    await this.service.addAmount(req, res);
  }

  async getMySavings(req, res) {
    await this.service.getMySavings(req, res);
  }
  async getMySavingsById(req, res) {
    await this.service.getMySavingsById(req, res);
  }
  async editMySavings(req, res) {
    await this.service.editMySavings(req, res);
  }

  async deleteSaving(req, res) {
    await this.service.deleteSaving(req, res);
  }
}

module.exports = new Controller();
