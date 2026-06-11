const CategoriesController = require("../../controllers/categories.controller");
const { authenticateJwt } = require("../../middlewares/auth.middleware");
const router = require("express").Router();

// Save
router.post("/", authenticateJwt, CategoriesController.saveCategories.bind(CategoriesController));
// Get all
router.get("/", authenticateJwt, CategoriesController.getCategories.bind(CategoriesController));
// Update
router.put("/:id", authenticateJwt, CategoriesController.updateCategory.bind(CategoriesController));
// Delete
router.delete("/:id", authenticateJwt, CategoriesController.deleteCategory.bind(CategoriesController));

module.exports = router;
