
import mongoose from "mongoose";

const feeSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150,
    },

    description: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },

    totalAmount: {
      type: Number,
      required: true,
      min: 0.01,
    },

    paidAmount: {
      type: Number,
      default: 0,
      min: 0,
    },

    dueDate: {
      type: Date,
      required: true,
    },

    academicYear: {
      type: String,
      trim: true,
      maxlength: 20,
      default: "",
    },

    assignedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    status: {
      type: String,
      enum: ["unpaid", "partially_paid", "paid"],
      default: "unpaid",
    },

    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

feeSchema.index({ student: 1, createdAt: -1 });

feeSchema.index(
  { student: 1, title: 1, academicYear: 1 },
  { unique: true }
);

const Fee =
  mongoose.models.Fee || mongoose.model("Fee", feeSchema);

export default Fee;
