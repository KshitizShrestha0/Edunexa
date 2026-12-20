
import { useEffect, useMemo, useState } from "react";
import {
  Wallet,
  TrendingUp,
  TrendingDown,
  Plus,
  Search,
  ArrowUpRight,
  ArrowDownRight,
  Utensils,
  Car,
  BookOpen,
  ShoppingBag,
  HeartPulse,
  Home,
  Zap,
  MoreHorizontal,
  Pencil,
  Trash2,
  X,
  LoaderCircle,
  Download,
  Receipt,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  GraduationCap,
  CalendarDays,
  ChevronDown,
} from "lucide-react";

import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";

import api from "../lib/api";

const expenseCategories = [
  { value: "food", label: "Food" },
  { value: "transport", label: "Transport" },
  { value: "education", label: "Education" },
  { value: "stationery", label: "Stationery" },
  { value: "rent", label: "Rent" },
  { value: "utilities", label: "Utilities" },
  { value: "health", label: "Health" },
  { value: "entertainment", label: "Entertainment" },
  { value: "shopping", label: "Shopping" },
  { value: "other", label: "Other" },
];

const incomeCategories = [
  { value: "allowance", label: "Allowance" },
  { value: "salary", label: "Salary" },
  { value: "scholarship", label: "Scholarship" },
  { value: "freelance", label: "Freelance" },
  { value: "gift", label: "Gift" },
];

const paymentMethods = [
  { value: "cash", label: "Cash" },
  { value: "card", label: "Card" },
  { value: "bank-transfer", label: "Bank Transfer" },
  { value: "digital-wallet", label: "Digital Wallet" },
  { value: "other", label: "Other" },
];

const categoryIcons = {
  food: Utensils,
  transport: Car,
  education: GraduationCap,
  stationery: BookOpen,
  rent: Home,
  utilities: Zap,
  health: HeartPulse,
  shopping: ShoppingBag,
  entertainment: MoreHorizontal,
  other: Wallet,
};

const chartColors = [
  "#0F766E",
  "#3B82F6",
  "#F59E0B",
  "#8B5CF6",
  "#EC4899",
  "#14B8A6",
  "#F97316",
  "#6366F1",
  "#EF4444",
  "#64748B",
];

const formatMoney = (amount = 0) =>
  new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 2,
  }).format(Number(amount) || 0);

const formatDate = (date) =>
  new Date(date).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

