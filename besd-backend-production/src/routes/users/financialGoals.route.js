const controller = require("../../controllers/financialGoals.controller");
const { authenticateJwt } = require("../../middlewares/auth.middleware");
const router = require("express").Router();

// Create
router.post(
  "/financial-goals",
  authenticateJwt,
  controller.createFinancialGoal.bind(controller)
);
// Get all
router.get(
  "/financial-goals",
  authenticateJwt,
  controller.getFinancialGoals.bind(controller)
);
// Update
router.put(
  "/financial-goals/:id",
  authenticateJwt,
  controller.updateFinancialGoal.bind(controller)
);
// Delete
router.delete(
  "/financial-goals/:id",
  authenticateJwt,
  controller.deleteFinancialGoal.bind(controller)
);

module.exports = router;
