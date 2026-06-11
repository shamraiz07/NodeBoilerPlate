const PurchasedSubscriptionsController = require("../../controllers/purchasedSubscriptions.controller");
const { authenticateJwt } = require("../../middlewares/auth.middleware");
const router = require("express").Router();

// Bulk Save
router.post("/purchased-subscriptions/bulk", authenticateJwt, PurchasedSubscriptionsController.bulkSavePurchasedSubscriptions.bind(PurchasedSubscriptionsController));
// Get all
router.get("/purchased-subscriptions", authenticateJwt, PurchasedSubscriptionsController.getPurchasedSubscriptions.bind(PurchasedSubscriptionsController));
// Update
router.put("/purchased-subscriptions/:id", authenticateJwt, PurchasedSubscriptionsController.updatePurchasedSubscription.bind(PurchasedSubscriptionsController));
// Delete
router.delete("/purchased-subscriptions/:id", authenticateJwt, PurchasedSubscriptionsController.deletePurchasedSubscription.bind(PurchasedSubscriptionsController));

module.exports = router;
