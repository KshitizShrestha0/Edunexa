
import { Router } from "express";
import mongoose from "mongoose";
import Expense from "./expense.model.js";
import { authenticate } from "../../middleware/authenticate.js";

const router = Router();

router.use(authenticate);

const categories = [
  "allowance",
  "salary",
  "scholarship",
  "freelance",
  "gift",
  "food",
  "transport",
  "education",
  "stationery",
  "rent",
  "utilities",
  "health",
  "entertainment",
  "shopping",
  "other"
];

const paymentMethods = [
  "cash",
  "card",
  "bank-transfer",
  "digital-wallet",
  "other"
];

const validDate = (value) =>
  typeof value === "string" &&
  !Number.isNaN(Date.parse(value));


// DASHBOARD
router.get("/dashboard", async (req, res) => {
  try {
    const userId = new mongoose.Types.ObjectId(req.user.userId);

    const now = new Date();

    const monthStart = new Date(
      now.getFullYear(),
      now.getMonth(),
      1
    );

    const nextMonthStart = new Date(
      now.getFullYear(),
      now.getMonth() + 1,
      1
    );

    const [summary, monthly, categoryBreakdown, recentTransactions] =
      await Promise.all([
        Expense.aggregate([
          {
            $match: {
              user: userId,
              currency: "NPR"
            }
          },
          {
            $group: {
              _id: "$type",
              total: { $sum: "$amount" }
            }
          }
        ]),

        Expense.aggregate([
          {
            $match: {
              user: userId,
              currency: "NPR",
              date: {
                $gte: monthStart,
                $lt: nextMonthStart
              }
            }
          },
          {
            $group: {
              _id: "$type",
              total: { $sum: "$amount" }
            }
          }
        ]),

        Expense.aggregate([
          {
            $match: {
              user: userId,
              type: "expense",
              currency: "NPR"
            }
          },
          {
            $group: {
              _id: "$category",
              total: { $sum: "$amount" }
            }
          },
          {
            $sort: { total: -1 }
          }
        ]),

        Expense.find({
          user: userId,
          currency: "NPR"
        })
          .sort({ date: -1, createdAt: -1 })
          .limit(5)
          .select("type title amount category date currency")
      ]);

    const getTotal = (items, type) =>
      items.find((item) => item._id === type)?.total || 0;

    const totalIncome = getTotal(summary, "income");
    const totalExpenses = getTotal(summary, "expense");

    const monthlyIncome = getTotal(monthly, "income");
    const monthlyExpenses = getTotal(monthly, "expense");

    return res.json({
      success: true,
      data: {
        currency: "NPR",
        totalIncome,
        totalExpenses,
        balance: totalIncome - totalExpenses,

        monthly: {
          income: monthlyIncome,
          expenses: monthlyExpenses,
          balance: monthlyIncome - monthlyExpenses
        },

        categoryBreakdown: categoryBreakdown.map((item) => ({
          category: item._id,
          total: item.total
        })),

        recentTransactions
      }
    });
  } catch (error) {
    console.error("Expense dashboard error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch expense dashboard"
    });
  }
});


// CREATE INCOME / EXPENSE
router.post("/", async (req, res) => {
  try {
    const {
      type,
      title,
      amount,
      category,
      description,
      date,
      paymentMethod,
      currency
    } = req.body;

    if (!["income", "expense"].includes(type)) {
      return res.status(400).json({
        success: false,
        message: "Type must be income or expense"
      });
    }

    if (
      typeof title !== "string" ||
      !title.trim() ||
      title.trim().length > 120
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid transaction title"
      });
    }

    if (
      typeof amount !== "number" ||
      !Number.isFinite(amount) ||
      amount <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Amount must be greater than zero"
      });
    }

    if (!categories.includes(category)) {
      return res.status(400).json({
        success: false,
        message: "Invalid category"
      });
    }

    if (
      description !== undefined &&
      (typeof description !== "string" ||
        description.length > 1000)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid description"
      });
    }

    if (date !== undefined && !validDate(date)) {
      return res.status(400).json({
        success: false,
        message: "Invalid transaction date"
      });
    }

    if (
      paymentMethod !== undefined &&
      !paymentMethods.includes(paymentMethod)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment method"
      });
    }

    if (
      currency !== undefined &&
      (typeof currency !== "string" ||
        !/^[A-Za-z]{3}$/.test(currency))
    ) {
      return res.status(400).json({
        success: false,
        message: "Currency must be a valid 3-letter code"
      });
    }

    const expense = await Expense.create({
      user: req.user.userId,
      type,
      title: title.trim(),
      amount,
      category,
      description: description?.trim() || "",
      date: date ? new Date(date) : new Date(),
      paymentMethod: paymentMethod || "cash",
      currency: currency || "NPR"
    });

    return res.status(201).json({
      success: true,
      message: "Transaction created successfully",
      data: expense
    });
  } catch (error) {
    console.error("Transaction creation error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to create transaction"
    });
  }
});


