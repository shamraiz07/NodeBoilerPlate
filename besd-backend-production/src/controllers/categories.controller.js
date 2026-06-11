
class Controller {
  constructor() {
    this.service = require("../services/categories.service");
  }

  async saveCategories(req, res) {
    const result = await this.service.saveCategories(req, res);
    return result;
  }

  async getCategories(req, res) {
    console.log("in controller")
    const result = await this.service.getCategories(req, res);
    return result;
  }

  async updateCategory(req, res) {
    const result = await this.service.updateCategory(req, res);
    return result;
  }

  async deleteCategory(req, res) {
    const result = await this.service.deleteCategory(req, res);
    return result;
  }
}

module.exports = new Controller();
