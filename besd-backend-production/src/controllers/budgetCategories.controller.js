
class Controller {
  constructor() {
    this.service = require("../services/budgetCategories.service");
  }

  async bulkSaveBudgetCategories(req, res) {
    await this.service.bulkSaveBudgetCategories(req, res);
  }
  
  async saveBudgetCategories(req, res) {
    await this.service.saveBudgetCategories(req, res);
  }

  async getBudgetCategories(req, res) {
    await this.service.getBudgetCategories(req, res);
  }
  async getBudgetCategoryById(req, res) {
    await this.service.getBudgetCategoryById(req, res);
  }

  async updateBudgetCategory(req, res) {
    await this.service.updateBudgetCategory(req, res);
  }

  async deleteBudgetCategory(req, res) {
    await this.service.deleteBudgetCategory(req, res);
  }
}

module.exports = new Controller();
