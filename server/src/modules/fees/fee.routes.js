
import { Router } from "express";

import {
  authenticate,
  authorize,
} from "../../middleware/authenticate.js";

import {
  assignIndividualFee,
  assignBulkFee,
  getFeeStudents,
  getMyFees,
  getAllFees,
} from "./fee.controller.js";

import {
  recordPayment,
  getFeePaymentHistory,
  getMyPaymentHistory,
  reversePayment,
} from "./payment.controller.js";

const router = Router();

router.use(authenticate);

// ============================================
// STUDENT ROUTES
// Keep these before /:feeId routes
// ============================================

router.get(
  "/my",
  authorize("student"),
  getMyFees
);

router.get(
  "/my/payments",
  authorize("student"),
  getMyPaymentHistory
);

// ============================================
// ADMIN ROUTES
// ============================================

router.post(
  "/assign",
  authorize("admin"),
  assignIndividualFee
);

router.post(
  "/assign-bulk",
  authorize("admin"),
  assignBulkFee
);

router.get(
  "/students",
  authorize("admin"),
  getFeeStudents
);

router.get(
  "/all",
  authorize("admin"),
  getAllFees
);

router.post(
  "/payments",
  authorize("admin"),
  recordPayment
);

router.get(
  "/:feeId/payments",
  authorize("admin"),
  getFeePaymentHistory
);

router.patch(
  "/payments/:paymentId/reverse",
  authorize("admin"),
  reversePayment
);

export default router;
