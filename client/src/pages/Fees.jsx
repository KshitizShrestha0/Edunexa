import { useCallback, useEffect, useState } from "react";
import {
  Wallet,
  Receipt,
  CalendarDays,
  CheckCircle2,
  Clock,
  AlertCircle,
  RefreshCw,
  LoaderCircle,
  IndianRupee,
  History,
  FileText,
  X,
  ArrowUpRight,
  GraduationCap,
} from "lucide-react";
import api from "../lib/api";

const formatCurrency = (amount = 0) =>
  new Intl.NumberFormat("en-NP", {
    style: "currency",
    currency: "NPR",
    maximumFractionDigits: 2,
  }).format(Number(amount) || 0);

const formatDate = (date) => {
  if (!date) return "Not available";

  return new Date(date).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const statusConfig = {
  paid: {
    label: "Paid",
    className: "bg-emerald-50 text-emerald-700 border-emerald-200",
    icon: CheckCircle2,
  },
  partially_paid: {
    label: "Partially Paid",
    className: "bg-amber-50 text-amber-700 border-amber-200",
    icon: Clock,
  },
  unpaid: {
    label: "Unpaid",
    className: "bg-red-50 text-red-700 border-red-200",
    icon: AlertCircle,
  },
};

function StatCard({ title, value, icon: Icon, description, color }) {
  return (
    <div className="rounded-2xl border border-border bg-surface p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-text-secondary">{title}</p>
          <h3 className="mt-2 text-2xl font-bold text-text-primary">
            {formatCurrency(value)}
          </h3>
          <p className="mt-1 text-xs text-text-secondary">{description}</p>
        </div>

        <div className={`rounded-xl p-3 ${color}`}>
          <Icon size={22} />
        </div>
      </div>
    </div>
  );
}

export default function Fees() {
  const [fees, setFees] = useState([]);
  const [payments, setPayments] = useState([]);
  const [summary, setSummary] = useState({
    totalAssigned: 0,
    totalPaid: 0,
    remainingBalance: 0,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("fees");
  const [selectedPayment, setSelectedPayment] = useState(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [feeResponse, paymentResponse] = await Promise.all([
        api.get("/fees/my"),
        api.get("/fees/my/payments"),
      ]);

      setFees(feeResponse.data.fees || []);
      setSummary(
        feeResponse.data.summary || {
          totalAssigned: 0,
          totalPaid: 0,
          remainingBalance: 0,
        }
      );

      setPayments(paymentResponse.data.payments || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load your fee information. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const getRemaining = (fee) =>
    Math.max(
      0,
      Number(fee.totalAmount || 0) - Number(fee.paidAmount || 0)
    );

  const getProgress = (fee) => {
    if (!fee.totalAmount) return 0;

    return Math.min(
      100,
      (Number(fee.paidAmount || 0) / Number(fee.totalAmount)) * 100
    );
  };

  const getStatus = (fee) => {
    if (fee.status) return fee.status;

    if (getRemaining(fee) <= 0) return "paid";
    if (Number(fee.paidAmount) > 0) return "partially_paid";

    return "unpaid";
  };

  const isOverdue = (fee) =>
    getStatus(fee) !== "paid" &&
    fee.dueDate &&
    new Date(fee.dueDate).getTime() < new Date().setHours(0, 0, 0, 0);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="text-center">
          <LoaderCircle
            size={36}
            className="mx-auto animate-spin text-primary"
          />
          <p className="mt-3 text-sm text-text-secondary">
            Loading your fees...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-7">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <div className="rounded-xl bg-primary-light p-2.5 text-primary">
              <Wallet size={23} />
            </div>
            <h1 className="text-2xl font-bold text-text-primary sm:text-3xl">
              My Fees
            </h1>
          </div>

          <p className="mt-2 text-sm text-text-secondary">
            Track your academic fees, payments and outstanding balance.
          </p>
        </div>

        <button
          onClick={fetchData}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-surface px-4 py-2.5 text-sm font-semibold text-text-primary transition hover:bg-page"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {/* Error */}
      {error && (
        <div className="flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle size={19} />
          <span>{error}</span>
          <button
            onClick={fetchData}
            className="ml-auto font-semibold underline"
          >
            Retry
          </button>
        </div>
      )}

      {/* Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard
          title="Total Assigned"
          value={summary.totalAssigned}
          icon={GraduationCap}
          description="Total fees assigned to you"
          color="bg-blue-50 text-blue-600"
        />

        <StatCard
          title="Total Paid"
          value={summary.totalPaid}
          icon={CheckCircle2}
          description="Payments received and recorded"
          color="bg-emerald-50 text-emerald-600"
        />

        <StatCard
          title="Remaining Balance"
          value={summary.remainingBalance}
          icon={Wallet}
          description="Amount still pending"
          color="bg-amber-50 text-amber-600"
        />
      </div>

      {/* Progress */}
      <div className="rounded-2xl border border-border bg-surface p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-bold text-text-primary">
              Overall Payment Progress
            </h2>
            <p className="mt-1 text-xs text-text-secondary">
              Your total fee payment completion
            </p>
          </div>

          <span className="text-xl font-bold text-primary">
            {summary.totalAssigned > 0
              ? Math.round(
                  (summary.totalPaid / summary.totalAssigned) * 100
                )
              : 0}
            %
          </span>
        </div>

        <div className="mt-4 h-3 overflow-hidden rounded-full bg-page">
          <div
            className="h-full rounded-full bg-primary transition-all duration-500"
            style={{
              width: `${
                summary.totalAssigned > 0
                  ? Math.min(
                      100,
                      (summary.totalPaid / summary.totalAssigned) * 100
                    )
                  : 0
              }%`,
            }}
          />
        </div>

        <div className="mt-3 flex justify-between text-xs text-text-secondary">
          <span>{formatCurrency(summary.totalPaid)} paid</span>
          <span>
            {formatCurrency(summary.remainingBalance)} remaining
          </span>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-border">
        <button
          onClick={() => setActiveTab("fees")}
          className={`border-b-2 px-4 py-3 text-sm font-semibold transition ${
            activeTab === "fees"
              ? "border-primary text-primary"
              : "border-transparent text-text-secondary hover:text-text-primary"
          }`}
        >
          <span className="inline-flex items-center gap-2">
            <Wallet size={16} />
            My Fees ({fees.length})
          </span>
        </button>

        <button
          onClick={() => setActiveTab("payments")}
          className={`border-b-2 px-4 py-3 text-sm font-semibold transition ${
            activeTab === "payments"
              ? "border-primary text-primary"
              : "border-transparent text-text-secondary hover:text-text-primary"
          }`}
        >
          <span className="inline-flex items-center gap-2">
            <History size={16} />
            Payment History ({payments.length})
          </span>
        </button>
      </div>

      {/* Fees */}
      {activeTab === "fees" && (
        <div className="space-y-4">
          {fees.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border bg-surface px-5 py-16 text-center">
              <Wallet
                size={42}
                className="mx-auto text-text-secondary opacity-50"
              />
              <h3 className="mt-4 font-bold text-text-primary">
                No Fees Assigned
              </h3>
              <p className="mt-2 text-sm text-text-secondary">
                Your assigned fees will appear here.
              </p>
            </div>
          ) : (
            fees.map((fee) => {
              const status = getStatus(fee);
              const config = statusConfig[status] || statusConfig.unpaid;
              const StatusIcon = config.icon;
              const remaining = getRemaining(fee);
              const overdue = isOverdue(fee);

              return (
                <div
                  key={fee._id}
                  className="rounded-2xl border border-border bg-surface p-5 shadow-sm transition hover:shadow-md sm:p-6"
                >
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                    <div className="flex gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-light text-primary">
                        <Receipt size={21} />
                      </div>

                      <div>
                        <h3 className="font-bold text-text-primary">
                          {fee.title}
                        </h3>
                        {fee.description && (
                          <p className="mt-1 text-sm text-text-secondary">
                            {fee.description}
                          </p>
                        )}
                        {fee.academicYear && (
                          <p className="mt-1 text-xs text-text-secondary">
                            Academic Year: {fee.academicYear}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold ${config.className}`}
                      >
                        <StatusIcon size={14} />
                        {config.label}
                      </span>

                      {overdue && (
                        <span className="rounded-full bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700">
                          Overdue
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3">
                    <div>
                      <p className="text-xs text-text-secondary">
                        Total Amount
                      </p>
                      <p className="mt-1 font-bold text-text-primary">
                        {formatCurrency(fee.totalAmount)}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-text-secondary">
                        Paid Amount
                      </p>
                      <p className="mt-1 font-bold text-emerald-600">
                        {formatCurrency(fee.paidAmount)}
                      </p>
                    </div>

                    <div className="col-span-2 sm:col-span-1">
                      <p className="text-xs text-text-secondary">
                        Remaining
                      </p>
                      <p className="mt-1 font-bold text-amber-600">
                        {formatCurrency(remaining)}
                      </p>
                    </div>
                  </div>

                  <div className="mt-5">
                    <div className="mb-2 flex justify-between text-xs">
                      <span className="text-text-secondary">
                        Payment Progress
                      </span>
                      <span className="font-semibold text-text-primary">
                        {Math.round(getProgress(fee))}%
                      </span>
                    </div>

                    <div className="h-2 overflow-hidden rounded-full bg-page">
                      <div
                        className="h-full rounded-full bg-primary transition-all duration-500"
                        style={{ width: `${getProgress(fee)}%` }}
                      />
                    </div>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                    <div className="flex items-center gap-2 text-xs text-text-secondary">
                      <CalendarDays size={15} />
                      Due: {formatDate(fee.dueDate)}
                    </div>

                    <button
                      onClick={() => setActiveTab("payments")}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
                    >
                      View Payments
                      <ArrowUpRight size={15} />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Payment History */}
      {activeTab === "payments" && (
        <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">
          {payments.length === 0 ? (
            <div className="px-5 py-16 text-center">
              <History
                size={40}
                className="mx-auto text-text-secondary opacity-50"
              />
              <h3 className="mt-4 font-bold text-text-primary">
                No Payment History
              </h3>
              <p className="mt-2 text-sm text-text-secondary">
                Your recorded payments will appear here.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {payments.map((payment) => (
                <div
                  key={payment._id}
                  className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
                >
                  <div className="flex items-center gap-3">
                    <div className="rounded-xl bg-emerald-50 p-3 text-emerald-600">
                      <Receipt size={20} />
                    </div>

                    <div>
                      <h3 className="font-semibold text-text-primary">
                        {payment.fee?.title || "Fee Payment"}
                      </h3>
                      <p className="mt-1 text-xs text-text-secondary">
                        {formatDate(payment.paymentDate)} ·{" "}
                        {payment.paymentMethod?.toUpperCase()}
                      </p>
                      <p className="mt-1 text-xs text-text-secondary">
                        Receipt: {payment.receiptNumber}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-4 sm:justify-end">
                    <div className="text-left sm:text-right">
                      <p className="font-bold text-emerald-600">
                        {formatCurrency(payment.amount)}
                      </p>
                      <span
                        className={`mt-1 inline-block rounded-full px-2 py-1 text-[10px] font-bold ${
                          payment.status === "reversed"
                            ? "bg-red-50 text-red-600"
                            : "bg-emerald-50 text-emerald-700"
                        }`}
                      >
                        {payment.status === "reversed"
                          ? "REVERSED"
                          : "COMPLETED"}
                      </span>
                    </div>

                    <button
                      onClick={() => setSelectedPayment(payment)}
                      className="rounded-lg border border-border p-2 text-text-secondary transition hover:bg-page hover:text-primary"
                      title="View receipt"
                    >
                      <FileText size={18} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Receipt Modal */}
      {selectedPayment && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4"
          onClick={() => setSelectedPayment(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-surface p-6 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-text-primary">
                  Payment Receipt
                </h2>
                <p className="mt-1 text-xs text-text-secondary">
                  Edunexa Fee Payment
                </p>
              </div>

              <button
                onClick={() => setSelectedPayment(null)}
                className="rounded-lg p-2 text-text-secondary hover:bg-page"
              >
                <X size={19} />
              </button>
            </div>

            <div className="my-5 border-t border-dashed border-border" />

            <div className="space-y-4 text-sm">
              <div className="flex justify-between gap-3">
                <span className="text-text-secondary">Receipt Number</span>
                <span className="break-all text-right font-semibold text-text-primary">
                  {selectedPayment.receiptNumber}
                </span>
              </div>

              <div className="flex justify-between gap-3">
                <span className="text-text-secondary">Fee</span>
                <span className="text-right font-semibold text-text-primary">
                  {selectedPayment.fee?.title || "Fee Payment"}
                </span>
              </div>

              <div className="flex justify-between gap-3">
                <span className="text-text-secondary">Amount</span>
                <span className="font-bold text-emerald-600">
                  {formatCurrency(selectedPayment.amount)}
                </span>
              </div>

              <div className="flex justify-between gap-3">
                <span className="text-text-secondary">Payment Date</span>
                <span className="font-semibold text-text-primary">
                  {formatDate(selectedPayment.paymentDate)}
                </span>
              </div>

              <div className="flex justify-between gap-3">
                <span className="text-text-secondary">Method</span>
                <span className="font-semibold text-text-primary">
                  {selectedPayment.paymentMethod?.toUpperCase()}
                </span>
              </div>

              <div className="flex justify-between gap-3">
                <span className="text-text-secondary">Received By</span>
                <span className="font-semibold text-text-primary">
                  {selectedPayment.receivedBy?.name || "Admin"}
                </span>
              </div>

              <div className="flex justify-between gap-3">
                <span className="text-text-secondary">Status</span>
                <span
                  className={`font-bold ${
                    selectedPayment.status === "reversed"
                      ? "text-red-600"
                      : "text-emerald-600"
                  }`}
                >
                  {selectedPayment.status?.toUpperCase()}
                </span>
              </div>

              {selectedPayment.note && (
                <div className="rounded-xl bg-page p-3">
                  <p className="text-xs text-text-secondary">Note</p>
                  <p className="mt-1 text-text-primary">
                    {selectedPayment.note}
                  </p>
                </div>
              )}
            </div>

            <div className="my-5 border-t border-dashed border-border" />

            <button
              onClick={() => setSelectedPayment(null)}
              className="w-full rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-white transition hover:opacity-90"
            >
              Close Receipt
            </button>
          </div>
        </div>
      )}
    </div>
  );
}