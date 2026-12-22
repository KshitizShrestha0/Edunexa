
import mongoose from "mongoose";
import Fee from "./fee.model.js";
import User from "../users/user.model.js";

// ============================================
// ASSIGN FEE TO ONE STUDENT
// ============================================

export const assignIndividualFee = async (req, res, next) => {
  try {
    const {
      studentId,
      title,
      description = "",
      totalAmount,
      dueDate,
      academicYear = "",
    } = req.body;

    if (!mongoose.isValidObjectId(studentId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid student ID",
      });
    }

    if (
      typeof title !== "string" ||
      !title.trim() ||
      title.trim().length > 150
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid fee title is required",
      });
    }

    if (
      typeof totalAmount !== "number" ||
      !Number.isFinite(totalAmount) ||
      totalAmount <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Fee amount must be greater than zero",
      });
    }

    if (
      typeof description !== "string" ||
      description.length > 500 ||
      typeof academicYear !== "string" ||
      academicYear.length > 20
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid description or academic year",
      });
    }

    const parsedDueDate = new Date(dueDate);

    if (!dueDate || Number.isNaN(parsedDueDate.getTime())) {
      return res.status(400).json({
        success: false,
        message: "Valid due date is required",
      });
    }

    const student = await User.findOne({
      _id: studentId,
      role: "student",
      approvalStatus: "approved",
      isActive: true,
    }).select("_id name email");

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Approved active student not found",
      });
    }

    const fee = await Fee.create({
      student: student._id,
      title: title.trim(),
      description: description.trim(),
      totalAmount,
      dueDate: parsedDueDate,
      academicYear: academicYear.trim(),
      assignedBy: req.user.userId,
    });

    res.status(201).json({
      success: true,
      message: "Fee assigned successfully",
      fee,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "This fee is already assigned to this student for this academic year",
      });
    }

    next(error);
  }
};

// ============================================
// ASSIGN FEE TO ALL APPROVED ACTIVE STUDENTS
// ============================================

export const assignBulkFee = async (req, res, next) => {
  try {
    const {
      title,
      description = "",
      totalAmount,
      dueDate,
      academicYear = "",
    } = req.body;

    if (
      typeof title !== "string" ||
      !title.trim() ||
      title.trim().length > 150
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid fee title is required",
      });
    }

    if (
      typeof totalAmount !== "number" ||
      !Number.isFinite(totalAmount) ||
      totalAmount <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Fee amount must be greater than zero",
      });
    }

    if (
      typeof description !== "string" ||
      description.length > 500 ||
      typeof academicYear !== "string" ||
      academicYear.length > 20
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid description or academic year",
      });
    }

    const parsedDueDate = new Date(dueDate);

    if (!dueDate || Number.isNaN(parsedDueDate.getTime())) {
      return res.status(400).json({
        success: false,
        message: "Valid due date is required",
      });
    }

    const students = await User.find({
      role: "student",
      approvalStatus: "approved",
      isActive: true,
    }).select("_id");

    if (!students.length) {
      return res.status(404).json({
        success: false,
        message: "No approved active students found",
      });
    }

    const operations = students.map((student) => ({
      updateOne: {
        filter: {
          student: student._id,
          title: title.trim(),
          academicYear: academicYear.trim(),
        },
        update: {
          $setOnInsert: {
            student: student._id,
            title: title.trim(),
            description: description.trim(),
            totalAmount,
            dueDate: parsedDueDate,
            academicYear: academicYear.trim(),
            assignedBy: new mongoose.Types.ObjectId(req.user.userId),
            paidAmount: 0,
            status: "unpaid",
            isActive: true,
          },
        },
        upsert: true,
      },
    }));

    const result = await Fee.bulkWrite(operations, {
      ordered: false,
    });

    res.status(201).json({
      success: true,
      message: "Bulk fee assignment processed",
      totalStudents: students.length,
      newlyAssigned: result.upsertedCount,
      alreadyAssigned: students.length - result.upsertedCount,
    });
  } catch (error) {
    next(error);
  }
};

// ============================================
// GET STUDENTS FOR FEE ASSIGNMENT
// ============================================

export const getFeeStudents = async (req, res, next) => {
  try {
    const students = await User.find({
      role: "student",
      approvalStatus: "approved",
      isActive: true,
    })
      .select("name email avatar")
      .sort({ name: 1 })
      .lean();

    res.json({
      success: true,
      count: students.length,
      students,
    });
  } catch (error) {
    next(error);
  }
};

// ============================================
// GET LOGGED-IN STUDENT FEES
// ============================================

export const getMyFees = async (req, res, next) => {
  try {
    const fees = await Fee.find({
      student: req.user.userId,
      isActive: true,
    })
      .sort({ dueDate: 1, createdAt: -1 })
      .lean();

    const summary = fees.reduce(
      (result, fee) => {
        result.totalAssigned += fee.totalAmount;
        result.totalPaid += fee.paidAmount;
        result.remainingBalance += Math.max(
          0,
          fee.totalAmount - fee.paidAmount
        );
        return result;
      },
      {
        totalAssigned: 0,
        totalPaid: 0,
        remainingBalance: 0,
      }
    );

    res.json({
      success: true,
      summary,
      count: fees.length,
      fees,
    });
  } catch (error) {
    next(error);
  }
};

// ============================================
// GET ALL FEES (ADMIN)
// ============================================

export const getAllFees = async (req, res, next) => {
  try {
    const { search, status } = req.query;

    const filter = {
      isActive: true,
    };

    if (["unpaid", "partially_paid", "paid"].includes(status)) {
      filter.status = status;
    }

    let query = Fee.find(filter)
      .populate("student", "name email")
      .populate("assignedBy", "name")
      .sort({ createdAt: -1 });

    const fees = await query.lean();

    const filteredFees =
      typeof search === "string" && search.trim()
        ? fees.filter((fee) => {
            const term = search.trim().toLowerCase();

            return (
              fee.student?.name?.toLowerCase().includes(term) ||
              fee.student?.email?.toLowerCase().includes(term) ||
              fee.title.toLowerCase().includes(term)
            );
          })
        : fees;

    res.json({
      success: true,
      count: filteredFees.length,
      fees: filteredFees,
    });
  } catch (error) {
    next(error);
  }
};
