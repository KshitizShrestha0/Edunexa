import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Wallet,
  Receipt,
  CalendarDays,
  CheckCircle2,
  Clock3,
  AlertCircle,
  RefreshCw,
  LoaderCircle,
  History,
  FileText,
  X,
  ArrowUpRight,
  GraduationCap,
  TrendingUp,
  CreditCard,
  ChevronRight,
  Search,
  ShieldCheck,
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

  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return "Not available";

  return parsed.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const statusConfig = {
  paid: {
    label: "Paid",
    className: "border-success/20 bg-success-light text-success",
    icon: CheckCircle2,
  },
  partially_paid: {
    label: "Partially paid",
    className: "border-warning/20 bg-warning-light text-warning",
    icon: Clock3,
  },
  unpaid: {
    label: "Unpaid",
    className: "border-danger/20 bg-danger-light text-danger",
    icon: AlertCircle,
  },
};

function StatCard({ title, value, description, icon: Icon, tone = "navy" }) {
  const tones = {
    navy: "bg-primary-light text-primary",
    orange: "bg-accent-light text-accent-text",
    green: "bg-success-light text-success",
  };

  return (
    <article className="rounded-2xl border border-border bg-surface p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-text-secondary">{title}</p>
          <p className="mt-3 break-words text-2xl font-bold tracking-tight text-text-primary sm:text-[1.7rem]">
            {formatCurrency(value)}
          </p>
          <p className="mt-1.5 text-xs leading-5 text-text-secondary">
            {description}
          </p>
        </div>
        <div className={`shrink-0 rounded-xl p-3 ${tones[tone]}`}>
          <Icon size={21} strokeWidth={1.9} />
        </div>
      </div>
    </article>
  );
}

