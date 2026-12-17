
import mongoose from "mongoose";

const expenseSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },

    type: {
      type: String,
      enum: ["income", "expense"],
      required: true
    },

    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120
    },

    amount: {
      type: Number,
      required: true,
      min: [0.01, "Amount must be greater than zero"]
    },

    category: {
      type: String,
      required: true,
      enum: [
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
      ]
    },

    description: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: ""
    },

    date: {
      type: Date,
      required: true,
      default: Date.now
    },

    paymentMethod: {
      type: String,
      enum: ["cash", "card", "bank-transfer", "digital-wallet", "other"],
      default: "cash"
    },

    currency: {
      type: String,
      default: "NPR",
      uppercase: true,
      trim: true
    }
  },
  { timestamps: true }
);

expenseSchema.index({ user: 1, date: -1 });
expenseSchema.index({ user: 1, type: 1, category: 1 });

const Expense = mongoose.model("Expense", expenseSchema);

export default Expense;
