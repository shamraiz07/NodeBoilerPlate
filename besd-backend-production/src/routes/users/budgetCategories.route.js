const BudgetCategoriesController = require("../../controllers/budgetCategories.controller");
const { authenticateJwt } = require("../../middlewares/auth.middleware");
const router = require("express").Router();

// Bulk Save
router.post("/budget-categories/bulk", authenticateJwt, BudgetCategoriesController.bulkSaveBudgetCategories.bind(BudgetCategoriesController));
// Save
router.post("/budget-category", authenticateJwt, BudgetCategoriesController.saveBudgetCategories.bind(BudgetCategoriesController));
// Get all
router.get("/budget-categories", authenticateJwt, BudgetCategoriesController.getBudgetCategories.bind(BudgetCategoriesController));
router.get("/budget-categories/:id", authenticateJwt, BudgetCategoriesController.getBudgetCategoryById.bind(BudgetCategoriesController));
// Update
router.put("/budget-categories/:id", authenticateJwt, BudgetCategoriesController.updateBudgetCategory.bind(BudgetCategoriesController));
// Delete
router.delete("/budget-categories/:id", authenticateJwt, BudgetCategoriesController.deleteBudgetCategory.bind(BudgetCategoriesController));

module.exports = router;
