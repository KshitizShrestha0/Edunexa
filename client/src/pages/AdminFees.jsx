
import { useCallback, useEffect, useState } from "react";
import {
  Wallet,
  Plus,
  Search,
  RefreshCw,
  Users,
  User,
  CalendarDays,
  Receipt,
  CreditCard,
  Clock,
  CheckCircle2,
  AlertCircle,
  X,
  ArrowUpRight,
  RotateCcw,
  LoaderCircle,
  ChevronDown,
  FileText,
} from "lucide-react";
import api from "../lib/api";

const money = (amount = 0) =>
  `NPR ${Number(amount).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const dateFormat = (date) =>
  date
    ? new Date(date).toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "—";

const inputClass =
  "w-full rounded-xl border border-white/10 bg-[#111827] px-4 py-3 text-sm text-white outline-none transition focus:border-orange-500 placeholder:text-gray-500";

const statusConfig = {
  paid: {
    label: "Paid",
    className: "bg-emerald-500/10 text-emerald-400",
  },
  partially_paid: {
    label: "Partially Paid",
    className: "bg-amber-500/10 text-amber-400",
  },
  unpaid: {
    label: "Unpaid",
    className: "bg-red-500/10 text-red-400",
  },
};

function StatusBadge({ status }) {
  const config = statusConfig[status] || statusConfig.unpaid;

  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${config.className}`}
    >
      {config.label}
    </span>
  );
}

function Modal({ title, subtitle, onClose, children, wide = false }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/70 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className={`my-auto w-full ${wide ? "max-w-3xl" : "max-w-xl"} rounded-2xl border border-white/10 bg-[#0d1422] shadow-2xl`}
      >
        <div className="flex items-start justify-between border-b border-white/10 p-5">
          <div>
            <h2 className="text-lg font-bold text-white">{title}</h2>
            {subtitle && (
              <p className="mt-1 text-sm text-gray-400">{subtitle}</p>
            )}
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-2 text-gray-400 hover:bg-white/10 hover:text-white"
          >
            <X size={19} />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <label className="block space-y-2">
      <span className="text-sm font-medium text-gray-300">{label}</span>
      {children}
    </label>
  );
}

