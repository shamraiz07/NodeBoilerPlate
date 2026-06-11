const User = require("../models/User");
const { default: axios } = require("axios");
const { handlers } = require("../utils/response-handlers");
const logger = require("../config/logger");

const { PLAID_URL, PLAID_CLIENT_ID, PLAID_SECRET } = require("../config/env");
const Savings = require("../models/Saving");
const budgeting_recommendations = [
  {
    severity: "high",
    condition: "Housing (Rent/Mortgage) > 40% of Cash Inflow",
    suggestion: "Your housing costs are significantly above the recommended 30% threshold. Consider a roommate or downsizing to avoid long-term debt."
  },
  {
    severity: "High",
    condition: "Total Expenses > 100% of Cash Inflow",
    suggestion: "You are spending more than you earn. Review your 'Discretionary' spending immediately and cut all non-essential purchases for the next 30 days."
  },
  {
    severity: "High",
    condition: "Debt Interest (Credit Card/Loans) > 15% of total spend",
    suggestion: "High interest is draining your wealth. Prioritize the 'Debt Avalanche' method to pay off the highest-interest accounts first."
  },
  {
    severity: "High",
    condition: "Cash Withdrawals (ATM) > 25% of monthly spend",
    suggestion: "A large portion of your budget is 'untraceable.' Limit ATM visits and use your card for transactions to help identify where this money is going."

  },
  {
    severity: "High",
    condition: "Overdraft/NSF Fees > $50 in a single month",
    suggestion: "You've been hit with multiple bank fees. Keep a 'cushion' of $100 in your checking account and set up low-balance alerts to stop this waste."
  },
  {
    severity: "Medium",
    condition: "Food & Drink (FAST_FOOD) > 15% of total spend",
    suggestion: "Convenience dining is eating your budget. Try meal prepping two days a week to lower this category to a healthy 5%–10% range."
  },
  {
    severity: "Medium",
    condition: "Recurring Subscriptions > 10% of monthly inflow",
    suggestion: "You have 'Subscription Creep.' Audit your digital services and cancel at least two platforms you haven't accessed in the last month."
  },
  {
    severity: "Medium",
    condition: "Transportation (Ride-sharing) > 12% of total spend",
    suggestion: "Ride-sharing costs are mounting. If these are for short trips, consider public transit or walking to save money."
  },
  {
    severity: "Medium",
    condition: "Savings/Investments < 5% of monthly inflow",
    suggestion: "Your 'Pay Yourself First' ratio is low. Increase your automated transfers to 10% to ensure you're building a safety net."
  },
  {
    severity: "Medium",
    condition: "Shopping (Amazon/Target/Clothing) > 20% of total spend",
    suggestion: "Discretionary shopping is high. Implement a '72-hour cooling-off period' before checking out any online shopping carts to reduce impulse buys."
  },
  {
    severity: "Low",
    condition: "Utility Bills > 15% higher than 3-month average",
    suggestion: "Your 'Utilities' spend is spiking. Check for seasonal inefficiencies or call your providers to see if you're eligible for a lower rate."
  },
  {
    severity: "Low",
    condition: "Groceries vs. Dining Out Ratio is 1:1",
    suggestion: "You're spending as much on restaurants as groceries. Shift one 'Dining Out' night to a 'Home Cooked' night to optimize your food budget."
  },
  {
    severity: "Low",
    condition: "'Uncategorized' transactions > 10% of total spend",
    suggestion: "Your budget data is getting messy. Take 5 minutes to categorize your recent 'Miscellaneous' transactions for better insights next month."
  },
  {
    severity: "Low",
    condition: "Entertainment (Gaming/Hobbies) > 10% of monthly inflow",
    suggestion: "You’ve had a fun month! To stay on track for your yearly goals, try to keep this category under 7% for the remainder of the month."
  },
  {
    severity: "Low",
    condition: "Service Fees (Delivery/Convenience) > $30 per month",
    suggestion: "You're paying a premium for convenience (DoorDash/UberEats). Consider 'Store Pickup' options to save on delivery and service fees."
  }
]
function getBudgetSuggestions({
  monthlyIncome,
  monthlyExpenses,
  transactions,
}) {
  const suggestions = [];

  const categoryTotals = {};
  let fastFood = 0;
  let subscriptions = 0;
  let rideShare = 0;
  let shopping = 0;
  let entertainment = 0;
  let cashWithdrawals = 0;

  transactions.forEach((t) => {
    const category = t.category || "OTHER";

    categoryTotals[category] =
      (categoryTotals[category] || 0) + Math.abs(t.amount);

    if (category === "FAST_FOOD") fastFood += t.amount;
    if (category === "SUBSCRIPTION") subscriptions += t.amount;
    if (category === "RIDE_SHARE") rideShare += t.amount;
    if (category === "SHOPPING") shopping += t.amount;
    if (category === "ENTERTAINMENT") entertainment += t.amount;
    if (category === "CASH_WITHDRAWAL") cashWithdrawals += t.amount;
  });

  const totalSpend = monthlyExpenses;

  // 1️⃣ Expenses > Income
  if (monthlyExpenses > monthlyIncome) {
    suggestions.push(
      budgeting_recommendations.find((r) =>
        r.condition.includes("Total Expenses > 100%")
      )
    );
  }

  // 2️⃣ FAST FOOD
  if (fastFood / totalSpend > 0.15) {
    suggestions.push(
      budgeting_recommendations.find((r) =>
        r.condition.includes("FAST_FOOD")
      )
    );
  }

  // 3️⃣ SUBSCRIPTIONS
  if (subscriptions / monthlyIncome > 0.1) {
    suggestions.push(
      budgeting_recommendations.find((r) =>
        r.condition.includes("Recurring Subscriptions")
      )
    );
  }

  // 4️⃣ RIDESHARE
  if (rideShare / totalSpend > 0.12) {
    suggestions.push(
      budgeting_recommendations.find((r) =>
        r.condition.includes("Ride-sharing")
      )
    );
  }

  // 5️⃣ SHOPPING
  if (shopping / totalSpend > 0.2) {
    suggestions.push(
      budgeting_recommendations.find((r) =>
        r.condition.includes("Shopping")
      )
    );
  }

  // 6️⃣ ENTERTAINMENT
  if (entertainment / monthlyIncome > 0.1) {
    suggestions.push(
      budgeting_recommendations.find((r) =>
        r.condition.includes("Entertainment")
      )
    );
  }

  // 7️⃣ CASH WITHDRAWAL
  if (cashWithdrawals / totalSpend > 0.25) {
    suggestions.push(
      budgeting_recommendations.find((r) =>
        r.condition.includes("Cash Withdrawals")
      )
    );
  }

  return suggestions.filter(Boolean);
}
class Service {
  constructor() {
    this.user = User;
  }

