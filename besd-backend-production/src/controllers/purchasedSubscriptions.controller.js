
class Controller {
  constructor() {
    this.service = require("../services/purchasedSubscriptions.service");
  }

  async bulkSavePurchasedSubscriptions(req, res) {
    await this.service.bulkSavePurchasedSubscriptions(req, res);
  }

  async getPurchasedSubscriptions(req, res) {
    await this.service.getPurchasedSubscriptions(req, res);
  }

  async updatePurchasedSubscription(req, res) {
    await this.service.updatePurchasedSubscription(req, res);
  }

  async deletePurchasedSubscription(req, res) {
    await this.service.deletePurchasedSubscription(req, res);
  }
}

module.exports = new Controller();
