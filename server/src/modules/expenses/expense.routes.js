
import { Router } from "express";
import mongoose from "mongoose";
import PDFDocument from "pdfkit";
import Expense from "./expense.model.js";
import { authenticate } from "../../middleware/authenticate.js";

const router = Router();

router.use(authenticate);

const incomeCategories = [
  "allowance",
  "salary",
  "scholarship",
  "freelance",
  "gift"
];

const expenseCategories = [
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

const categories = [...incomeCategories, ...expenseCategories];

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

const isValidCategoryForType = (type, category) => {
  if (type === "income") {
    return incomeCategories.includes(category);
  }

  if (type === "expense") {
    return expenseCategories.includes(category);
  }

  return false;
};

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

    const [
      summary,
      monthly,
      categoryBreakdown,
      recentTransactions
    ] = await Promise.all([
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

// MONTHLY EXPENSE REPORT
router.get("/monthly-report", async (req, res) => {
  try {
    const now = new Date();

    const year = req.query.year === undefined
      ? now.getFullYear()
      : Number(req.query.year);

    const month = req.query.month === undefined
      ? now.getMonth() + 1
      : Number(req.query.month);

    if (
      !Number.isInteger(year) ||
      year < 2000 ||
      year > 2100 ||
      !Number.isInteger(month) ||
      month < 1 ||
      month > 12
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid year or month"
      });
    }

    const userId = new mongoose.Types.ObjectId(req.user.userId);

    const monthStart = new Date(year, month - 1, 1);
    const nextMonthStart = new Date(year, month, 1);

    const dateFilter = {
      user: userId,
      currency: "NPR",
      date: {
        $gte: monthStart,
        $lt: nextMonthStart
      }
    };

    const [summary, categoryBreakdown, transactionCount] =
      await Promise.all([
        Expense.aggregate([
          { $match: dateFilter },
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
              ...dateFilter,
              type: "expense"
            }
          },
          {
            $group: {
              _id: "$category",
              total: { $sum: "$amount" }
            }
          },
          { $sort: { total: -1 } }
        ]),

        Expense.countDocuments(dateFilter)
      ]);

    const getTotal = (type) =>
      summary.find((item) => item._id === type)?.total || 0;

    const income = getTotal("income");
    const expenses = getTotal("expense");

    return res.json({
      success: true,
      data: {
        year,
        month,
        currency: "NPR",
        income,
        expenses,
        balance: income - expenses,
        transactionCount,
        categoryBreakdown: categoryBreakdown.map((item) => ({
          category: item._id,
          total: item.total
        }))
      }
    });
  } catch (error) {
    console.error("Monthly report error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to generate monthly report"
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

    if (!isValidCategoryForType(type, category)) {
      return res.status(400).json({
        success: false,
        message: "Category does not match transaction type"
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
      (
        typeof currency !== "string" ||
        currency.trim().toUpperCase() !== "NPR"
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Only NPR currency is currently supported"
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
      currency: "NPR"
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

// EXPORT MONTHLY REPORT AS PDF
router.get("/export/pdf", async (req, res) => {
  try {
    const now = new Date();

    const year = req.query.year === undefined
      ? now.getFullYear()
      : Number(req.query.year);

    const month = req.query.month === undefined
      ? now.getMonth() + 1
      : Number(req.query.month);

    if (
      !Number.isInteger(year) ||
      year < 2000 ||
      year > 2100 ||
      !Number.isInteger(month) ||
      month < 1 ||
      month > 12
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid year or month"
      });
    }

    const userId = new mongoose.Types.ObjectId(req.user.userId);

    const monthStart = new Date(year, month - 1, 1);
    const nextMonthStart = new Date(year, month, 1);

    const filter = {
      user: userId,
      currency: "NPR",
      date: {
        $gte: monthStart,
        $lt: nextMonthStart
      }
    };

    const [transactions, summary, categoryBreakdown] =
      await Promise.all([
        Expense.find(filter).sort({ date: -1, createdAt: -1 }),

        Expense.aggregate([
          { $match: filter },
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
              ...filter,
              type: "expense"
            }
          },
          {
            $group: {
              _id: "$category",
              total: { $sum: "$amount" }
            }
          },
          { $sort: { total: -1 } }
        ])
      ]);

    const getTotal = (type) =>
      summary.find((item) => item._id === type)?.total || 0;

    const income = getTotal("income");
    const expenses = getTotal("expense");
    const balance = income - expenses;

    const monthName = monthStart.toLocaleString("en-US", {
      month: "long"
    });

    const filename = `edunexa-expenses-${year}-${String(month).padStart(2, "0")}.pdf`;

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${filename}"`
    );

    const doc = new PDFDocument({
      size: "A4",
      margin: 50,
      bufferPages: true
    });

    doc.pipe(res);

    // HEADER
    doc
      .fontSize(24)
      .font("Helvetica-Bold")
      .text("EDUNEXA", { align: "center" });

    doc
      .moveDown(0.4)
      .fontSize(16)
      .text("Monthly Financial Report", { align: "center" });

    doc
      .moveDown(0.3)
      .fontSize(11)
      .font("Helvetica")
      .text(`${monthName} ${year}`, { align: "center" });

    doc.moveDown(2);

    // FINANCIAL SUMMARY
    doc
      .fontSize(14)
      .font("Helvetica-Bold")
      .text("Financial Summary");

    doc.moveDown(0.7);

    doc.fontSize(11).font("Helvetica");

    doc.text(`Total Income: NPR ${income.toFixed(2)}`);
    doc.text(`Total Expenses: NPR ${expenses.toFixed(2)}`);
    doc.text(`Balance: NPR ${balance.toFixed(2)}`);
    doc.text(`Total Transactions: ${transactions.length}`);

    doc.moveDown(1.5);

    // CATEGORY BREAKDOWN
    doc
      .fontSize(14)
      .font("Helvetica-Bold")
      .text("Expense Category Breakdown");

    doc.moveDown(0.7);
    doc.fontSize(10).font("Helvetica");

    if (categoryBreakdown.length === 0) {
      doc.text("No expense records found for this month.");
    } else {
      categoryBreakdown.forEach((item) => {
        doc.text(`${item._id}: NPR ${item.total.toFixed(2)}`);
      });
    }

    doc.moveDown(1.5);

    // TRANSACTIONS
    doc
      .fontSize(14)
      .font("Helvetica-Bold")
      .text("Transactions");

    doc.moveDown(0.7);

    if (transactions.length === 0) {
      doc.fontSize(10).font("Helvetica")
        .text("No transactions found for this month.");
    } else {
      transactions.forEach((item, index) => {
        if (doc.y > 700) {
          doc.addPage();
        }

        const date = new Date(item.date).toLocaleDateString("en-GB");

        doc
          .fontSize(10)
          .font("Helvetica-Bold")
          .text(`${index + 1}. ${item.title}`);

        doc
          .fontSize(9)
          .font("Helvetica")
          .text(
            `Date: ${date} | Type: ${item.type} | Category: ${item.category}`
          )
          .text(
            `Amount: NPR ${item.amount.toFixed(2)} | Payment: ${item.paymentMethod}`
          );

        doc.moveDown(0.8);
      });
    }

    // FOOTER
    const pages = doc.bufferedPageRange();

    for (let i = 0; i < pages.count; i++) {
      doc.switchToPage(pages.start + i);

      doc
        .fontSize(8)
        .font("Helvetica")
        .text(
          `Edunexa Financial Report | Page ${i + 1} of ${pages.count}`,
          50,
          780,
          {
            align: "center",
            width: 495
          }
        );
    }

    doc.end();
  } catch (error) {
    console.error("PDF export error:", error.message);

    if (!res.headersSent) {
      return res.status(500).json({
        success: false,
        message: "Failed to export PDF report"
      });
    }

    res.destroy(error);
  }
});

// EXPORT TRANSACTIONS AS CSV
router.get("/export/csv", async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    const filter = {
      user: req.user.userId,
      currency: "NPR"
    };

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

      const start = startDate ? new Date(startDate) : null;
      const end = endDate ? new Date(endDate) : null;

      if (start && end && start > end) {
        return res.status(400).json({
          success: false,
          message: "Start date cannot be after end date"
        });
      }

      filter.date = {};

      if (start) {
        filter.date.$gte = start;
      }

      if (end) {
        end.setUTCHours(23, 59, 59, 999);
        filter.date.$lte = end;
      }
    }

    const transactions = await Expense.find(filter)
      .sort({ date: -1, createdAt: -1 })
      .select("date type title amount category paymentMethod currency");

    const escapeCSV = (value) => {
      const text = String(value ?? "");
      return `"${text.replace(/"/g, '""')}"`;
    };

    const headers = [
      "Date",
      "Type",
      "Title",
      "Amount",
      "Category",
      "Payment Method",
      "Currency"
    ];

    const rows = transactions.map((item) => [
      new Date(item.date).toISOString(),
      item.type,
      item.title,
      item.amount,
      item.category,
      item.paymentMethod,
      item.currency
    ]);

    const csv = [
      headers.map(escapeCSV).join(","),
      ...rows.map((row) => row.map(escapeCSV).join(","))
    ].join("\r\n");

    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      'attachment; filename="edunexa-expenses.csv"'
    );

    return res.status(200).send("\uFEFF" + csv);
  } catch (error) {
    console.error("CSV export error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to export transactions"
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

      if (type && !isValidCategoryForType(type, category)) {
        return res.status(400).json({
          success: false,
          message: "Category does not match transaction type"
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

      const start = startDate ? new Date(startDate) : null;
      const end = endDate ? new Date(endDate) : null;

      if (start && end && start > end) {
        return res.status(400).json({
          success: false,
          message: "Start date cannot be after end date"
        });
      }

      filter.date = {};

      if (start) {
        filter.date.$gte = start;
      }

      if (end) {
        end.setUTCHours(23, 59, 59, 999);
        filter.date.$lte = end;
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

    if (updates.category !== undefined) {
      const currentExpense = await Expense.findOne({
        _id: id,
        user: req.user.userId
      }).select("type");

      if (!currentExpense) {
        return res.status(404).json({
          success: false,
          message: "Transaction not found"
        });
      }

      const finalType = updates.type || currentExpense.type;

      if (!isValidCategoryForType(finalType, updates.category)) {
        return res.status(400).json({
          success: false,
          message: "Category does not match transaction type"
        });
      }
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
        updates.currency.trim().toUpperCase() !== "NPR"
      ) {
        return res.status(400).json({
          success: false,
          message: "Only NPR currency is currently supported"
        });
      }

      updates.currency = "NPR";
    }

    if (updates.title !== undefined) {
      updates.title = updates.title.trim();
    }

    if (updates.description !== undefined) {
      updates.description = updates.description.trim();
    }

    // Validate existing category when type changes.
    if (updates.type !== undefined && updates.category === undefined) {
      const currentExpense = await Expense.findOne({
        _id: id,
        user: req.user.userId
      }).select("category");

      if (!currentExpense) {
        return res.status(404).json({
          success: false,
          message: "Transaction not found"
        });
      }

      if (!isValidCategoryForType(updates.type, currentExpense.category)) {
        return res.status(400).json({
          success: false,
          message: "Category does not match transaction type. Update category too."
        });
      }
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