const getToday = () => {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const initialForm = {
  type: "expense",
  title: "",
  amount: "",
  category: "food",
  description: "",
  date: getToday(),
  paymentMethod: "cash",
};

const cardClass =
  "min-w-0 rounded-2xl border border-border bg-surface shadow-sm";

const inputClass =
  "w-full min-w-0 rounded-xl border border-border bg-page px-3.5 py-2.5 text-sm text-text-primary outline-none transition placeholder:text-text-secondary focus:border-primary focus:ring-2 focus:ring-primary/10";

function StatCard({ title, amount, icon: Icon, color, subtitle, trend }) {
  return (
    <div className={`${cardClass} p-4 sm:p-5`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-text-secondary sm:text-sm">
            {title}
          </p>

          <h2 className="mt-2 break-words text-xl font-bold tracking-tight text-text-primary sm:text-2xl">
            NPR {formatMoney(amount)}
          </h2>
        </div>

        <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${color}`}>
          <Icon size={19} />
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <p className="text-xs text-text-secondary">{subtitle}</p>

        {trend && (
          <span className="inline-flex items-center gap-1 rounded-full bg-success-light px-2 py-1 text-[10px] font-semibold text-success">
            <TrendingUp size={11} />
            {trend}
          </span>
        )}
      </div>
    </div>
  );
}

function SectionHeader({ title, subtitle, children }) {
  return (
    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
      <div className="min-w-0">
        <h2 className="font-bold text-text-primary">{title}</h2>
        {subtitle && (
          <p className="mt-1 text-xs text-text-secondary">{subtitle}</p>
        )}
      </div>
      {children}
    </div>
  );
}

function Expenses() {
  const [dashboard, setDashboard] = useState(null);
  const [transactions, setTransactions] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const [form, setForm] = useState(initialForm);

  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");

  const [selectedMonth, setSelectedMonth] = useState(
    String(new Date().getMonth() + 1)
  );

  const [selectedYear, setSelectedYear] = useState(
    String(new Date().getFullYear())
  );

  const [report, setReport] = useState(null);
  const [reportLoading, setReportLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [showAll, setShowAll] = useState(false);

  const categories =
    form.type === "income" ? incomeCategories : expenseCategories;

  // LOAD DASHBOARD AND TRANSACTIONS

  const loadDashboard = async () => {
    try {
      setError("");

      const [dashboardResponse, transactionResponse] = await Promise.all([
        api.get("/expenses/dashboard"),
        api.get("/expenses"),
      ]);

      setDashboard(dashboardResponse.data?.data || null);

      const list = transactionResponse.data?.data;
      setTransactions(Array.isArray(list) ? list : []);
    } catch (err) {
      console.error("Expenses loading error:", err);

      setError(
        err.response?.data?.message ||
          "Unable to load expenses. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  // MONTHLY REPORT

  const loadReport = async () => {
    try {
      setReportLoading(true);

      const response = await api.get("/expenses/monthly-report", {
        params: {
          year: selectedYear,
          month: selectedMonth,
        },
      });

      setReport(response.data?.data || null);
    } catch (err) {
      console.error("Monthly report error:", err);

      setError(
        err.response?.data?.message || "Unable to load monthly report."
      );
    } finally {
      setReportLoading(false);
    }
  };

  useEffect(() => {
    loadReport();
  }, [selectedMonth, selectedYear]);

  // FILTER TRANSACTIONS

  const filteredTransactions = useMemo(() => {
    return transactions.filter((item) => {
      const matchesType = filter === "all" || item.type === filter;
      const searchText = search.toLowerCase().trim();

      const matchesSearch =
        item.title?.toLowerCase().includes(searchText) ||
        item.category?.toLowerCase().includes(searchText);

      return matchesType && matchesSearch;
    });
  }, [transactions, filter, search]);

  const displayedTransactions = showAll
    ? filteredTransactions
    : filteredTransactions.slice(0, 8);

  // OPEN ADD MODAL

  const openAddModal = (type = "expense") => {
    setEditingId(null);

    setForm({
      ...initialForm,
      type,
      category: type === "income" ? "allowance" : "food",
      date: getToday(),
    });

    setError("");
    setModalOpen(true);
  };

  // OPEN EDIT MODAL

  const openEditModal = (item) => {
    setEditingId(item._id);

    setForm({
      type: item.type,
      title: item.title,
      amount: String(item.amount),
      category: item.category,
      description: item.description || "",
      date: new Date(item.date).toISOString().slice(0, 10),
      paymentMethod: item.paymentMethod || "cash",
    });

    setError("");
    setModalOpen(true);
  };

  // FORM INPUT

  const handleChange = (e) => {
    const { name, value } = e.target;

    if (name === "type") {
      setForm((prev) => ({
        ...prev,
        type: value,
        category: value === "income" ? "allowance" : "food",
      }));

      return;
    }

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // CREATE / UPDATE

  const handleSubmit = async (e) => {
    e.preventDefault();

    const amount = Number(form.amount);

    if (!form.title.trim()) {
      setError("Please enter a transaction title.");
      return;
    }

    if (!Number.isFinite(amount) || amount <= 0) {
      setError("Please enter a valid amount.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      const payload = {
        ...form,
        title: form.title.trim(),
        amount,
        date: new Date(`${form.date}T00:00:00`).toISOString(),
        currency: "NPR",
      };

      if (editingId) {
        await api.patch(`/expenses/${editingId}`, payload);
        setSuccess("Transaction updated successfully.");
      } else {
        await api.post("/expenses", payload);
        setSuccess("Transaction added successfully.");
      }

      setModalOpen(false);
      setEditingId(null);
      setForm(initialForm);

      await loadDashboard();
      await loadReport();
    } catch (err) {
      console.error("Transaction save error:", err);

      setError(
        err.response?.data?.message || "Unable to save transaction."
      );
    } finally {
      setSaving(false);
    }
  };

  // DELETE TRANSACTION

  const handleDelete = async () => {
    if (!deleteTarget) return;

    try {
      setSaving(true);

      await api.delete(`/expenses/${deleteTarget}`);

      setDeleteTarget(null);
      setSuccess("Transaction deleted successfully.");

      await loadDashboard();
      await loadReport();
    } catch (err) {
      console.error("Delete transaction error:", err);

      setError(
        err.response?.data?.message || "Unable to delete transaction."
      );
    } finally {
      setSaving(false);
    }
  };

  // DOWNLOAD PDF

  const downloadPDF = async () => {
    try {
      setExporting(true);
      setError("");

      const response = await api.get("/expenses/export/pdf", {
        params: {
          year: selectedYear,
          month: selectedMonth,
        },
        responseType: "blob",
      });

      const blob = new Blob([response.data], {
        type: "application/pdf",
      });

      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = `edunexa-expenses-${selectedYear}-${selectedMonth}.pdf`;

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(url);

      setSuccess("PDF report downloaded.");
    } catch (err) {
      console.error("PDF export error:", err);
      setError("Unable to download PDF report.");
    } finally {
      setExporting(false);
    }
  };

  // CHART DATA

  const categoryBreakdown = (report?.categoryBreakdown || [])
    .filter((item) => Number(item.total) > 0)
    .map((item) => ({
      ...item,
      total: Number(item.total),
      label:
        [...incomeCategories, ...expenseCategories].find(
          (category) => category.value === item.category
        )?.label || item.category,
    }));

  const monthlyChartData = [
    {
      name: "Selected Month",
      income: Number(report?.income) || 0,
      expenses: Number(report?.expenses) || 0,
    },
  ];

  const totalCategoryExpenses = categoryBreakdown.reduce(
    (total, item) => total + item.total,
    0
  );

  const getCategoryLabel = (category) => {
    const allCategories = [...incomeCategories, ...expenseCategories];

    return (
      allCategories.find((item) => item.value === category)?.label ||
      category
    );
  };

  // SUCCESS MESSAGE

  useEffect(() => {
    if (!success) return;

    const timer = setTimeout(() => setSuccess(""), 3000);
    return () => clearTimeout(timer);
  }, [success]);

  // LOADING

  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <LoaderCircle
          size={30}
          className="animate-spin text-primary"
        />
      </div>
    );
  }

  const totalIncome = dashboard?.totalIncome || 0;
  const totalExpenses = dashboard?.totalExpenses || 0;
  const balance = dashboard?.balance || 0;

  const monthLabel = new Date(
    Number(selectedYear),
    Number(selectedMonth) - 1
  ).toLocaleString("en-US", { month: "long" });

  return (
    <div className="w-full min-w-0 space-y-5 pb-8 sm:space-y-6">

      {/* PAGE HEADER */}

      <div className="flex min-w-0 flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs text-text-secondary">
            <Wallet size={14} />
            <span>Finance</span>
            <span>/</span>
            <span className="text-primary">Expenses</span>
          </div>

          <h1 className="mt-2 text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">
            Expenses
          </h1>

          <p className="mt-1 text-sm text-text-secondary">
            Track your income, expenses and financial activity.
          </p>
        </div>

        <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto">
          <button
            onClick={() => openAddModal("income")}
            className="flex items-center justify-center gap-2 rounded-xl border border-success/20 bg-success-light px-3 py-2.5 text-sm font-semibold text-success transition hover:brightness-95 sm:px-4"
          >
            <TrendingUp size={17} />
            Add Income
          </button>

          <button
            onClick={() => openAddModal("expense")}
            className="flex items-center justify-center gap-2 rounded-xl bg-primary px-3 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-primary-hover sm:px-4"
          >
            <Plus size={18} />
            Add Expense
          </button>
        </div>
      </div>

      {/* ALERTS */}

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-danger/20 bg-danger-light p-3 text-sm text-danger">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          <span className="min-w-0 flex-1 break-words">{error}</span>

          <button
            onClick={() => setError("")}
            className="shrink-0 rounded-md p-1 hover:bg-danger/10"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {success && (
        <div className="flex items-center gap-2 rounded-xl border border-success/20 bg-success-light p-3 text-sm text-success">
          <CheckCircle2 size={18} className="shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {/* SUMMARY CARDS */}

      <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard
          title="Total Income"
          amount={totalIncome}
          icon={TrendingUp}
          color="bg-success-light text-success"
          subtitle="All recorded income"
        />

        <StatCard
          title="Total Expenses"
          amount={totalExpenses}
          icon={TrendingDown}
          color="bg-danger-light text-danger"
          subtitle="All recorded expenses"
        />

        <StatCard
          title="Available Balance"
          amount={balance}
          icon={Wallet}
          color="bg-primary-light text-primary"
          subtitle="Income minus expenses"
        />
      </div>

      {/* MONTHLY REPORT + CATEGORY BREAKDOWN */}

      <div className="grid min-w-0 grid-cols-1 gap-4 xl:grid-cols-3">

        {/* MONTHLY OVERVIEW */}

        <section className={`${cardClass} min-w-0 p-4 sm:p-5 xl:col-span-2`}>
          <SectionHeader
            title="Monthly Overview"
            subtitle="Your financial summary for the selected month."
          >
            <div className="grid grid-cols-2 gap-2">
              <div className="relative">
                <CalendarDays
                  size={14}
                  className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-text-secondary"
                />

                <select
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                  className="w-full appearance-none rounded-lg border border-border bg-page py-2 pl-8 pr-7 text-xs font-medium text-text-primary outline-none focus:border-primary"
                >
                  {Array.from({ length: 12 }, (_, index) => (
                    <option key={index + 1} value={index + 1}>
                      {new Date(2000, index).toLocaleString("en-US", {
                        month: "short",
                      })}
                    </option>
                  ))}
                </select>

                <ChevronDown
                  size={13}
                  className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-text-secondary"
                />
              </div>

              <div className="relative">
                <select
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(e.target.value)}
                  className="w-full appearance-none rounded-lg border border-border bg-page px-3 py-2 pr-7 text-xs font-medium text-text-primary outline-none focus:border-primary"
                >
                  {Array.from(
                    { length: 5 },
                    (_, index) => new Date().getFullYear() - 2 + index
                  ).map((year) => (
                    <option key={year} value={year}>
                      {year}
                    </option>
                  ))}
                </select>

                <ChevronDown
                  size={13}
                  className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-text-secondary"
                />
              </div>
            </div>
          </SectionHeader>

          {reportLoading ? (
            <div className="flex h-64 items-center justify-center">
              <LoaderCircle className="animate-spin text-primary" size={25} />
            </div>
          ) : (
            <div className="mt-6 space-y-5">
              <div>
                <div className="mb-2 flex items-center justify-between gap-3 text-sm">
                  <span className="flex items-center gap-2 text-text-secondary">
                    <span className="h-2.5 w-2.5 rounded-full bg-success" />
                    Income
                  </span>

                  <span className="font-semibold text-text-primary">
                    NPR {formatMoney(report?.income)}
                  </span>
                </div>

                <div className="h-3 overflow-hidden rounded-full bg-page">
                  <div
                    className="h-full rounded-full bg-success transition-all duration-500"
                    style={{
                      width: `${
                        Number(report?.income || 0) +
                          Number(report?.expenses || 0) >
                        0
                          ? (Number(report?.income || 0) /
                              (Number(report?.income || 0) +
                                Number(report?.expenses || 0))) *
                            100
                          : 0
                      }%`,
                    }}
                  />
                </div>
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between gap-3 text-sm">
                  <span className="flex items-center gap-2 text-text-secondary">
                    <span className="h-2.5 w-2.5 rounded-full bg-danger" />
                    Expenses
                  </span>

                  <span className="font-semibold text-text-primary">
                    NPR {formatMoney(report?.expenses)}
                  </span>
                </div>

                <div className="h-3 overflow-hidden rounded-full bg-page">
                  <div
                    className="h-full rounded-full bg-danger transition-all duration-500"
                    style={{
                      width: `${
                        Number(report?.income || 0) +
                          Number(report?.expenses || 0) >
                        0
                          ? (Number(report?.expenses || 0) /
                              (Number(report?.income || 0) +
                                Number(report?.expenses || 0))) *
                            100
                          : 0
                      }%`,
                    }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 border-t border-border pt-4 sm:grid-cols-3">
                <div className="rounded-xl bg-success-light p-3">
                  <p className="text-xs text-success">Monthly Income</p>
                  <p className="mt-1 break-words text-base font-bold text-success">
                    NPR {formatMoney(report?.income)}
                  </p>
                </div>

                <div className="rounded-xl bg-danger-light p-3">
                  <p className="text-xs text-danger">Monthly Expenses</p>
                  <p className="mt-1 break-words text-base font-bold text-danger">
                    NPR {formatMoney(report?.expenses)}
                  </p>
                </div>

                <div className="rounded-xl bg-primary-light p-3">
                  <p className="text-xs text-primary">Monthly Balance</p>
                  <p className="mt-1 break-words text-base font-bold text-primary">
                    NPR {formatMoney(report?.balance)}
                  </p>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* CATEGORY BREAKDOWN */}

        <section className={`${cardClass} min-w-0 p-4 sm:p-5`}>
          <SectionHeader
            title="Category Breakdown"
            subtitle={`${monthLabel} ${selectedYear}`}
          />

          {reportLoading ? (
            <div className="flex h-64 items-center justify-center">
              <LoaderCircle className="animate-spin text-primary" size={25} />
            </div>
          ) : categoryBreakdown.length === 0 ? (
            <div className="flex h-64 flex-col items-center justify-center text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-light text-primary">
                <Receipt size={23} />
              </div>

              <p className="mt-3 text-sm font-semibold text-text-primary">
                No categories yet
              </p>

              <p className="mt-1 max-w-[220px] text-xs text-text-secondary">
                Add expenses to see your spending distribution.
              </p>
            </div>
          ) : (
            <>
              <div className="relative mt-2 h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryBreakdown}
                      dataKey="total"
                      nameKey="label"
                      cx="50%"
                      cy="50%"
                      innerRadius={57}
                      outerRadius={83}
                      paddingAngle={3}
                      stroke="none"
                    >
                      {categoryBreakdown.map((item, index) => (
                        <Cell
                          key={item.category}
                          fill={chartColors[index % chartColors.length]}
                        />
                      ))}
                    </Pie>

                    <Tooltip
                      formatter={(value) => [
                        `NPR ${formatMoney(value)}`,
                        "Expense",
                      ]}
                      contentStyle={{
                        borderRadius: "12px",
                        border: "1px solid var(--color-border, #e2e8f0)",
                        fontSize: "12px",
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>

                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-[10px] text-text-secondary">
                    Total Spent
                  </span>

                  <span className="mt-1 text-lg font-bold text-text-primary">
                    {formatMoney(totalCategoryExpenses)}
                  </span>

                  <span className="text-[10px] text-text-secondary">NPR</span>
                </div>
              </div>

              <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-1">
                {categoryBreakdown.map((item, index) => {
                  const percentage =
                    totalCategoryExpenses > 0
                      ? (item.total / totalCategoryExpenses) * 100
                      : 0;

                  return (
                    <div
                      key={item.category}
                      className="flex min-w-0 items-center justify-between gap-2"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{
                            backgroundColor:
                              chartColors[index % chartColors.length],
                          }}
                        />

                        <span className="truncate text-xs text-text-secondary">
                          {item.label}
                        </span>
                      </div>

                      <div className="shrink-0 text-right">
                        <span className="text-xs font-semibold text-text-primary">
                          {formatMoney(item.total)}
                        </span>

                        <span className="ml-1.5 text-[10px] text-text-secondary">
                          {percentage.toFixed(1)}%
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </section>
      </div>

      {/* INCOME VS EXPENSES CHART */}

      <section className={`${cardClass} min-w-0 p-4 sm:p-5`}>
        <SectionHeader
          title="Income vs Expenses"
          subtitle={`Financial comparison for ${monthLabel} ${selectedYear}.`}
        >
          <div className="flex flex-wrap items-center gap-3">
            <span className="flex items-center gap-1.5 text-xs text-text-secondary">
              <span className="h-2.5 w-2.5 rounded-full bg-success" />
              Income
            </span>

            <span className="flex items-center gap-1.5 text-xs text-text-secondary">
              <span className="h-2.5 w-2.5 rounded-full bg-danger" />
              Expenses
            </span>
          </div>
        </SectionHeader>

        {reportLoading ? (
          <div className="flex h-64 items-center justify-center">
            <LoaderCircle className="animate-spin text-primary" size={25} />
          </div>
        ) : (
          <div className="mt-5 h-60 w-full min-w-0 sm:h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={monthlyChartData}
                margin={{
                  top: 10,
                  right: 5,
                  left: -15,
                  bottom: 5,
                }}
                barGap={18}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#94A3B8"
                  opacity={0.2}
                />

                <XAxis
                  dataKey="name"
                  tick={{ fill: "#94A3B8", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />

                <YAxis
                  width={55}
                  tick={{ fill: "#94A3B8", fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(value) =>
                    value >= 1000
                      ? `${(value / 1000).toFixed(1)}k`
                      : value
                  }
                />

                <Tooltip
                  formatter={(value) => [`NPR ${formatMoney(value)}`]}
                  contentStyle={{
                    borderRadius: "12px",
                    border: "1px solid #e2e8f0",
                    fontSize: "12px",
                  }}
                />

                <Bar
                  dataKey="income"
                  name="Income"
                  fill="#16A34A"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={65}
                />

                <Bar
                  dataKey="expenses"
                  name="Expenses"
                  fill="#DC2626"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={65}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      {/* TRANSACTIONS */}

      <section className={`${cardClass} min-w-0 overflow-hidden`}>
        <div className="flex flex-col justify-between gap-3 border-b border-border p-4 sm:flex-row sm:items-center sm:p-5">
          <div>
            <h2 className="font-bold text-text-primary">Recent Transactions</h2>
            <p className="mt-1 text-xs text-text-secondary">
              View and manage your income and expenses.
            </p>
          </div>

          <button
            onClick={loadDashboard}
            className="inline-flex items-center justify-center gap-2 self-start rounded-lg border border-border px-3 py-2 text-xs font-semibold text-text-secondary transition hover:bg-page sm:self-auto"
          >
            <RefreshCw size={14} />
            Refresh
          </button>
        </div>

        {/* FILTERS */}

        <div className="flex min-w-0 flex-col gap-3 border-b border-border p-4 sm:flex-row">
          <div className="relative min-w-0 flex-1">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary"
            />

            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search transactions..."
              className={`${inputClass} bg-page py-2.5 pl-9`}
            />
          </div>

          <div className="grid grid-cols-3 gap-1 rounded-xl bg-page p-1 sm:flex">
            {["all", "income", "expense"].map((item) => (
              <button
                key={item}
                onClick={() => setFilter(item)}
                className={`rounded-lg px-3 py-2 text-xs font-semibold capitalize transition sm:px-4 ${
                  filter === item
                    ? "bg-primary text-white shadow-sm"
                    : "text-text-secondary hover:bg-surface hover:text-text-primary"
                }`}
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        {/* DESKTOP TABLE */}

        <div className="hidden min-w-0 overflow-x-auto md:block">
          <table className="w-full min-w-[680px] text-left">
            <thead>
              <tr className="border-b border-border bg-page/70">
                <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-wider text-text-secondary">
                  Description
                </th>

                <th className="px-4 py-3 text-[10px] font-bold uppercase tracking-wider text-text-secondary">
                  Category
                </th>

                <th className="px-4 py-3 text-[10px] font-bold uppercase tracking-wider text-text-secondary">
                  Amount
                </th>

                <th className="px-4 py-3 text-[10px] font-bold uppercase tracking-wider text-text-secondary">
                  Payment
                </th>

                <th className="px-4 py-3 text-[10px] font-bold uppercase tracking-wider text-text-secondary">
                  Date
                </th>

                <th className="px-4 py-3 text-right text-[10px] font-bold uppercase tracking-wider text-text-secondary">
                  Actions
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-border">
              {displayedTransactions.map((item) => {
                const isIncome = item.type === "income";
                const Icon = categoryIcons[item.category] || Wallet;

                return (
                  <tr
                    key={item._id}
                    className="transition hover:bg-page/70"
                  >
                    <td className="px-5 py-3.5">
                      <div className="flex min-w-0 items-center gap-3">
                        <div
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                            isIncome
                              ? "bg-success-light text-success"
                              : "bg-primary-light text-primary"
                          }`}
                        >
                          <Icon size={16} />
                        </div>

                        <div className="min-w-0">
                          <p className="max-w-[220px] truncate text-sm font-semibold text-text-primary">
                            {item.title}
                          </p>

                          <p className="mt-0.5 text-[10px] capitalize text-text-secondary">
                            {item.type}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-3.5 text-xs text-text-secondary">
                      {getCategoryLabel(item.category)}
                    </td>

                    <td className="px-4 py-3.5">
                      <span
                        className={`whitespace-nowrap text-sm font-bold ${
                          isIncome ? "text-success" : "text-danger"
                        }`}
                      >
                        {isIncome ? "+" : "-"} NPR {formatMoney(item.amount)}
                      </span>
                    </td>

                    <td className="px-4 py-3.5 text-xs capitalize text-text-secondary">
                      {item.paymentMethod?.replace("-", " ") || "Cash"}
                    </td>

                    <td className="whitespace-nowrap px-4 py-3.5 text-xs text-text-secondary">
                      {formatDate(item.date)}
                    </td>

                    <td className="px-4 py-3.5">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => openEditModal(item)}
                          title="Edit transaction"
                          className="rounded-lg p-2 text-text-secondary transition hover:bg-primary-light hover:text-primary"
                        >
                          <Pencil size={15} />
                        </button>

                        <button
                          onClick={() => setDeleteTarget(item._id)}
                          title="Delete transaction"
                          className="rounded-lg p-2 text-text-secondary transition hover:bg-danger-light hover:text-danger"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {displayedTransactions.length === 0 && (
            <div className="px-4 py-14 text-center">
              <Receipt size={34} className="mx-auto text-text-secondary/40" />

              <h3 className="mt-3 font-semibold text-text-primary">
                No transactions found
              </h3>

              <p className="mt-1 text-xs text-text-secondary">
                Add a transaction or change your search filter.
              </p>
            </div>
          )}
        </div>

        {/* MOBILE TRANSACTION CARDS */}

        <div className="divide-y divide-border md:hidden">
          {displayedTransactions.map((item) => {
            const isIncome = item.type === "income";
            const Icon = categoryIcons[item.category] || Wallet;

            return (
              <div key={item._id} className="flex min-w-0 items-center gap-3 p-4">
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                    isIncome
                      ? "bg-success-light text-success"
                      : "bg-primary-light text-primary"
                  }`}
                >
                  <Icon size={17} />
                </div>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-text-primary">
                    {item.title}
                  </p>

                  <p className="mt-1 truncate text-[11px] text-text-secondary">
                    {getCategoryLabel(item.category)} · {formatDate(item.date)}
                  </p>

                  <p className="mt-1 text-[10px] capitalize text-text-secondary">
                    {item.paymentMethod?.replace("-", " ") || "Cash"}
                  </p>
                </div>

                <div className="flex shrink-0 flex-col items-end gap-2">
                  <span
                    className={`whitespace-nowrap text-xs font-bold ${
                      isIncome ? "text-success" : "text-danger"
                    }`}
                  >
                    {isIncome ? "+" : "-"} NPR {formatMoney(item.amount)}
                  </span>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => openEditModal(item)}
                      title="Edit transaction"
                      className="rounded-lg p-1.5 text-text-secondary hover:bg-primary-light hover:text-primary"
                    >
                      <Pencil size={14} />
                    </button>

                    <button
                      onClick={() => setDeleteTarget(item._id)}
                      title="Delete transaction"
                      className="rounded-lg p-1.5 text-text-secondary hover:bg-danger-light hover:text-danger"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}

          {displayedTransactions.length === 0 && (
            <div className="px-4 py-14 text-center">
              <Receipt size={34} className="mx-auto text-text-secondary/40" />

              <h3 className="mt-3 font-semibold text-text-primary">
                No transactions found
              </h3>

              <p className="mt-1 text-xs text-text-secondary">
                Add a transaction or change your search filter.
              </p>
            </div>
          )}
        </div>

        {filteredTransactions.length > 8 && (
          <div className="border-t border-border p-4 text-center">
            <button
              onClick={() => setShowAll((prev) => !prev)}
              className="text-xs font-semibold text-primary hover:underline"
            >
              {showAll ? "Show Less" : "View All Transactions"}
            </button>
          </div>
        )}
      </section>

      {/* PDF EXPORT */}

      <section className="flex min-w-0 flex-col justify-between gap-4 rounded-2xl border border-primary/15 bg-primary-light/50 p-4 sm:flex-row sm:items-center sm:p-5">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-surface text-primary shadow-sm">
            <Download size={20} />
          </div>

          <div className="min-w-0">
            <h3 className="text-sm font-bold text-text-primary">
              Download Monthly Report
            </h3>

            <p className="mt-1 text-xs text-text-secondary">
              Export your selected month's financial report as PDF.
            </p>
          </div>
        </div>

        <button
          onClick={downloadPDF}
          disabled={exporting}
          className="flex w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-hover disabled:opacity-50 sm:w-auto"
        >
          {exporting ? (
            <LoaderCircle size={17} className="animate-spin" />
          ) : (
            <Download size={17} />
          )}

          {exporting ? "Downloading..." : "Export PDF"}
        </button>
      </section>

      {/* ADD / EDIT MODAL */}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 backdrop-blur-sm">
          <div className="max-h-[94dvh] w-full max-w-lg overflow-y-auto rounded-2xl border border-border bg-surface shadow-2xl">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-border bg-surface p-4 sm:p-5">
              <div>
                <h2 className="font-bold text-text-primary">
                  {editingId ? "Edit Transaction" : "Add Transaction"}
                </h2>

                <p className="mt-1 text-xs text-text-secondary">
                  Enter your transaction details.
                </p>
              </div>

              <button
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-2 text-text-secondary transition hover:bg-page"
              >
                <X size={19} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 p-4 sm:p-5">
              {/* TYPE */}

              <div>
                <label className="mb-2 block text-xs font-semibold text-text-secondary">
                  Transaction Type
                </label>

                <div className="grid grid-cols-2 gap-2">
                  {["expense", "income"].map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() =>
                        handleChange({
                          target: {
                            name: "type",
                            value: type,
                          },
                        })
                      }
                      className={`rounded-xl border py-3 text-sm font-semibold capitalize transition ${
                        form.type === type
                          ? type === "income"
                            ? "border-success bg-success-light text-success"
                            : "border-danger bg-danger-light text-danger"
                          : "border-border text-text-secondary hover:bg-page"
                      }`}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>

              {/* TITLE */}

              <div>
                <label className="mb-2 block text-xs font-semibold text-text-secondary">
                  Title
                </label>

                <input
                  name="title"
                  value={form.title}
                  onChange={handleChange}
                  maxLength={120}
                  required
                  placeholder="e.g. College lunch"
                  className={inputClass}
                />
              </div>

              {/* AMOUNT */}

              <div>
                <label className="mb-2 block text-xs font-semibold text-text-secondary">
                  Amount (NPR)
                </label>

                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-text-secondary">
                    NPR
                  </span>

                  <input
                    type="number"
                    name="amount"
                    value={form.amount}
                    onChange={handleChange}
                    min="0.01"
                    step="0.01"
                    required
                    placeholder="0.00"
                    className={`${inputClass} pl-14`}
                  />
                </div>
              </div>

              {/* CATEGORY */}

              <div>
                <label className="mb-2 block text-xs font-semibold text-text-secondary">
                  Category
                </label>

                <select
                  name="category"
                  value={form.category}
                  onChange={handleChange}
                  required
                  className={inputClass}
                >
                  {categories.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* DATE */}

              <div>
                <label className="mb-2 block text-xs font-semibold text-text-secondary">
                  Date
                </label>

                <input
                  type="date"
                  name="date"
                  value={form.date}
                  onChange={handleChange}
                  required
                  className={inputClass}
                />
              </div>

              {/* PAYMENT METHOD */}

              <div>
                <label className="mb-2 block text-xs font-semibold text-text-secondary">
                  Payment Method
                </label>

                <select
                  name="paymentMethod"
                  value={form.paymentMethod}
                  onChange={handleChange}
                  className={inputClass}
                >
                  {paymentMethods.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* DESCRIPTION */}

              <div>
                <label className="mb-2 block text-xs font-semibold text-text-secondary">
                  Description (Optional)
                </label>

                <textarea
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  rows={3}
                  maxLength={1000}
                  placeholder="Add a short description..."
                  className={`${inputClass} resize-none`}
                />
              </div>

              {error && (
                <p className="flex items-center gap-2 text-xs text-danger">
                  <AlertCircle size={15} />
                  {error}
                </p>
              )}

              <div className="flex flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="flex-1 rounded-xl border border-border py-3 text-sm font-semibold text-text-secondary transition hover:bg-page"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-primary py-3 text-sm font-semibold text-white transition hover:bg-primary-hover disabled:opacity-50"
                >
                  {saving && (
                    <LoaderCircle size={16} className="animate-spin" />
                  )}

                  {editingId ? "Update Transaction" : "Save Transaction"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION */}

      {deleteTarget && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl border border-border bg-surface p-5 shadow-2xl sm:p-6">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-danger-light text-danger">
              <Trash2 size={22} />
            </div>

            <h3 className="mt-4 text-center font-bold text-text-primary">
              Delete Transaction?
            </h3>

            <p className="mt-2 text-center text-sm leading-6 text-text-secondary">
              This transaction will be permanently deleted. This action cannot
              be undone.
            </p>

            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row">
              <button
                onClick={() => setDeleteTarget(null)}
                disabled={saving}
                className="flex-1 rounded-xl border border-border py-2.5 text-sm font-semibold text-text-secondary transition hover:bg-page"
              >
                Cancel
              </button>

              <button
                onClick={handleDelete}
                disabled={saving}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-danger py-2.5 text-sm font-semibold text-white transition hover:brightness-95 disabled:opacity-50"
              >
                {saving && (
                  <LoaderCircle size={15} className="animate-spin" />
                )}

                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Expenses;
