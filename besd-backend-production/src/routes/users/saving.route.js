const express = require("express");
const router = express.Router();
const controller = require("../../controllers/saving.controller");
const { authenticateJwt } = require("../../middlewares/auth.middleware");

// Create Saving
router.post("/", authenticateJwt, controller.createSaving.bind(controller));

// Add amount in saving
router.post(
  "/:savingId/amount",
  authenticateJwt,
  controller.addAmount.bind(controller)
);

// Get my savings listing with sum
router.get("/", authenticateJwt, controller.getMySavings.bind(controller));
router.get("/:id", authenticateJwt, controller.getMySavingsById.bind(controller));
router.patch("/:id", authenticateJwt, controller.editMySavings.bind(controller));

// Delete saving
router.delete(
  "/:savingId",
  authenticateJwt,
  controller.deleteSaving.bind(controller)
);

module.exports = router;
