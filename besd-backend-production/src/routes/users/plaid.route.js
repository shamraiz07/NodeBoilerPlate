const controller = require("../../controllers/plaid.controller");
const router = require("express").Router();
const { authenticateJwt } = require("../../middlewares/auth.middleware");

router.get(
  "/get-transactions",
  authenticateJwt,
  controller.getTransactions.bind(controller)
);

router.get(
  "/debt-management",
  authenticateJwt,
  controller.debtManagement.bind(controller)
);

router.get("/oauth-redirect", controller.oauthRedirect.bind(controller));

router.post(
  "/assets-report",
  authenticateJwt,
  controller.createAssetsReport.bind(controller)
);

router.get(
  "/banks/accounts",
  authenticateJwt,
  controller.getBanksAccounts.bind(controller)
);

router.get(
  "/monthly-cash-flow",
  authenticateJwt,
  controller.getMonthlyCashFlow.bind(controller)
);

router.get(
  "/asset-net-worth",
  authenticateJwt,
  controller.getAssetNetWorth.bind(controller)
);

router.get(
  "/subscriptions",
  authenticateJwt,
  controller.getSubscriptions.bind(controller)
);
router.get(
  "/upcoming-bills",
  authenticateJwt,
  controller.getUpcomingBills.bind(controller)
);

router.get("/investments", authenticateJwt, controller.getInvestments.bind(controller));
router.get("/dashboard", authenticateJwt, controller.getDashboardData.bind(controller));
module.exports = router;