  async oauthRedirect(req, res) {
    try {
      const deepLinkUrl = "BESD://plaidRedirect";
      const fallbackUrl = "https://www.google.com";
      const htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
            <title>Redirecting...</title>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1">
        </head>
        <body>
            <p>If you are not redirected, click <a href="${deepLinkUrl}">here</a> to open the app, or <a href="${fallbackUrl}">here</a> to go to the web.</p>
            <script>
                // Attempt to open the deep link
                window.location.href = "${deepLinkUrl}";

                // Fallback mechanism (imperfect but attempts to handle app not installed)
                // If the app doesn't open within a short time, redirect to the fallback URL.
                // This logic is client-side, as a server cannot know if the app is installed.
                setTimeout(function() {
                    window.location.href = "${fallbackUrl}";
                }, 500); // Wait 500ms before redirecting to fallback
            </script>
        </body>
        </html>
    `;
      res.send(htmlContent);
    } catch (error) {
      logger.error({ message: error.message });
      return handlers.response.failed({ res, message: error.message });
    }
  }

  async debtManagement(req, res) {
    try {
      if (!req.user || !req.user._id) {
        return handlers.response.unauthorized({
          res,
          message: "User not logged in...",
        });
      }
      const User = await this.user.findById(req.user._id);
      if (!User.plaidToken) {
        return handlers.response.error({
          res,
          message: "Bank not linked",
        });
      }
      const response = await axios.post(`${PLAID_URL}/liabilities/get`, {
        client_id: PLAID_CLIENT_ID,
        secret: PLAID_SECRET,
        access_token: User.plaidToken,
      });
      if (response.status !== 200) {
        return handlers.response.error({
          res,
          message: "Failed to fetch liabilities",
        });
      }

      const liabilities = response.data.liabilities;

      return handlers.response.success({
        res,
        data: liabilities,
        message: "Liabilities fetched successfully",
      });
    } catch (error) {
      logger.error({ message: error.message });
      return handlers.response.failed({ res, message: error.message });
    }
  }

  async getTransactions(req, res) {
    try {
      if (!req.user || !req.user._id) {
        return handlers.response.unauthorized({
          res,
          message: "User not logged in...",
        });
      }
      const User = await this.user.findById(req.user._id);
      if (!User.plaidToken) {
        return handlers.response.error({
          res,
          message: "Bank not linked",
        });
      }

      if (!req.query.startDate && !req.query.endDate)
        return handlers.response.error({
          res,
          message: "startDate and endDate are required",
        });

      let page = parseInt(req.query.page) || 1;
      let limit = 100;
      let offset = (page - 1) * limit;

      const startDate = req.query.startDate;
      const endDate = req.query.endDate;
      const response = await axios.post(`${PLAID_URL}/transactions/get`, {
        client_id: PLAID_CLIENT_ID,
        secret: PLAID_SECRET,
        access_token: User.plaidToken,
        start_date: startDate,
        end_date: endDate,
        options: {
          count: limit,
          offset: offset,
        },
      });
      return handlers.response.success({
        res,
        message: "Transactions fetched",
        data: {
          transactions: response.data.transactions,
          total: response.data.total_transactions,
          page,
          limit,
        },
      });
    } catch (error) {
      logger.error({ message: error.message });
      return handlers.response.failed({ res, message: error.message });
    }
  }

  async getMonthlyCashFlow(req, res) {
    try {
      if (!req.user || !req.user._id) {
        return handlers.response.unauthorized({
          res,
          message: "User not logged in...",
        });
      }
      const user = await this.user.findById(req.user._id);
      if (!user.plaidToken) {
        return handlers.response.error({
          res,
          message: "Bank not linked",
        });
      }

      const response = await axios.post(`${PLAID_URL}/transactions/sync`, {
        client_id: PLAID_CLIENT_ID,
        secret: PLAID_SECRET,
        access_token: user.plaidToken,
        count: 500,
        ...(req.query.cursor && { cursor: req.query.cursor }),
      });

      const cashFlowData = response.data;
      const availableBalance = cashFlowData.accounts.reduce(
        (total, account) => {
          return total + (account.balances.available || 0);
        },
        0
      );
      const transactions = [
        ...(cashFlowData.added || []),
        ...(cashFlowData.modified || []),
      ];

      let monthlyIncome = 0;
      let monthlyExpenses = 0;

      transactions.forEach((t) => {
        if (t.amount < 0) {
          console.log(t.amount, "t.amount");
          monthlyIncome += Math.abs(t.amount);
        } else if (t.amount > 0) {
          monthlyExpenses += t.amount;
        }
      });
      // const modifiedCounterparties = [];
      // const addedCounterparties = [];
      // cashFlowData.modified.forEach((item) => {
      //   if (item.counterparties && item.counterparties.length > 0) {
      //     modifiedCounterparties.push(...item.counterparties);
      //   }
      // });
      // cashFlowData.added.forEach((item) => {
      //   if (item.counterparties && item.counterparties.length > 0) {
      //     addedCounterparties.push(...item.counterparties);
      //   }
      // });
      const formattedTransactions = transactions.map((t) => ({
        id: t.transaction_id,
        name: t.merchant_name || t.name,
        amount: t.amount,
        date: t.date,
        logo: t.logo_url,
        category: t.personal_finance_category?.primary,
        pending: t.pending
      }));
      const suggestions = getBudgetSuggestions({
        monthlyIncome,
        monthlyExpenses,
        transactions: formattedTransactions,
      });
      return handlers.response.success({
        res,
        message: "Monthly cash flow fetched",
        data: {
          monthlyIncome,
          monthlyExpenses,
          availableBalance,
          suggestions,
          transactions: formattedTransactions,
          hasMore: cashFlowData.has_more,
          nextCursor: cashFlowData.next_cursor,
        },
      });
    } catch (error) {
      logger.error({ message: error.message });
      return handlers.response.failed({ res, message: error.message });
    }
  }

  async getBanksAccounts(req, res) {
    try {
      if (!req.user || !req.user._id) {
        return handlers.response.unauthorized({
          res,
          message: "User not logged in...",
        });
      }
      const User = await this.user.findById(req.user._id);
      if (!User.plaidToken) {
        return handlers.response.error({
          res,
          message: "Bank not linked",
        });
      }

      const response = await axios.post(`${PLAID_URL}/accounts/balance/get`, {
        client_id: PLAID_CLIENT_ID,
        secret: PLAID_SECRET,
        access_token: User.plaidToken,
      });

      return handlers.response.success({
        res,
        message: "Bank accounts fetched",
        data: {
          accounts: response.data.accounts,
        },
      });
    } catch (error) {
      logger.error({ message: error.message });
      return handlers.response.failed({ res, message: error.message });
    }
  }

  async getSubscriptions(req, res) {
    try {
      if (!req.user || !req.user._id) {
        return handlers.response.unauthorized({
          res,
          message: "User not logged in...",
        });
      }
      const User = await this.user.findById(req.user._id);
      if (!User.plaidToken) {
        return handlers.response.error({
          res,
          message: "Bank not linked",
        });
      }

      const filterOptions = [
        "ENTERTAINMENT_TV_AND_MOVIES",
        "ENTERTAINMENT_MUSIC",
        "ENTERTAINMENT_GAMING",
        "ENTERTAINMENT_OTHER_ENTERTAINMENT",
      ];

      const response = await axios.post(
        `${PLAID_URL}/transactions/recurring/get`,
        {
          client_id: PLAID_CLIENT_ID,
          secret: PLAID_SECRET,
          access_token: User.plaidToken,
        }
      );

      const inflowStreams = response.data.inflow_streams
        .filter(
          (item) => item.personal_finance_category.primary === "ENTERTAINMENT"
        )
        .filter((stream) =>
          filterOptions.includes(stream.personal_finance_category.detailed)
        );
      const outflowStreams = response.data.outflow_streams
        .filter(
          (item) => item.personal_finance_category.primary === "ENTERTAINMENT"
        )
        .filter((stream) =>
          filterOptions.includes(stream.personal_finance_category.detailed)
        );
      return handlers.response.success({
        res,
        message: "Subscriptions fetched",
        data: {
          inflowStreams,
          outflowStreams,
        },
      });
    } catch (error) {
      logger.error({ message: error.message });
      return handlers.response.failed({ res, message: error.message });
    }
  }
  async getUpcomingBills(req, res) {
    try {
      if (!req.user || !req.user._id) {
        return handlers.response.unauthorized({
          res,
          message: "User not logged in...",
        });
      }
      const User = await this.user.findById(req.user._id);
      if (!User.plaidToken) {
        return handlers.response.error({
          res,
          message: "Bank not linked",
        });
      }

      const filterOptions = [
        "RENT_AND_UTILITIES_INTERNET_AND_CABLE",
        "RENT_AND_UTILITIES_GAS_AND_ELECTRICITY",
        "RENT_AND_UTILITIES_TELEPHONE",
        "RENT_AND_UTILITIES_WATER",
        "RENT_AND_UTILITIES_SEWAGE_AND_WASTE_MANAGEMENT",
      ];

      const response = await axios.post(
        `${PLAID_URL}/transactions/recurring/get`,
        {
          client_id: PLAID_CLIENT_ID,
          secret: PLAID_SECRET,
          access_token: User.plaidToken,
        }
      );

      const inflowStreams = response.data.inflow_streams
        .filter(
          (item) => item.personal_finance_category.primary === "RENT_AND_UTILITIES"
        )
        .filter((stream) =>
          filterOptions.includes(stream.personal_finance_category.detailed)
        );
      const outflowStreams = response.data.outflow_streams
        .filter(
          (item) => item.personal_finance_category.primary === "RENT_AND_UTILITIES"
        )
        .filter((stream) =>
          filterOptions.includes(stream.personal_finance_category.detailed)
        );
      return handlers.response.success({
        res,
        message: "Upcoming bills fetched",
        data: {
          inflowStreams,
          outflowStreams,
        },
      });
    } catch (error) {
      logger.error({ message: error.message });
      return handlers.response.failed({ res, message: error.message });
    }
  }

  async getAssetNetWorth(req, res) {
    try {
      if (!req.user || !req.user._id) {
        return handlers.response.unauthorized({
          res,
          message: "User not logged in...",
        });
      }
      const User = await this.user.findById(req.user._id);
      if (!User.plaidToken) {
        return handlers.response.error({
          res,
          message: "Bank not linked",
        });
      }

      const response = await axios.post(`${PLAID_URL}/accounts/balance/get`, {
        client_id: PLAID_CLIENT_ID,
        secret: PLAID_SECRET,
        access_token: User.plaidToken,
      });
      // NOTE: Calculate net worth from accounts
      const formattedArray = response.data.accounts.map((account) => {
        return {
          title: account.official_name ?? account.name,
          type: account.type ?? account.subtype,
          subType: account.subtype ?? account.type,
          amount: account.balances.available ?? account.balances.current,
        };
      });
      return handlers.response.success({
        res,
        message: "Bank accounts fetched",
        data: {
          accounts: formattedArray,
        },
      });
    } catch (error) {
      logger.error({ message: error.message });
      return handlers.response.failed({ res, message: error.message });
    }
  }
  async getInvestments(req, res) {
    try {
      if (!req.user || !req.user._id) {
        return handlers.response.unauthorized({
          res,
          message: "User not logged in...",
        });
      }
      const User = await this.user.findById(req.user._id);
      if (!User.plaidToken) {
        return handlers.response.error({
          res,
          message: "Bank not linked",
        });
      }

      const { data } = await axios.post(
        `${PLAID_URL}/investments/holdings/get`,
        {
          client_id: PLAID_CLIENT_ID,
          secret: PLAID_SECRET,
          access_token: User.plaidToken,
        }
      );
      const investments = data.accounts;

      return handlers.response.success({
        res,
        message: "Investments fetched",
        data: {
          investments,
        },
      });
    } catch (error) {
      logger.error({ message: error.message });
      return handlers.response.failed({ res, message: error.message });
    }
  }

  async createAssetsReport(req, res) {
    try {
      if (!req.user || !req.user._id) {
        return handlers.response.unauthorized({
          res,
          message: "User not logged in...",
        });
      }
      const User = await this.user.findById(req.user._id);
      if (!User.plaidToken) {
        return handlers.response.error({
          res,
          message: "Bank not linked",
        });
      }

      const response = await axios.post(`${PLAID_URL}/asset_report/create`, {
        client_id: PLAID_CLIENT_ID,
        secret: PLAID_SECRET,
        access_token: User.plaidToken,
        days_requested: 30,
        options: {
          user: {
            client_user_id: User.id.toString(),
            first_name: User.firstName,
            last_name: User.lastName,
            email: User.email,
          },
          // add_ons: ["investments"],
        },
      });
      console.log(response.data, "response.data");
      //   const newAssetsReport = new Assets({
      //     plaidAssetToken: User.plaidToken,
      //     plaidReportId: response.data.asset_report_id,
      //     reportData: response.data,
      //     userId: User._id,
      //   });
      //   await newAssetsReport.save();

      return handlers.response.success({
        res,
        message: "Transactions fetched",
        data: {
          transactions: response.data.transactions,
          total: response.data.total_transactions,
          page,
          limit,
        },
      });
    } catch (error) {
      logger.error({ message: error.message });
      return handlers.response.failed({ res, message: error.message });
    }
  }
  async getDashboardData(req, res) {
    try {
      if (!req.user || !req.user._id) {
        return handlers.response.unauthorized({
          res,
          message: "User not logged in...",
        });
      }
      let values = {

        asset: 0,
        liability: 0,
        bankAccounts: 0,
        debt: 0,
        saving: 0,
        investments: 0,
        budget: 0,
        subscription: 0,
        cashFlow: 0,
        bills: 0,
        creditScore: 0
      }
      const User = await this.user.findById(req.user._id);
      if (!User.plaidToken) {
        return handlers.response.success({
          res,
          message: "Dashboard fetched",
          data: values,
        });
      }

      const [
        investmentsRes,
        assetsRes,
        liabilitiesRes,
        subscriptionRes,
        cashFlowRes
      ] = await Promise.all([
        axios.post(`${PLAID_URL}/investments/holdings/get`, {
          client_id: PLAID_CLIENT_ID,
          secret: PLAID_SECRET,
          access_token: User.plaidToken,
        }),

        axios.post(`${PLAID_URL}/accounts/balance/get`, {
          client_id: PLAID_CLIENT_ID,
          secret: PLAID_SECRET,
          access_token: User.plaidToken,
        }),

        axios.post(`${PLAID_URL}/liabilities/get`, {
          client_id: PLAID_CLIENT_ID,
          secret: PLAID_SECRET,
          access_token: User.plaidToken,
        }),

        axios.post(`${PLAID_URL}/transactions/recurring/get`, {
          client_id: PLAID_CLIENT_ID,
          secret: PLAID_SECRET,
          access_token: User.plaidToken,
        }),

        axios.post(`${PLAID_URL}/transactions/sync`, {
          client_id: PLAID_CLIENT_ID,
          secret: PLAID_SECRET,
          access_token: User.plaidToken,
          count: 500,
        })
      ]);
      const investmentsData = investmentsRes.data;
      const assetsData = assetsRes.data;
      const liabilitiesData = liabilitiesRes.data;
      const subscriptionData = subscriptionRes.data;
      const monthlyCashFlow = cashFlowRes.data;
      const investments = investmentsData.accounts;
      values.investments = investments.reduce((total, item) => {
        return total + (item.balances.current || 0);
      }, 0);
      //getting assets



      for (let index = 0; index < assetsData.accounts.length; index++) {
        const element = assetsData.accounts[index];
        if (element.type === "investment") {
          values.asset += element.balances.current || 0;
        }
        values.bankAccounts += element.balances.current || 0
      }


      liabilitiesData.liabilities.credit.map(debt => {
        values.liability += debt.minimum_payment_amount;
      });
      liabilitiesData.liabilities.mortgage.map(debt => {
        values.liability += debt.next_monthly_payment;
      });
      liabilitiesData.liabilities.student.map(debt => {
        values.liability += debt.minimum_payment_amount;
      });
      const credit = liabilitiesData.liabilities.credit.reduce((total, debt) => {
        return total + (debt.minimum_payment_amount || 0);
      }, 0);
      const mortgage = liabilitiesData.liabilities.mortgage.reduce((total, debt) => {
        return total + (debt.next_monthly_payment || 0);
      }, 0);
      const student = liabilitiesData.liabilities.student.reduce((total, debt) => {
        return total + (debt.minimum_payment_amount || 0);
      }, 0);
      values.debt = credit + mortgage + student;
      const savings = await Savings.find({ userId: req.user._id });
      values.saving = savings.reduce((total, s) => {
        const totalAmount = s.targetAmount ? s.targetAmount : 0;
        return total + totalAmount;
      }, 0);
      const filterOptions = [
        "ENTERTAINMENT_TV_AND_MOVIES",
        "ENTERTAINMENT_MUSIC",
        "ENTERTAINMENT_GAMING",
        "ENTERTAINMENT_OTHER_ENTERTAINMENT",
      ];

      //  const inflowStreams = subscriptionData.inflow_streams
      //   .filter(
      //     (item) => item.personal_finance_category.primary === "ENTERTAINMENT"
      //   )
      //   .filter((stream) =>
      //     filterOptions.includes(stream.personal_finance_category.detailed)
      //   );
      const outflowStreams = subscriptionData.outflow_streams
        .filter(
          (item) => item.personal_finance_category.primary === "ENTERTAINMENT"
        )
        .filter((stream) =>
          filterOptions.includes(stream.personal_finance_category.detailed)
        );

      values.subscription = outflowStreams.reduce((total, stream) => {
        return total + (stream.average_amount.amount || 0);
      }, 0);

      const transactions = [
        ...(monthlyCashFlow.added || []),
        ...(monthlyCashFlow.modified || []),
      ];

      let monthlyIncome = 0;
      let monthlyExpenses = 0;

      transactions.forEach((t) => {
        if (t.amount < 0) {
          console.log(t.amount, "t.amount");
          monthlyIncome += Math.abs(t.amount);
        } else if (t.amount > 0) {
          monthlyExpenses += t.amount;
        }
      });
      values.cashFlow = monthlyIncome - monthlyExpenses;
      const filterOptionsBills = [
        "RENT_AND_UTILITIES_INTERNET_AND_CABLE",
        "RENT_AND_UTILITIES_GAS_AND_ELECTRICITY",
        "RENT_AND_UTILITIES_TELEPHONE",
        "RENT_AND_UTILITIES_WATER",
        "RENT_AND_UTILITIES_SEWAGE_AND_WASTE_MANAGEMENT",
      ];



      // const inflowStreamsBill = subscriptionData.inflow_streams
      //   .filter(
      //     (item) => item.personal_finance_category.primary === "RENT_AND_UTILITIES"
      //   )
      //   .filter((stream) =>
      //     filterOptionsBills.includes(stream.personal_finance_category.detailed)
      //   );
      const outflowStreamsBill = subscriptionData.outflow_streams
        .filter(
          (item) => item.personal_finance_category.primary === "RENT_AND_UTILITIES"
        )
        .filter((stream) =>
          filterOptionsBills.includes(stream.personal_finance_category.detailed)
        );
      values.subscription = outflowStreamsBill.reduce((total, stream) => {
        return total + (stream.average_amount.amount || 0);
      }, 0);
      return handlers.response.success({
        res,
        message: "Dashboard fetched",
        data: values,
      });

    } catch (error) {
      logger.error({ message: error.message });
      return handlers.response.failed({ res, message: error.response.data.error_message || error.message });
    }
  }

}

module.exports = new Service();