function StatusBadge({ status, overdue = false }) {
  const config = statusConfig[status] || statusConfig.unpaid;
  const Icon = config.icon;

  if (overdue) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-danger/20 bg-danger-light px-3 py-1.5 text-xs font-semibold text-danger">
        <AlertCircle size={13} />
        Overdue
      </span>
    );
  }

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold ${config.className}`}>
      <Icon size={13} />
      {config.label}
    </span>
  );
}

function EmptyState({ icon: Icon, title, description }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-surface px-5 py-16 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-light text-primary">
        <Icon size={25} strokeWidth={1.7} />
      </div>
      <h3 className="mt-5 font-semibold text-text-primary">{title}</h3>
      <p className="mt-1.5 max-w-sm text-sm leading-6 text-text-secondary">
        {description}
      </p>
    </div>
  );
}

function PaymentReceipt({ payment, onClose }) {
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  const reversed = payment.status === "reversed";

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="receipt-title"
        className="my-auto w-full max-w-md overflow-hidden rounded-2xl border border-border bg-surface shadow-2xl"
      >
        <div className="relative overflow-hidden bg-primary px-6 py-7 text-white">
          <div className="absolute -right-8 -top-12 h-36 w-36 rounded-full border-[22px] border-white/5" />
          <div className="relative flex items-start justify-between gap-4">
            <div>
              <div className="mb-3 inline-flex rounded-xl bg-white/10 p-2.5">
                <Receipt size={23} />
              </div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-white/65">
                Edunexa · Payment record
              </p>
              <h2 id="receipt-title" className="mt-1 text-xl font-bold text-white">
                Payment receipt
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close receipt"
              className="rounded-lg p-2 text-white/80 transition hover:bg-white/10 hover:text-white focus-visible:outline-white"
            >
              <X size={19} />
            </button>
          </div>
          <div className="relative mt-6 border-t border-dashed border-white/25 pt-5">
            <p className="text-xs text-white/65">Amount recorded</p>
            <p className="mt-1 text-3xl font-bold tracking-tight text-white">
              {formatCurrency(payment.amount)}
            </p>
          </div>
        </div>

        <div className="p-6">
          <div className="mb-5 flex items-center justify-between gap-3">
            <span className="text-xs text-text-secondary">Transaction status</span>
            <span className={`rounded-full px-3 py-1 text-[11px] font-bold tracking-wide ${reversed ? "bg-danger-light text-danger" : "bg-success-light text-success"}`}>
              {reversed ? "REVERSED" : (payment.status || "COMPLETED").toUpperCase()}
            </span>
          </div>

          <div className="space-y-4">
            {[
              ["Receipt number", payment.receiptNumber || "Not available"],
              ["Fee", payment.fee?.title || "Fee Payment"],
              ["Payment date", formatDate(payment.paymentDate)],
              ["Payment method", payment.paymentMethod?.toUpperCase() || "Not available"],
              ["Received by", payment.receivedBy?.name || "Admin"],
            ].map(([label, value]) => (
              <div key={label} className="flex items-start justify-between gap-4 text-sm">
                <span className="shrink-0 text-text-secondary">{label}</span>
                <span className="max-w-[60%] break-words text-right font-semibold text-text-primary">
                  {value}
                </span>
              </div>
            ))}
          </div>

          {payment.note && (
            <div className="mt-5 rounded-xl bg-page p-3.5">
              <p className="text-xs font-semibold text-text-secondary">Note</p>
              <p className="mt-1.5 text-sm leading-6 text-text-primary">{payment.note}</p>
            </div>
          )}

          <div className="mt-6 flex items-center gap-2 rounded-xl bg-success-light px-3.5 py-3 text-xs leading-5 text-success">
            <ShieldCheck size={17} className="shrink-0" />
            This receipt reflects the payment information recorded in Edunexa.
          </div>

          <button
            type="button"
            onClick={onClose}
            className="mt-5 w-full rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-white transition hover:bg-primary-hover"
          >
            Close receipt
          </button>
        </div>
      </section>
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
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("fees");
  const [selectedPayment, setSelectedPayment] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");

  const fetchData = useCallback(async ({ silent = false } = {}) => {
    if (silent) setRefreshing(true);
    else setLoading(true);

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
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const getRemaining = (fee) =>
    Math.max(0, Number(fee.totalAmount || 0) - Number(fee.paidAmount || 0));

  const getProgress = (fee) => {
    const total = Number(fee.totalAmount || 0);
    if (total <= 0) return 0;

    return Math.min(100, Math.max(0, (Number(fee.paidAmount || 0) / total) * 100));
  };

  const getStatus = (fee) => {
    if (fee.status && statusConfig[fee.status]) return fee.status;
    if (getRemaining(fee) <= 0) return "paid";
    if (Number(fee.paidAmount || 0) > 0) return "partially_paid";
    return "unpaid";
  };

  const isOverdue = (fee) => {
    if (getStatus(fee) === "paid" || !fee.dueDate) return false;
    const dueDate = new Date(fee.dueDate);
    if (Number.isNaN(dueDate.getTime())) return false;

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    dueDate.setHours(0, 0, 0, 0);
    return dueDate < today;
  };

  const overallProgress = useMemo(() => {
    const assigned = Number(summary.totalAssigned || 0);
    if (assigned <= 0) return 0;

    return Math.min(100, Math.max(0, (Number(summary.totalPaid || 0) / assigned) * 100));
  }, [summary.totalAssigned, summary.totalPaid]);

  const filteredFees = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    if (!query) return fees;

    return fees.filter((fee) =>
      [fee.title, fee.description, fee.academicYear]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(query))
    );
  }, [fees, searchTerm]);

  const overdueCount = useMemo(
    () => fees.filter((fee) => isOverdue(fee)).length,
    [fees]
  );

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-light text-primary">
            <LoaderCircle size={27} className="animate-spin" />
          </div>
          <p className="mt-4 text-sm font-medium text-text-primary">Loading fee overview</p>
          <p className="mt-1 text-xs text-text-secondary">Fetching your latest records...</p>
        </div>
      </div>
    );
  }

  return (
    <main className="mx-auto w-full max-w-7xl space-y-6 pb-8">
      {/* Page heading */}
      <section className="relative overflow-hidden rounded-2xl bg-primary px-5 py-6 text-white shadow-sm sm:px-7 sm:py-7">
        <div className="pointer-events-none absolute -right-14 -top-24 h-64 w-64 rounded-full border-[36px] border-white/[0.06]" />
        <div className="pointer-events-none absolute -bottom-28 right-28 h-52 w-52 rounded-full bg-white/[0.04]" />

        <div className="relative flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-medium text-white/85">
              <GraduationCap size={15} />
              Student finance
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
              My Fees
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-white/70">
              A clear overview of your assigned fees, payment progress and transaction records.
            </p>
          </div>

          <button
            type="button"
            onClick={() => fetchData({ silent: true })}
            disabled={refreshing}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/15 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />
            {refreshing ? "Refreshing..." : "Refresh records"}
          </button>
        </div>
      </section>

      {error && (
        <div role="alert" className="flex flex-col gap-3 rounded-xl border border-danger/20 bg-danger-light p-4 text-sm text-danger sm:flex-row sm:items-center">
          <div className="flex items-center gap-2">
            <AlertCircle size={18} className="shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => fetchData({ silent: true })}
            className="font-semibold underline underline-offset-2 sm:ml-auto"
          >
            Try again
          </button>
        </div>
      )}

      {/* Financial summary */}
      <section aria-label="Fee summary">
        <div className="mb-3 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-text-primary">Financial overview</h2>
            <p className="mt-0.5 text-xs text-text-secondary">Your current fee position</p>
          </div>
          {overdueCount > 0 && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-danger-light px-3 py-1.5 text-xs font-semibold text-danger">
              <AlertCircle size={13} />
              {overdueCount} overdue
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <StatCard
            title="Total assigned"
            value={summary.totalAssigned}
            icon={GraduationCap}
            description="Fees assigned to your account"
            tone="navy"
          />
          <StatCard
            title="Total paid"
            value={summary.totalPaid}
            icon={CheckCircle2}
            description="Payments recorded successfully"
            tone="green"
          />
          <StatCard
            title="Remaining balance"
            value={summary.remainingBalance}
            icon={Wallet}
            description="Amount still outstanding"
            tone="orange"
          />
        </div>
      </section>

      {/* Payment progress */}
      <section className="rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-accent-light p-3 text-accent-text">
              <TrendingUp size={21} />
            </div>
            <div>
              <h2 className="font-bold text-text-primary">Payment progress</h2>
              <p className="mt-1 text-xs text-text-secondary">
                Total amount paid against your assigned fees
              </p>
            </div>
          </div>
          <div className="sm:text-right">
            <p className="text-3xl font-bold tracking-tight text-primary">
              {Math.round(overallProgress)}%
            </p>
            <p className="text-xs text-text-secondary">Completed</p>
          </div>
        </div>

        <div
          className="mt-5 h-3 overflow-hidden rounded-full bg-page"
          role="progressbar"
          aria-label="Overall payment progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(overallProgress)}
        >
          <div
            className="h-full rounded-full bg-accent transition-all duration-700"
            style={{ width: `${overallProgress}%` }}
          />
        </div>

        <div className="mt-3 flex flex-wrap justify-between gap-2 text-xs">
          <span className="font-medium text-success">
            {formatCurrency(summary.totalPaid)} paid
          </span>
          <span className="text-text-secondary">
            {formatCurrency(summary.remainingBalance)} remaining
          </span>
        </div>
      </section>

      {/* Tabs and content */}
      <section>
        <div className="flex flex-col justify-between gap-4 border-b border-border sm:flex-row sm:items-end">
          <div className="flex gap-5">
            <button
              type="button"
              onClick={() => setActiveTab("fees")}
              aria-current={activeTab === "fees" ? "page" : undefined}
              className={`relative inline-flex items-center gap-2 border-b-2 px-1 pb-3 text-sm font-semibold transition ${
                activeTab === "fees"
                  ? "border-accent text-primary"
                  : "border-transparent text-text-secondary hover:text-text-primary"
              }`}
            >
              <Wallet size={16} />
              My fees
              <span className="rounded-md bg-page px-1.5 py-0.5 text-[10px] tabular-nums">
                {fees.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("payments")}
              aria-current={activeTab === "payments" ? "page" : undefined}
              className={`relative inline-flex items-center gap-2 border-b-2 px-1 pb-3 text-sm font-semibold transition ${
                activeTab === "payments"
                  ? "border-accent text-primary"
                  : "border-transparent text-text-secondary hover:text-text-primary"
              }`}
            >
              <History size={16} />
              Payment history
              <span className="rounded-md bg-page px-1.5 py-0.5 text-[10px] tabular-nums">
                {payments.length}
              </span>
            </button>
          </div>

          {activeTab === "fees" && fees.length > 0 && (
            <label className="relative mb-2 block w-full sm:max-w-xs">
              <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary" />
              <input
                type="search"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Search fees..."
                className="w-full rounded-xl border border-border bg-surface py-2.5 pl-9 pr-3 text-sm text-text-primary outline-none transition placeholder:text-text-secondary focus:border-primary focus:ring-2 focus:ring-primary/10"
              />
            </label>
          )}
        </div>

        {/* Fee cards */}
        {activeTab === "fees" && (
          <div className="mt-5 space-y-4">
            {filteredFees.length === 0 ? (
              <EmptyState
                icon={searchTerm ? Search : Wallet}
                title={searchTerm ? "No matching fees" : "No fees assigned"}
                description={
                  searchTerm
                    ? "Try another search term to find the fee you are looking for."
                    : "Your assigned academic fees will appear here when they are available."
                }
              />
            ) : (
              filteredFees.map((fee) => {
                const status = getStatus(fee);
                const remaining = getRemaining(fee);
                const progress = getProgress(fee);
                const overdue = isOverdue(fee);

                return (
                  <article
                    key={fee._id}
                    className="overflow-hidden rounded-2xl border border-border bg-surface shadow-sm transition hover:shadow-md"
                  >
                    <div className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-start sm:p-6">
                      <div className="flex min-w-0 gap-3.5">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-light text-primary">
                          <Receipt size={21} />
                        </div>
                        <div className="min-w-0">
                          <h3 className="break-words font-bold text-text-primary">
                            {fee.title || "Academic fee"}
                          </h3>
                          {fee.description && (
                            <p className="mt-1 max-w-2xl text-sm leading-5 text-text-secondary">
                              {fee.description}
                            </p>
                          )}
                          {fee.academicYear && (
                            <p className="mt-2 text-xs font-medium text-text-secondary">
                              Academic year · {fee.academicYear}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex shrink-0 flex-wrap items-center gap-2 sm:justify-end">
                        <StatusBadge status={status} />
                        {overdue && <StatusBadge status={status} overdue />}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 border-y border-border bg-page/60 px-5 py-4 sm:grid-cols-3 sm:px-6">
                      <div>
                        <p className="text-xs text-text-secondary">Total amount</p>
                        <p className="mt-1.5 font-bold text-text-primary">
                          {formatCurrency(fee.totalAmount)}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-text-secondary">Paid so far</p>
                        <p className="mt-1.5 font-bold text-success">
                          {formatCurrency(fee.paidAmount)}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-text-secondary">Balance due</p>
                        <p className="mt-1.5 font-bold text-accent-text">
                          {formatCurrency(remaining)}
                        </p>
                      </div>
                    </div>

                    <div className="px-5 py-4 sm:px-6">
                      <div className="mb-2 flex items-center justify-between gap-3 text-xs">
                        <span className="font-medium text-text-secondary">Payment completion</span>
                        <span className="font-bold tabular-nums text-text-primary">
                          {Math.round(progress)}%
                        </span>
                      </div>
                      <div
                        className="h-2 overflow-hidden rounded-full bg-page"
                        role="progressbar"
                        aria-label={`${fee.title || "Fee"} payment completion`}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={Math.round(progress)}
                      >
                        <div
                          className="h-full rounded-full bg-primary transition-all duration-500"
                          style={{ width: `${progress}%` }}
                        />
                      </div>

                      <div className="mt-4 flex flex-col justify-between gap-3 border-t border-border pt-4 sm:flex-row sm:items-center">
                        <div className="inline-flex items-center gap-2 text-xs text-text-secondary">
                          <CalendarDays size={15} />
                          Due date: <span className="font-semibold text-text-primary">{formatDate(fee.dueDate)}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setActiveTab("payments")}
                          className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary transition hover:text-accent-text"
                        >
                          View payment history
                          <ChevronRight size={16} />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })
            )}
          </div>
        )}

        {/* Payment history */}
        {activeTab === "payments" && (
          <div className="mt-5 overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">
            {payments.length === 0 ? (
              <EmptyState
                icon={History}
                title="No payment history"
                description="Your recorded fee payments and receipts will appear here."
              />
            ) : (
              <>
                <div className="hidden grid-cols-[minmax(0,1.5fr)_minmax(110px,0.8fr)_minmax(120px,0.8fr)_auto] gap-4 border-b border-border bg-page/70 px-5 py-3 text-[11px] font-bold uppercase tracking-wider text-text-secondary sm:grid sm:px-6">
                  <span>Transaction</span>
                  <span>Date</span>
                  <span>Amount</span>
                  <span className="text-right">Receipt</span>
                </div>

                <div className="divide-y divide-border">
                  {payments.map((payment) => {
                    const reversed = payment.status === "reversed";

                    return (
                      <article
                        key={payment._id}
                        className="grid grid-cols-1 gap-3 px-5 py-4 transition hover:bg-page/50 sm:grid-cols-[minmax(0,1.5fr)_minmax(110px,0.8fr)_minmax(120px,0.8fr)_auto] sm:items-center sm:gap-4 sm:px-6"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${reversed ? "bg-danger-light text-danger" : "bg-success-light text-success"}`}>
                            <CreditCard size={19} />
                          </div>
                          <div className="min-w-0">
                            <h3 className="truncate text-sm font-semibold text-text-primary">
                              {payment.fee?.title || "Fee payment"}
                            </h3>
                            <p className="mt-1 truncate text-xs text-text-secondary">
                              Receipt · {payment.receiptNumber || "Not available"}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-3 sm:block">
                          <span className="text-xs text-text-secondary sm:hidden">Payment date</span>
                          <span className="text-sm text-text-primary">
                            {formatDate(payment.paymentDate)}
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-3 sm:block">
                          <span className="text-xs text-text-secondary sm:hidden">Amount</span>
                          <div>
                            <p className={`text-sm font-bold tabular-nums ${reversed ? "text-danger" : "text-success"}`}>
                              {formatCurrency(payment.amount)}
                            </p>
                            <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-wide text-text-secondary">
                              {reversed ? "Reversed" : (payment.status || "Completed")}
                            </p>
                          </div>
                        </div>

                        <div className="flex justify-end">
                          <button
                            type="button"
                            onClick={() => setSelectedPayment(payment)}
                            aria-label={`View receipt ${payment.receiptNumber || ""}`}
                            className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-xs font-semibold text-text-primary transition hover:border-primary/30 hover:bg-primary-light hover:text-primary"
                          >
                            <FileText size={15} />
                            View receipt
                            <ArrowUpRight size={13} />
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        )}
      </section>

      {selectedPayment && (
        <PaymentReceipt
          payment={selectedPayment}
          onClose={() => setSelectedPayment(null)}
        />
      )}
    </main>
  );
}
