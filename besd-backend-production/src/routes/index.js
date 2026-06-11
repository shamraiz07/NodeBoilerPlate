const express = require("express");
const router = express.Router();


const authRoutes = require("./users/auth.route");
const incomeDetailsRoutes = require("./users/incomeDetails.route");
const budgetCategoriesRoutes = require("./users/budgetCategories.route");
const categoriesRoutes = require("./users/categories.route");
const expensesRoutes = require("./users/expenses.route");
const purchasedSubscriptionsRoutes = require("./users/purchasedSubscriptions.route");
const financialGoalsRoutes = require("./users/financialGoals.route");
const plaidRoutes = require("./users/plaid.route");
const savingRoutes = require("./users/saving.route");
router.use("/auth", authRoutes);
router.use("/income", incomeDetailsRoutes);
router.use("/categories", categoriesRoutes);
router.use("/budget", budgetCategoriesRoutes);
router.use("/expenses", expensesRoutes);
router.use("/subscriptions", purchasedSubscriptionsRoutes);
router.use("/goals", financialGoalsRoutes);
router.use("/plaid", plaidRoutes);
router.use("/savings", savingRoutes);


module.exports = router;