// GET ALL TRANSACTIONS
router.get("/", async (req, res) => {
  try {
    const { type, category, startDate, endDate } = req.query;

    const filter = {
      user: req.user.userId
    };

    if (type !== undefined) {
      if (!["income", "expense"].includes(type)) {
        return res.status(400).json({
          success: false,
          message: "Invalid transaction type"
        });
      }

      filter.type = type;
    }

    if (category !== undefined) {
      if (!categories.includes(category)) {
        return res.status(400).json({
          success: false,
          message: "Invalid category"
        });
      }

      filter.category = category;
    }

    if (startDate !== undefined || endDate !== undefined) {
      if (
        (startDate !== undefined && !validDate(startDate)) ||
        (endDate !== undefined && !validDate(endDate))
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid date filter"
        });
      }

      if (
        startDate &&
        endDate &&
        new Date(startDate) > new Date(endDate)
      ) {
        return res.status(400).json({
          success: false,
          message: "Start date cannot be after end date"
        });
      }

      filter.date = {};

      if (startDate) {
        filter.date.$gte = new Date(startDate);
      }

      if (endDate) {
        filter.date.$lte = new Date(endDate);
      }
    }

    const expenses = await Expense.find(filter)
      .sort({ date: -1, createdAt: -1 });

    return res.json({
      success: true,
      count: expenses.length,
      data: expenses
    });
  } catch (error) {
    console.error("Transaction fetch error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch transactions"
    });
  }
});


// GET SINGLE TRANSACTION
router.get("/:id", async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid transaction ID"
      });
    }

    const expense = await Expense.findOne({
      _id: id,
      user: req.user.userId
    });

    if (!expense) {
      return res.status(404).json({
        success: false,
        message: "Transaction not found"
      });
    }

    return res.json({
      success: true,
      data: expense
    });
  } catch (error) {
    console.error("Single transaction error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch transaction"
    });
  }
});


// UPDATE TRANSACTION
router.patch("/:id", async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid transaction ID"
      });
    }

    const allowedFields = [
      "type",
      "title",
      "amount",
      "category",
      "description",
      "date",
      "paymentMethod",
      "currency"
    ];

    const updates = {};

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid fields provided"
      });
    }

    if (
      updates.type !== undefined &&
      !["income", "expense"].includes(updates.type)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid transaction type"
      });
    }

    if (
      updates.title !== undefined &&
      (typeof updates.title !== "string" ||
        !updates.title.trim() ||
        updates.title.trim().length > 120)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid transaction title"
      });
    }

    if (
      updates.amount !== undefined &&
      (typeof updates.amount !== "number" ||
        !Number.isFinite(updates.amount) ||
        updates.amount <= 0)
    ) {
      return res.status(400).json({
        success: false,
        message: "Amount must be greater than zero"
      });
    }

    if (
      updates.category !== undefined &&
      !categories.includes(updates.category)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid category"
      });
    }

    if (
      updates.description !== undefined &&
      (typeof updates.description !== "string" ||
        updates.description.length > 1000)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid description"
      });
    }

    if (updates.date !== undefined) {
      if (!validDate(updates.date)) {
        return res.status(400).json({
          success: false,
          message: "Invalid transaction date"
        });
      }

      updates.date = new Date(updates.date);
    }

    if (
      updates.paymentMethod !== undefined &&
      !paymentMethods.includes(updates.paymentMethod)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment method"
      });
    }

    if (updates.currency !== undefined) {
      if (
        typeof updates.currency !== "string" ||
        !/^[A-Za-z]{3}$/.test(updates.currency)
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid currency"
        });
      }

      updates.currency = updates.currency.toUpperCase();
    }

    if (updates.title !== undefined) {
      updates.title = updates.title.trim();
    }

    if (updates.description !== undefined) {
      updates.description = updates.description.trim();
    }

    const expense = await Expense.findOneAndUpdate(
      {
        _id: id,
        user: req.user.userId
      },
      { $set: updates },
      {
        new: true,
        runValidators: true
      }
    );

    if (!expense) {
      return res.status(404).json({
        success: false,
        message: "Transaction not found"
      });
    }

    return res.json({
      success: true,
      message: "Transaction updated successfully",
      data: expense
    });
  } catch (error) {
    console.error("Transaction update error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to update transaction"
    });
  }
});


// DELETE TRANSACTION
router.delete("/:id", async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid transaction ID"
      });
    }

    const expense = await Expense.findOneAndDelete({
      _id: id,
      user: req.user.userId
    });

    if (!expense) {
      return res.status(404).json({
        success: false,
        message: "Transaction not found"
      });
    }

    return res.json({
      success: true,
      message: "Transaction deleted successfully"
    });
  } catch (error) {
    console.error("Transaction delete error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to delete transaction"
    });
  }
});

export default router;
