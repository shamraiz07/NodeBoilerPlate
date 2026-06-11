const controller = require("../../controllers/incomeDetails.controller");
const { authenticateJwt } = require("../../middlewares/auth.middleware");
const router = require("express").Router();

// Income Details CRUD
router.post(
  "/income-details",
  authenticateJwt,
  controller.createIncomeDetail.bind(controller)
);
router.get(
  "/income-details",
  authenticateJwt,
  controller.getIncomeDetails.bind(controller)
);
router.put(
  "/income-details/:id",
  authenticateJwt,
  controller.updateIncomeDetail.bind(controller)
);
router.delete(
  "/income-details/:id",
  authenticateJwt,
  controller.deleteIncomeDetail.bind(controller)
);

module.exports = router;
