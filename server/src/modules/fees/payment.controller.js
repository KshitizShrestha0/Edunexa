
import mongoose from "mongoose";
import Fee from "./fee.model.js";
import Payment from "./payment.model.js";

// ============================================
// GENERATE RECEIPT NUMBER
// ============================================

const generateReceiptNumber = () => {
  const datePart = new Date()
    .toISOString()
    .slice(0, 10)
    .replace(/-/g, "");

  const randomPart = Math.random()
    .toString(36)
    .slice(2, 10)
    .toUpperCase();

  return `EDU-${datePart}-${randomPart}`;
};

// ============================================
// RECORD CASH PAYMENT (ADMIN)
// ============================================

export const recordPayment = async (req, res, next) => {
  const session = await mongoose.startSession();

  try {
    const { feeId, amount, paymentDate, note = "" } = req.body;

    if (!mongoose.isValidObjectId(feeId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid fee ID",
      });
    }

    if (
      typeof amount !== "number" ||
      !Number.isFinite(amount) ||
      amount <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Payment amount must be greater than zero",
      });
    }

    if (typeof note !== "string" || note.length > 500) {
      return res.status(400).json({
        success: false,
        message: "Note must be 500 characters or less",
      });
    }

    const parsedPaymentDate = paymentDate
      ? new Date(paymentDate)
      : new Date();

    if (Number.isNaN(parsedPaymentDate.getTime())) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment date",
      });
    }

    let result;

    await session.withTransaction(async () => {
      const fee = await Fee.findOne({
        _id: feeId,
        isActive: true,
      }).session(session);

      if (!fee) {
        throw Object.assign(new Error("Fee not found"), {
          status: 404,
        });
      }

      const remaining = fee.totalAmount - fee.paidAmount;

      if (amount > remaining) {
        throw Object.assign(
          new Error(`Payment exceeds remaining balance of NPR ${remaining}`),
          { status: 400 }
        );
      }

      // Atomic balance update
      const updatedFee = await Fee.findOneAndUpdate(
        {
          _id: feeId,
          isActive: true,
          paidAmount: fee.paidAmount,
          $expr: {
            $lte: [
              { $add: ["$paidAmount", amount] },
              "$totalAmount",
            ],
          },
        },
        {
          $inc: { paidAmount: amount },
          $set: {
            status:
              fee.paidAmount + amount >= fee.totalAmount
                ? "paid"
                : "partially_paid",
          },
        },
        {
          new: true,
          session,
        }
      );

      if (!updatedFee) {
        throw Object.assign(
          new Error("Fee balance changed. Please retry the payment."),
          { status: 409 }
        );
      }

      const [payment] = await Payment.create(
        [
          {
            fee: fee._id,
            student: fee.student,
            amount,
            paymentMethod: "cash",
            paymentDate: parsedPaymentDate,
            receiptNumber: generateReceiptNumber(),
            receivedBy: req.user.userId,
            note: note.trim(),
          },
        ],
        { session }
      );

      result = {
        payment,
        fee: updatedFee,
      };
    });

    return res.status(201).json({
      success: true,
      message: "Payment recorded successfully",
      payment: result.payment,
      fee: {
        totalAmount: result.fee.totalAmount,
        paidAmount: result.fee.paidAmount,
        remainingBalance:
          result.fee.totalAmount - result.fee.paidAmount,
        status: result.fee.status,
      },
    });
  } catch (error) {
    if (error.status) {
      return res.status(error.status).json({
        success: false,
        message: error.message,
      });
    }

    next(error);
  } finally {
    await session.endSession();
  }
};

// ============================================
// GET PAYMENT HISTORY FOR A FEE (ADMIN)
// ============================================

export const getFeePaymentHistory = async (req, res, next) => {
  try {
    const { feeId } = req.params;

    if (!mongoose.isValidObjectId(feeId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid fee ID",
      });
    }

    const fee = await Fee.findById(feeId)
      .populate("student", "name email")
      .lean();

    if (!fee) {
      return res.status(404).json({
        success: false,
        message: "Fee not found",
      });
    }

    const payments = await Payment.find({ fee: feeId })
      .populate("receivedBy", "name")
      .populate("reversedBy", "name")
      .sort({ paymentDate: -1 })
      .lean();

    return res.json({
      success: true,
      fee,
      count: payments.length,
      payments,
    });
  } catch (error) {
    next(error);
  }
};

// ============================================
// GET LOGGED-IN STUDENT PAYMENT HISTORY
// ============================================

export const getMyPaymentHistory = async (req, res, next) => {
  try {
    const payments = await Payment.find({
      student: req.user.userId,
    })
      .populate("fee", "title totalAmount dueDate")
      .populate("receivedBy", "name")
      .populate("reversedBy", "name")
      .sort({ paymentDate: -1 })
      .lean();

    return res.json({
      success: true,
      count: payments.length,
      payments,
    });
  } catch (error) {
    next(error);
  }
};

// ============================================
// REVERSE PAYMENT (ADMIN)
// ============================================

export const reversePayment = async (req, res, next) => {
  const session = await mongoose.startSession();

  try {
    const { paymentId } = req.params;
    const { reason } = req.body;

    if (!mongoose.isValidObjectId(paymentId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment ID",
      });
    }

    if (
      typeof reason !== "string" ||
      !reason.trim() ||
      reason.trim().length > 500
    ) {
      return res.status(400).json({
        success: false,
        message: "A reversal reason is required",
      });
    }

    let result;

    await session.withTransaction(async () => {
      const payment = await Payment.findOneAndUpdate(
        {
          _id: paymentId,
          status: "completed",
        },
        {
          $set: {
            status: "reversed",
            reversedAt: new Date(),
            reversedBy: req.user.userId,
            reversalReason: reason.trim(),
          },
        },
        {
          new: true,
          session,
        }
      );

      if (!payment) {
        throw Object.assign(
          new Error("Completed payment not found or already reversed"),
          { status: 404 }
        );
      }

      const fee = await Fee.findOneAndUpdate(
        {
          _id: payment.fee,
          paidAmount: { $gte: payment.amount },
        },
        [
          {
            $set: {
              paidAmount: {
                $subtract: ["$paidAmount", payment.amount],
              },
            },
          },
          {
            $set: {
              status: {
                $cond: [
                  { $lte: ["$paidAmount", 0] },
                  "unpaid",
                  {
                    $cond: [
                      { $gte: ["$paidAmount", "$totalAmount"] },
                      "paid",
                      "partially_paid",
                    ],
                  },
                ],
              },
            },
          },
        ],
        {
          new: true,
          session,
        }
      );

      if (!fee) {
        throw Object.assign(
          new Error("Fee balance is inconsistent. Manual review required."),
          { status: 409 }
        );
      }

      result = { payment, fee };
    });

    return res.json({
      success: true,
      message: "Payment reversed successfully",
      payment: result.payment,
      fee: {
        totalAmount: result.fee.totalAmount,
        paidAmount: result.fee.paidAmount,
        remainingBalance:
          result.fee.totalAmount - result.fee.paidAmount,
        status: result.fee.status,
      },
    });
  } catch (error) {
    if (error.status) {
      return res.status(error.status).json({
        success: false,
        message: error.message,
      });
    }

    next(error);
  } finally {
    await session.endSession();
  }
};
