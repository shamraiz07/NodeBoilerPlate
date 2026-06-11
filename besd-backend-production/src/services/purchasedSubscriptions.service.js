const PurchasedSubscriptions = require("../models/PurchasedSubscriptions");
const { handlers } = require("../utils/response-handlers");

class Service {
  async bulkSavePurchasedSubscriptions(req, res) {
    try {
      const subscriptions = req.body.subscriptions.map(sub => ({
        subscriptionName: sub.subscriptionName,
        subscriptionCost: sub.subscriptionCost,
        billingCycle: sub.billingCycle,
        nextBillingCycle: sub.nextBillingCycle,
        categoryId: sub.categoryId,
        userId: req.user._id
      }));
      const result = await PurchasedSubscriptions.insertMany(subscriptions);
      return handlers.response.success({ res, data: result, message: "Subscriptions saved" });
    } catch (err) {
      return handlers.response.failed({ res, message: err.message });
    }
  }

  async getPurchasedSubscriptions(req, res) {
    try {
      const subscriptions = await PurchasedSubscriptions.find({ userId: req.user._id });
      return handlers.response.success({ res, data: subscriptions });
    } catch (err) {
      return handlers.response.failed({ res, message: err.message });
    }
  }

  async updatePurchasedSubscription(req, res) {
    try {
      const { id } = req.params;
      const {
        subscriptionName,
        subscriptionType,
        startDate,
        endDate,
        amount
      } = req.body;
      const updateFields = {
        ...(subscriptionName !== undefined && { subscriptionName }),
        ...(subscriptionType !== undefined && { subscriptionType }),
        ...(startDate !== undefined && { startDate }),
        ...(endDate !== undefined && { endDate }),
        ...(amount !== undefined && { amount })
      };
      const updated = await PurchasedSubscriptions.findOneAndUpdate(
        { _id: id, userId: req.user._id },
        updateFields,
        { new: true }
      );
      if (!updated) return handlers.response.notFound({ res, message: "Not found" });
      return handlers.response.success({ res, data: updated, message: "Subscription updated" });
    } catch (err) {
      return handlers.response.failed({ res, message: err.message });
    }
  }

  async deletePurchasedSubscription(req, res) {
    try {
      const { id } = req.params;
      const deleted = await PurchasedSubscriptions.findOneAndDelete({ _id: id, userId: req.user._id });
      if (!deleted) return handlers.response.notFound({ res, message: "Not found" });
      return handlers.response.success({ res, message: "Deleted" });
    } catch (err) {
      return handlers.response.failed({ res, message: err.message });
    }
  }
}

module.exports = new Service();