export default function AdminFees() {
  const [fees, setFees] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [modal, setModal] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [assignmentType, setAssignmentType] = useState("individual");
  const [assignment, setAssignment] = useState({
    studentId: "",
    title: "",
    description: "",
    totalAmount: "",
    dueDate: "",
    academicYear: "",
  });

  const [payment, setPayment] = useState({
    feeId: "",
    amount: "",
    paymentDate: new Date().toISOString().slice(0, 10),
    note: "",
  });

  const [selectedFee, setSelectedFee] = useState(null);
  const [payments, setPayments] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  const [reverseTarget, setReverseTarget] = useState(null);
  const [reverseReason, setReverseReason] = useState("");

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [feeResponse, studentResponse] = await Promise.all([
        api.get("/fees/all"),
        api.get("/fees/students"),
      ]);

      setFees(feeResponse.data.fees || []);
      setStudents(studentResponse.data.students || []);
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to load fee information."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const notify = (text) => {
    setMessage(text);
    setError("");
    window.setTimeout(() => setMessage(""), 3500);
  };

  const showError = (text) => {
    setError(text);
    setMessage("");
    window.setTimeout(() => setError(""), 5000);
  };

  const resetAssignment = () => {
    setAssignment({
      studentId: "",
      title: "",
      description: "",
      totalAmount: "",
      dueDate: "",
      academicYear: "",
    });
    setAssignmentType("individual");
  };

  const openAssignment = () => {
    resetAssignment();
    setModal("assign");
  };

  const submitAssignment = async (event) => {
    event.preventDefault();

    const amount = Number(assignment.totalAmount);

    if (!assignment.title.trim()) {
      return showError("Please enter a fee title.");
    }

    if (!Number.isFinite(amount) || amount <= 0) {
      return showError("Enter a valid fee amount.");
    }

    if (!assignment.dueDate) {
      return showError("Please select a due date.");
    }

    if (
      assignmentType === "individual" &&
      !assignment.studentId
    ) {
      return showError("Please select a student.");
    }

    try {
      setSubmitting(true);

      const payload = {
        title: assignment.title.trim(),
        description: assignment.description.trim(),
        totalAmount: amount,
        dueDate: assignment.dueDate,
        academicYear: assignment.academicYear.trim(),
      };

      if (assignmentType === "individual") {
        await api.post("/fees/assign", {
          ...payload,
          studentId: assignment.studentId,
        });
        notify("Fee assigned successfully.");
      } else {
        const response = await api.post("/fees/assign-bulk", payload);
        const result = response.data;

        notify(
          `Bulk assignment completed. ${result.newlyAssigned} new, ${result.alreadyAssigned} already assigned.`
        );
      }

      setModal("");
      resetAssignment();
      await fetchData();
    } catch (err) {
      showError(
        err.response?.data?.message || "Failed to assign fee."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const openPayment = (fee) => {
    setSelectedFee(fee);
    setPayment({
      feeId: fee._id,
      amount: "",
      paymentDate: new Date().toISOString().slice(0, 10),
      note: "",
    });
    setModal("payment");
  };

  const submitPayment = async (event) => {
    event.preventDefault();

    const amount = Number(payment.amount);
    const remaining =
      selectedFee.totalAmount - selectedFee.paidAmount;

    if (!Number.isFinite(amount) || amount <= 0) {
      return showError("Enter a valid payment amount.");
    }

    if (amount > remaining) {
      return showError(
        `Payment cannot exceed remaining balance of ${money(remaining)}.`
      );
    }

    try {
      setSubmitting(true);

      const response = await api.post("/fees/payments", {
        feeId: payment.feeId,
        amount,
        paymentDate: payment.paymentDate,
        note: payment.note.trim(),
      });

      setModal("");
      notify(
        `Payment recorded. Receipt: ${response.data.payment.receiptNumber}`
      );
      await fetchData();
    } catch (err) {
      showError(
        err.response?.data?.message || "Failed to record payment."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const openHistory = async (fee) => {
    setSelectedFee(fee);
    setPayments([]);
    setHistoryLoading(true);
    setModal("history");

    try {
      const response = await api.get(`/fees/${fee._id}/payments`);
      setPayments(response.data.payments || []);
      setSelectedFee(response.data.fee || fee);
    } catch (err) {
      showError(
        err.response?.data?.message || "Could not load payment history."
      );
    } finally {
      setHistoryLoading(false);
    }
  };

  const submitReversal = async (event) => {
    event.preventDefault();

    if (!reverseReason.trim()) {
      return showError("A reversal reason is required.");
    }

    try {
      setSubmitting(true);

      await api.patch(
        `/fees/payments/${reverseTarget._id}/reverse`,
        { reason: reverseReason.trim() }
      );

      setReverseTarget(null);
      setReverseReason("");
      notify("Payment reversed successfully.");

      if (selectedFee) {
        await openHistory(selectedFee);
      }

      await fetchData();
    } catch (err) {
      showError(
        err.response?.data?.message || "Failed to reverse payment."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const filteredFees = fees.filter((fee) => {
    const term = search.toLowerCase();

    const matchesSearch =
      !term ||
      fee.title?.toLowerCase().includes(term) ||
      fee.student?.name?.toLowerCase().includes(term) ||
      fee.student?.email?.toLowerCase().includes(term);

    const matchesStatus =
      statusFilter === "all" || fee.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const totals = fees.reduce(
    (result, fee) => {
      result.assigned += fee.totalAmount || 0;
      result.paid += fee.paidAmount || 0;
      result.remaining += Math.max(
        0,
        (fee.totalAmount || 0) - (fee.paidAmount || 0)
      );
      return result;
    },
    { assigned: 0, paid: 0, remaining: 0 }
  );

  const statCards = [
    {
      label: "Total Assigned",
      value: money(totals.assigned),
      icon: Wallet,
      color: "text-orange-400",
      bg: "bg-orange-500/10",
    },
    {
      label: "Total Collected",
      value: money(totals.paid),
      icon: CheckCircle2,
      color: "text-emerald-400",
      bg: "bg-emerald-500/10",
    },
    {
      label: "Remaining Balance",
      value: money(totals.remaining),
      icon: AlertCircle,
      color: "text-amber-400",
      bg: "bg-amber-500/10",
    },
    {
      label: "Active Students",
      value: students.length.toLocaleString(),
      icon: Users,
      color: "text-blue-400",
      bg: "bg-blue-500/10",
    },
  ];

  return (
    <div className="min-h-screen space-y-6 bg-[#080d18] p-4 text-white sm:p-6 lg:p-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2 text-orange-400">
            <Wallet size={20} />
            <span className="text-xs font-bold uppercase tracking-[0.2em]">
              Finance Management
            </span>
          </div>
          <h1 className="mt-2 text-2xl font-bold sm:text-3xl">
            Fees Management
          </h1>
          <p className="mt-1 text-sm text-gray-400">
            Assign student fees, manage payments and track collections.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={fetchData}
            disabled={loading}
            className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm font-medium text-gray-300 hover:bg-white/10 disabled:opacity-50"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>

          <button
            onClick={openAssignment}
            className="flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-3 text-sm font-semibold text-white transition hover:bg-orange-600"
          >
            <Plus size={18} />
            Assign Fee
          </button>
        </div>
      </div>

      {/* Notifications */}
      {message && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-4 text-sm text-emerald-400">
          <CheckCircle2 size={18} />
          {message}
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400">
          <AlertCircle size={18} />
          {error}
          <button
            onClick={() => setError("")}
            className="ml-auto"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map((stat) => {
          const Icon = stat.icon;

          return (
            <div
              key={stat.label}
              className="rounded-2xl border border-white/10 bg-[#0d1422] p-5"
            >
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-400">
                  {stat.label}
                </span>
                <div className={`rounded-xl p-3 ${stat.bg}`}>
                  <Icon size={19} className={stat.color} />
                </div>
              </div>
              <p className="mt-4 break-words text-xl font-bold sm:text-2xl">
                {stat.value}
              </p>
            </div>
          );
        })}
      </div>

      {/* Collection progress */}
      <div className="rounded-2xl border border-white/10 bg-[#0d1422] p-5">
        <div className="mb-3 flex items-center justify-between gap-3">
          <div>
            <h3 className="font-semibold">Collection Progress</h3>
            <p className="mt-1 text-xs text-gray-400">
              Collected amount compared to assigned fees
            </p>
          </div>
          <span className="text-lg font-bold text-orange-400">
            {totals.assigned
              ? `${((totals.paid / totals.assigned) * 100).toFixed(1)}%`
              : "0%"}
          </span>
        </div>

        <div className="h-3 overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-orange-500 transition-all duration-500"
            style={{
              width: `${
                totals.assigned
                  ? Math.min(100, (totals.paid / totals.assigned) * 100)
                  : 0
              }%`,
            }}
          />
        </div>

        <div className="mt-3 flex justify-between text-xs text-gray-400">
          <span>Collected: {money(totals.paid)}</span>
          <span>Remaining: {money(totals.remaining)}</span>
        </div>
      </div>

      {/* Fee table */}
      <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#0d1422]">
        <div className="flex flex-col gap-4 border-b border-white/10 p-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-lg font-bold">Assigned Fees</h2>
            <p className="mt-1 text-sm text-gray-400">
              {filteredFees.length} fee records
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
              />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search student or fee..."
                className={`${inputClass} pl-10 sm:w-64`}
              />
            </div>

            <div className="relative">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className={`${inputClass} appearance-none pr-10 sm:w-48`}
              >
                <option value="all">All Status</option>
                <option value="paid">Paid</option>
                <option value="partially_paid">Partially Paid</option>
                <option value="unpaid">Unpaid</option>
              </select>
              <ChevronDown
                size={16}
                className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-500"
              />
            </div>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-3 p-16 text-gray-400">
            <LoaderCircle className="animate-spin" size={22} />
            Loading fee records...
          </div>
        ) : filteredFees.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-16 text-center">
            <Wallet size={38} className="text-gray-600" />
            <h3 className="mt-4 font-semibold">No fee records found</h3>
            <p className="mt-1 text-sm text-gray-500">
              Assign a fee or change your search filters.
            </p>
          </div>
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left">
                <thead className="bg-white/[0.03] text-xs uppercase tracking-wider text-gray-500">
                  <tr>
                    <th className="px-5 py-4">Student / Fee</th>
                    <th className="px-5 py-4">Due Date</th>
                    <th className="px-5 py-4">Total</th>
                    <th className="px-5 py-4">Paid</th>
                    <th className="px-5 py-4">Remaining</th>
                    <th className="px-5 py-4">Status</th>
                    <th className="px-5 py-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {filteredFees.map((fee) => (
                    <tr
                      key={fee._id}
                      className="transition hover:bg-white/[0.025]"
                    >
                      <td className="px-5 py-4">
                        <p className="font-semibold">
                          {fee.student?.name || "Unknown Student"}
                        </p>
                        <p className="mt-1 text-xs text-gray-500">
                          {fee.title}
                        </p>
                        <p className="mt-1 text-xs text-gray-600">
                          {fee.student?.email}
                        </p>
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 text-sm text-gray-300">
                        {dateFormat(fee.dueDate)}
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 text-sm">
                        {money(fee.totalAmount)}
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 text-sm text-emerald-400">
                        {money(fee.paidAmount)}
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 text-sm text-amber-400">
                        {money(
                          fee.totalAmount - fee.paidAmount
                        )}
                      </td>
                      <td className="px-5 py-4">
                        <StatusBadge status={fee.status} />
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex justify-end gap-2">
                          <button
                            onClick={() => openHistory(fee)}
                            title="Payment history"
                            className="rounded-lg border border-white/10 p-2 text-gray-400 hover:bg-white/10 hover:text-white"
                          >
                            <Receipt size={16} />
                          </button>
                          {fee.status !== "paid" && (
                            <button
                              onClick={() => openPayment(fee)}
                              title="Record payment"
                              className="rounded-lg bg-emerald-500/10 p-2 text-emerald-400 hover:bg-emerald-500/20"
                            >
                              <CreditCard size={16} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile fee cards */}
            <div className="divide-y divide-white/5 md:hidden">
              {filteredFees.map((fee) => (
                <div key={fee._id} className="space-y-4 p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold">
                        {fee.student?.name || "Unknown Student"}
                      </p>
                      <p className="mt-1 text-sm text-gray-400">
                        {fee.title}
                      </p>
                      <p className="mt-1 break-all text-xs text-gray-600">
                        {fee.student?.email}
                      </p>
                    </div>
                    <StatusBadge status={fee.status} />
                  </div>

                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-xs text-gray-500">Total Amount</p>
                      <p className="mt-1 font-semibold">
                        {money(fee.totalAmount)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">Paid</p>
                      <p className="mt-1 font-semibold text-emerald-400">
                        {money(fee.paidAmount)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">Remaining</p>
                      <p className="mt-1 font-semibold text-amber-400">
                        {money(fee.totalAmount - fee.paidAmount)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">Due Date</p>
                      <p className="mt-1">{dateFormat(fee.dueDate)}</p>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <button
                      onClick={() => openHistory(fee)}
                      className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-white/10 py-2.5 text-sm text-gray-300 hover:bg-white/5"
                    >
                      <Receipt size={16} />
                      History
                    </button>
                    {fee.status !== "paid" && (
                      <button
                        onClick={() => openPayment(fee)}
                        className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-500/10 py-2.5 text-sm font-medium text-emerald-400 hover:bg-emerald-500/20"
                      >
                        <CreditCard size={16} />
                        Payment
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Assign fee modal */}
      {modal === "assign" && (
        <Modal
          title="Assign New Fee"
          subtitle="Create a fee for one student or all approved active students."
          onClose={() => setModal("")}
        >
          <form onSubmit={submitAssignment} className="space-y-4">
            <Field label="Assignment Type">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setAssignmentType("individual")}
                  className={`rounded-xl border p-3 text-sm font-medium ${
                    assignmentType === "individual"
                      ? "border-orange-500 bg-orange-500/10 text-orange-400"
                      : "border-white/10 text-gray-400"
                  }`}
                >
                  <User size={17} className="mx-auto mb-1" />
                  Individual
                </button>
                <button
                  type="button"
                  onClick={() => setAssignmentType("bulk")}
                  className={`rounded-xl border p-3 text-sm font-medium ${
                    assignmentType === "bulk"
                      ? "border-orange-500 bg-orange-500/10 text-orange-400"
                      : "border-white/10 text-gray-400"
                  }`}
                >
                  <Users size={17} className="mx-auto mb-1" />
                  All Students
                </button>
              </div>
            </Field>

            {assignmentType === "individual" && (
              <Field label="Select Student">
                <select
                  required
                  value={assignment.studentId}
                  onChange={(e) =>
                    setAssignment({
                      ...assignment,
                      studentId: e.target.value,
                    })
                  }
                  className={inputClass}
                >
                  <option value="">Choose a student</option>
                  {students.map((student) => (
                    <option key={student._id} value={student._id}>
                      {student.name} — {student.email}
                    </option>
                  ))}
                </select>
                {students.length === 0 && (
                  <p className="text-xs text-amber-400">
                    No approved active students found.
                  </p>
                )}
              </Field>
            )}

            {assignmentType === "bulk" && (
              <div className="rounded-xl border border-blue-500/20 bg-blue-500/10 p-3 text-sm text-blue-300">
                This fee will be assigned to all {students.length} approved
                active students. Existing matching assignments will be skipped.
              </div>
            )}

            <Field label="Fee Title">
              <input
                required
                maxLength={150}
                value={assignment.title}
                onChange={(e) =>
                  setAssignment({
                    ...assignment,
                    title: e.target.value,
                  })
                }
                placeholder="e.g. Semester Tuition Fee"
                className={inputClass}
              />
            </Field>

            <Field label="Description">
              <textarea
                maxLength={500}
                rows={2}
                value={assignment.description}
                onChange={(e) =>
                  setAssignment({
                    ...assignment,
                    description: e.target.value,
                  })
                }
                placeholder="Optional fee description..."
                className={inputClass}
              />
            </Field>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Amount (NPR)">
                <input
                  required
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={assignment.totalAmount}
                  onChange={(e) =>
                    setAssignment({
                      ...assignment,
                      totalAmount: e.target.value,
                    })
                  }
                  placeholder="5000"
                  className={inputClass}
                />
              </Field>

              <Field label="Due Date">
                <input
                  required
                  type="date"
                  value={assignment.dueDate}
                  onChange={(e) =>
                    setAssignment({
                      ...assignment,
                      dueDate: e.target.value,
                    })
                  }
                  className={inputClass}
                />
              </Field>
            </div>

            <Field label="Academic Year">
              <input
                maxLength={20}
                value={assignment.academicYear}
                onChange={(e) =>
                  setAssignment({
                    ...assignment,
                    academicYear: e.target.value,
                  })
                }
                placeholder="e.g. 2083"
                className={inputClass}
              />
            </Field>

            <button
              type="submit"
              disabled={
                submitting ||
                (assignmentType === "individual" && !students.length)
              }
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-orange-500 py-3 font-semibold text-white hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting && (
                <LoaderCircle size={18} className="animate-spin" />
              )}
              {assignmentType === "individual"
                ? "Assign Fee"
                : "Assign to All Students"}
            </button>
          </form>
        </Modal>
      )}

      {/* Record payment modal */}
      {modal === "payment" && selectedFee && (
        <Modal
          title="Record Cash Payment"
          subtitle="Record a full or partial payment for this fee."
          onClose={() => setModal("")}
        >
          <div className="mb-5 rounded-xl border border-white/10 bg-white/[0.03] p-4">
            <p className="font-semibold">
              {selectedFee.student?.name}
            </p>
            <p className="mt-1 text-sm text-gray-400">
              {selectedFee.title}
            </p>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <div>
                <p className="text-xs text-gray-500">Total Fee</p>
                <p className="mt-1 font-semibold">
                  {money(selectedFee.totalAmount)}
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Already Paid</p>
                <p className="mt-1 font-semibold text-emerald-400">
                  {money(selectedFee.paidAmount)}
                </p>
              </div>
              <div className="col-span-2">
                <p className="text-xs text-gray-500">Remaining Balance</p>
                <p className="mt-1 text-xl font-bold text-amber-400">
                  {money(
                    selectedFee.totalAmount - selectedFee.paidAmount
                  )}
                </p>
              </div>
            </div>
          </div>

          <form onSubmit={submitPayment} className="space-y-4">
            <Field label="Payment Amount (NPR)">
              <input
                required
                type="number"
                min="0.01"
                max={selectedFee.totalAmount - selectedFee.paidAmount}
                step="0.01"
                value={payment.amount}
                onChange={(e) =>
                  setPayment({ ...payment, amount: e.target.value })
                }
                placeholder="Enter amount"
                className={inputClass}
              />
            </Field>

            <Field label="Payment Date">
              <input
                required
                type="date"
                value={payment.paymentDate}
                onChange={(e) =>
                  setPayment({
                    ...payment,
                    paymentDate: e.target.value,
                  })
                }
                className={inputClass}
              />
            </Field>

            <Field label="Note">
              <textarea
                rows={2}
                maxLength={500}
                value={payment.note}
                onChange={(e) =>
                  setPayment({ ...payment, note: e.target.value })
                }
                placeholder="Optional payment note..."
                className={inputClass}
              />
            </Field>

            <div className="flex items-center gap-2 rounded-xl bg-emerald-500/10 p-3 text-xs text-emerald-400">
              <CheckCircle2 size={16} />
              Payment method: Cash
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 py-3 font-semibold text-white hover:bg-emerald-600 disabled:opacity-50"
            >
              {submitting && (
                <LoaderCircle size={18} className="animate-spin" />
              )}
              Record Payment
            </button>
          </form>
        </Modal>
      )}

      {/* Payment history modal */}
      {modal === "history" && selectedFee && (
        <Modal
          title="Payment History"
          subtitle={`${selectedFee.student?.name || "Student"} · ${selectedFee.title}`}
          onClose={() => setModal("")}
          wide
        >
          <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-xl bg-white/[0.04] p-3">
              <p className="text-xs text-gray-500">Total Fee</p>
              <p className="mt-1 font-bold">
                {money(selectedFee.totalAmount)}
              </p>
            </div>
            <div className="rounded-xl bg-white/[0.04] p-3">
              <p className="text-xs text-gray-500">Paid</p>
              <p className="mt-1 font-bold text-emerald-400">
                {money(selectedFee.paidAmount)}
              </p>
            </div>
            <div className="rounded-xl bg-white/[0.04] p-3">
              <p className="text-xs text-gray-500">Remaining</p>
              <p className="mt-1 font-bold text-amber-400">
                {money(
                  selectedFee.totalAmount - selectedFee.paidAmount
                )}
              </p>
            </div>
          </div>

          {historyLoading ? (
            <div className="flex justify-center gap-2 p-10 text-gray-400">
              <LoaderCircle className="animate-spin" />
              Loading payment history...
            </div>
          ) : payments.length === 0 ? (
            <div className="py-12 text-center text-gray-500">
              <Receipt size={35} className="mx-auto mb-3 opacity-50" />
              No payments recorded yet.
            </div>
          ) : (
            <div className="max-h-[55vh] space-y-3 overflow-y-auto">
              {payments.map((item) => (
                <div
                  key={item._id}
                  className="rounded-xl border border-white/10 p-4"
                >
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-lg font-bold">
                          {money(item.amount)}
                        </span>
                        <span
                          className={`rounded-full px-2 py-1 text-xs font-semibold ${
                            item.status === "completed"
                              ? "bg-emerald-500/10 text-emerald-400"
                              : "bg-red-500/10 text-red-400"
                          }`}
                        >
                          {item.status === "completed"
                            ? "Completed"
                            : "Reversed"}
                        </span>
                      </div>
                      <p className="mt-2 break-all text-xs text-gray-400">
                        Receipt: {item.receiptNumber}
                      </p>
                      <p className="mt-1 text-xs text-gray-500">
                        {dateFormat(item.paymentDate)} · Cash · Received by{" "}
                        {item.receivedBy?.name || "Admin"}
                      </p>
                      {item.note && (
                        <p className="mt-2 text-sm text-gray-400">
                          Note: {item.note}
                        </p>
                      )}
                      {item.status === "reversed" && (
                        <div className="mt-3 rounded-lg bg-red-500/5 p-3 text-xs text-red-300">
                          <p>
                            Reversed on: {dateFormat(item.reversedAt)}
                          </p>
                          <p className="mt-1">
                            Reason: {item.reversalReason}
                          </p>
                          <p className="mt-1">
                            Reversed by: {item.reversedBy?.name || "Admin"}
                          </p>
                        </div>
                      )}
                    </div>

                    {item.status === "completed" && (
                      <button
                        onClick={() => {
                          setReverseTarget(item);
                          setReverseReason("");
                        }}
                        className="flex shrink-0 items-center justify-center gap-2 rounded-lg border border-red-500/20 px-3 py-2 text-xs font-medium text-red-400 hover:bg-red-500/10"
                      >
                        <RotateCcw size={14} />
                        Reverse Payment
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Modal>
      )}

      {/* Reverse payment modal */}
      {reverseTarget && (
        <Modal
          title="Reverse Payment"
          subtitle="This will reverse the payment and update the fee balance. The payment history will be preserved."
          onClose={() => setReverseTarget(null)}
        >
          <form onSubmit={submitReversal} className="space-y-4">
            <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-4">
              <p className="text-sm text-red-300">
                You are reversing a payment of{" "}
                <strong>{money(reverseTarget.amount)}</strong>.
              </p>
              <p className="mt-1 text-xs text-red-300/70">
                Receipt: {reverseTarget.receiptNumber}
              </p>
            </div>

            <Field label="Reversal Reason">
              <textarea
                required
                autoFocus
                maxLength={500}
                rows={3}
                value={reverseReason}
                onChange={(e) => setReverseReason(e.target.value)}
                placeholder="Explain why this payment is being reversed..."
                className={inputClass}
              />
            </Field>

            <button
              type="submit"
              disabled={submitting || !reverseReason.trim()}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-red-500 py-3 font-semibold text-white hover:bg-red-600 disabled:opacity-50"
            >
              {submitting && (
                <LoaderCircle size={18} className="animate-spin" />
              )}
              Confirm Reversal
            </button>
          </form>
        </Modal>
      )}
    </div>
  );
}
