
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
  "#087E78",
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

function StatCard({ title, amount, icon: Icon, color, subtitle }) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-[#151b24]">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-gray-500">{title}</p>
        <div className={`rounded-xl p-2.5 ${color}`}>
          <Icon size={20} />
        </div>
      </div>

      <h2 className="mt-4 text-2xl font-bold text-gray-900 dark:text-white">
        NPR {formatMoney(amount)}
      </h2>

      <p className="mt-2 text-xs text-gray-400">{subtitle}</p>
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

  // LOAD DASHBOARD

  const loadDashboard = async () => {
    try {
      setError("");

      const [dashboardResponse, transactionResponse] =
        await Promise.all([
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
        err.response?.data?.message ||
          "Unable to load monthly report."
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
      const matchesType =
        filter === "all" || item.type === filter;

      const searchText = search.toLowerCase();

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
        err.response?.data?.message ||
          "Unable to save transaction."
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
        err.response?.data?.message ||
          "Unable to delete transaction."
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
    const allCategories = [
      ...incomeCategories,
      ...expenseCategories,
    ];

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
          className="animate-spin text-[#087E78]"
        />
      </div>
    );
  }

  const totalIncome = dashboard?.totalIncome || 0;
  const totalExpenses = dashboard?.totalExpenses || 0;
  const balance = dashboard?.balance || 0;

  return (
    <div className="space-y-6 pb-10">

      {/* PAGE HEADER */}

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Expenses
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            Track your income, expenses and balance.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => openAddModal("income")}
            className="flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 px-4 py-2.5 text-sm font-semibold text-green-700 transition hover:bg-green-100 dark:border-green-900 dark:bg-green-950/30 dark:text-green-400"
          >
            <TrendingUp size={17} />
            Add Income
          </button>

          <button
            onClick={() => openAddModal("expense")}
            className="flex items-center gap-2 rounded-xl bg-[#087E78] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#066963]"
          >
            <Plus size={18} />
            Add Expense
          </button>
        </div>
      </div>

      {/* ALERTS */}

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-400">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          <span className="flex-1">{error}</span>

          <button onClick={() => setError("")}>
            <X size={16} />
          </button>
        </div>
      )}

      {success && (
        <div className="flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-green-700 dark:border-green-900 dark:bg-green-950/30 dark:text-green-400">
          <CheckCircle2 size={18} />
          {success}
        </div>
      )}

      {/* SUMMARY CARDS */}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard
          title="Total Income"
          amount={totalIncome}
          icon={TrendingUp}
          color="bg-green-100 text-green-600 dark:bg-green-950/50 dark:text-green-400"
          subtitle="All recorded income"
        />

        <StatCard
          title="Total Expenses"
          amount={totalExpenses}
          icon={TrendingDown}
          color="bg-red-100 text-red-600 dark:bg-red-950/50 dark:text-red-400"
          subtitle="All recorded expenses"
        />

        <StatCard
          title="Available Balance"
          amount={balance}
          icon={Wallet}
          color="bg-teal-100 text-[#087E78] dark:bg-teal-950/50 dark:text-teal-400"
          subtitle="Income minus expenses"
        />
      </div>

      {/* MONTHLY OVERVIEW */}

      <div className="grid gap-5 xl:grid-cols-3">

        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm xl:col-span-2 dark:border-gray-800 dark:bg-[#151b24]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-bold text-gray-900 dark:text-white">
                Monthly Overview
              </h2>

              <p className="mt-1 text-xs text-gray-500">
                Your financial summary for the selected month.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="rounded-lg border border-gray-200 bg-white px-2 py-2 text-xs text-gray-700 outline-none focus:border-[#087E78] dark:border-gray-700 dark:bg-[#202630] dark:text-gray-200"
              >
                {Array.from({ length: 12 }, (_, index) => (
                  <option key={index + 1} value={index + 1}>
                    {new Date(2000, index).toLocaleString("en-US", {
                      month: "long",
                    })}
                  </option>
                ))}
              </select>

              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(e.target.value)}
                className="rounded-lg border border-gray-200 bg-white px-2 py-2 text-xs text-gray-700 outline-none focus:border-[#087E78] dark:border-gray-700 dark:bg-[#202630] dark:text-gray-200"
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
            </div>
          </div>

          {reportLoading ? (
            <div className="flex h-48 items-center justify-center">
              <LoaderCircle
                className="animate-spin text-[#087E78]"
                size={24}
              />
            </div>
          ) : (
            <div className="mt-6 space-y-5">
              <div>
                <div className="mb-2 flex justify-between text-sm">
                  <span className="flex items-center gap-2 text-gray-500">
                    <span className="h-2.5 w-2.5 rounded-full bg-green-500" />
                    Income
                  </span>

                  <span className="font-semibold text-gray-900 dark:text-white">
                    NPR {formatMoney(report?.income)}
                  </span>
                </div>

                <div className="h-3 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
                  <div
                    className="h-full rounded-full bg-green-500 transition-all"
                    style={{
                      width: `${
                        (Number(report?.income || 0) +
                          Number(report?.expenses || 0)) > 0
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
                <div className="mb-2 flex justify-between text-sm">
                  <span className="flex items-center gap-2 text-gray-500">
                    <span className="h-2.5 w-2.5 rounded-full bg-red-500" />
                    Expenses
                  </span>

                  <span className="font-semibold text-gray-900 dark:text-white">
                    NPR {formatMoney(report?.expenses)}
                  </span>
                </div>

                <div className="h-3 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
                  <div
                    className="h-full rounded-full bg-red-500 transition-all"
                    style={{
                      width: `${
                        (Number(report?.income || 0) +
                          Number(report?.expenses || 0)) > 0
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

              <div className="grid gap-3 pt-3 sm:grid-cols-3">
                <div className="rounded-xl bg-green-50 p-3 dark:bg-green-950/20">
                  <p className="text-xs text-green-700 dark:text-green-400">
                    Monthly Income
                  </p>

                  <p className="mt-1 font-bold text-green-700 dark:text-green-400">
                    NPR {formatMoney(report?.income)}
                  </p>
                </div>

                <div className="rounded-xl bg-red-50 p-3 dark:bg-red-950/20">
                  <p className="text-xs text-red-700 dark:text-red-400">
                    Monthly Expenses
                  </p>

                  <p className="mt-1 font-bold text-red-700 dark:text-red-400">
                    NPR {formatMoney(report?.expenses)}
                  </p>
                </div>

                <div className="rounded-xl bg-teal-50 p-3 dark:bg-teal-950/20">
                  <p className="text-xs text-teal-700 dark:text-teal-400">
                    Monthly Balance
                  </p>

                  <p className="mt-1 font-bold text-teal-700 dark:text-teal-400">
                    NPR {formatMoney(report?.balance)}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* PIE CHART */}

        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-[#151b24]">
          <div>
            <h2 className="font-bold text-gray-900 dark:text-white">
              Expense Categories
            </h2>

            <p className="mt-1 text-xs text-gray-500">
              Spending distribution for selected month.
            </p>
          </div>

          {reportLoading ? (
            <div className="flex h-64 items-center justify-center">
              <LoaderCircle
                className="animate-spin text-[#087E78]"
                size={24}
              />
            </div>
          ) : categoryBreakdown.length === 0 ? (
            <div className="flex h-64 flex-col items-center justify-center text-center">
              <Receipt size={32} className="text-gray-300" />

              <p className="mt-3 text-sm text-gray-500">
                No expense categories yet.
              </p>

              <p className="mt-1 text-xs text-gray-400">
                Add expenses to see the chart.
              </p>
            </div>
          ) : (
            <>
              <div className="relative mt-3 h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryBreakdown}
                      dataKey="total"
                      nameKey="label"
                      cx="50%"
                      cy="50%"
                      innerRadius={58}
                      outerRadius={88}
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
                        border: "1px solid #e5e7eb",
                        fontSize: "12px",
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>

                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-[10px] text-gray-400">
                    Total Spent
                  </span>

                  <span className="mt-1 text-lg font-bold text-gray-900 dark:text-white">
                    {formatMoney(totalCategoryExpenses)}
                  </span>

                  <span className="text-[10px] text-gray-400">
                    NPR
                  </span>
                </div>
              </div>

              <div className="mt-2 space-y-3">
                {categoryBreakdown.map((item, index) => {
                  const percentage =
                    totalCategoryExpenses > 0
                      ? (item.total / totalCategoryExpenses) * 100
                      : 0;

                  return (
                    <div
                      key={item.category}
                      className="flex items-center justify-between gap-2"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{
                            backgroundColor:
                              chartColors[index % chartColors.length],
                          }}
                        />

                        <span className="truncate text-xs text-gray-600 dark:text-gray-300">
                          {item.label}
                        </span>
                      </div>

                      <div className="shrink-0 text-right">
                        <span className="text-xs font-semibold text-gray-800 dark:text-gray-200">
                          {formatMoney(item.total)}
                        </span>

                        <span className="ml-2 text-[10px] text-gray-400">
                          {percentage.toFixed(1)}%
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>

      {/* BAR CHART */}

      <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-[#151b24]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-bold text-gray-900 dark:text-white">
              Income vs Expenses
            </h2>

            <p className="mt-1 text-xs text-gray-500">
              Financial comparison for the selected month.
            </p>
          </div>

          <div className="flex items-center gap-4 text-xs">
            <span className="flex items-center gap-2 text-gray-500">
              <span className="h-2.5 w-2.5 rounded-full bg-green-500" />
              Income
            </span>

            <span className="flex items-center gap-2 text-gray-500">
              <span className="h-2.5 w-2.5 rounded-full bg-red-500" />
              Expenses
            </span>
          </div>
        </div>

        {reportLoading ? (
          <div className="flex h-64 items-center justify-center">
            <LoaderCircle
              className="animate-spin text-[#087E78]"
              size={24}
            />
          </div>
        ) : (
          <div className="mt-5 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={monthlyChartData}
                margin={{
                  top: 10,
                  right: 10,
                  left: 5,
                  bottom: 5,
                }}
                barGap={18}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#9CA3AF"
                  opacity={0.2}
                />

                <XAxis
                  dataKey="name"
                  tick={{ fill: "#9CA3AF", fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />

                <YAxis
                  tick={{ fill: "#9CA3AF", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(value) =>
                    value >= 1000
                      ? `${(value / 1000).toFixed(1)}k`
                      : value
                  }
                />

                <Tooltip
                  formatter={(value) => [
                    `NPR ${formatMoney(value)}`,
                  ]}
                  contentStyle={{
                    borderRadius: "12px",
                    border: "1px solid #e5e7eb",
                    fontSize: "12px",
                  }}
                />

                <Bar
                  dataKey="income"
                  name="Income"
                  fill="#22C55E"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={65}
                />

                <Bar
                  dataKey="expenses"
                  name="Expenses"
                  fill="#EF4444"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={65}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* TRANSACTIONS */}

      <div className="rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-[#151b24]">
        <div className="flex flex-col justify-between gap-4 border-b border-gray-200 p-5 sm:flex-row sm:items-center dark:border-gray-800">
          <div>
            <h2 className="font-bold text-gray-900 dark:text-white">
              Transactions
            </h2>

            <p className="mt-1 text-xs text-gray-500">
              Manage your income and expenses.
            </p>
          </div>

          <button
            onClick={loadDashboard}
            className="flex items-center justify-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-xs font-medium text-gray-600 transition hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
          >
            <RefreshCw size={14} />
            Refresh
          </button>
        </div>

        {/* FILTERS */}

        <div className="flex flex-col gap-3 border-b border-gray-200 p-4 sm:flex-row dark:border-gray-800">
          <div className="relative flex-1">
            <Search
              size={17}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />

            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search transactions..."
              className="w-full rounded-xl border border-gray-200 bg-gray-50 py-2.5 pl-10 pr-3 text-sm outline-none transition focus:border-[#087E78] dark:border-gray-700 dark:bg-[#10151c] dark:text-white"
            />
          </div>

          <div className="flex gap-2">
            {["all", "income", "expense"].map((item) => (
              <button
                key={item}
                onClick={() => setFilter(item)}
                className={`rounded-lg px-4 py-2 text-xs font-semibold capitalize transition ${
                  filter === item
                    ? "bg-[#087E78] text-white"
                    : "border border-gray-200 text-gray-500 hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-800"
                }`}
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        {/* TRANSACTION LIST */}

        <div className="divide-y divide-gray-100 dark:divide-gray-800">
          {displayedTransactions.length === 0 ? (
            <div className="px-4 py-14 text-center">
              <Receipt
                size={35}
                className="mx-auto text-gray-300"
              />

              <h3 className="mt-3 font-semibold text-gray-800 dark:text-gray-200">
                No transactions found
              </h3>

              <p className="mt-1 text-xs text-gray-400">
                Add a transaction or change your search filter.
              </p>
            </div>
          ) : (
            displayedTransactions.map((item) => {
              const isIncome = item.type === "income";
              const Icon = categoryIcons[item.category] || Wallet;

              return (
                <div
                  key={item._id}
                  className="flex items-center gap-3 px-4 py-4 transition hover:bg-gray-50 sm:px-5 dark:hover:bg-gray-800/30"
                >
                  <div
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                      isIncome
                        ? "bg-green-50 text-green-600 dark:bg-green-950/30 dark:text-green-400"
                        : "bg-red-50 text-red-600 dark:bg-red-950/30 dark:text-red-400"
                    }`}
                  >
                    <Icon size={19} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-gray-900 dark:text-white">
                      {item.title}
                    </p>

                    <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-gray-400">
                      <span>{getCategoryLabel(item.category)}</span>
                      <span>•</span>
                      <span>{formatDate(item.date)}</span>
                    </div>
                  </div>

                  <div className="shrink-0 text-right">
                    <p
                      className={`flex items-center justify-end gap-1 text-sm font-bold ${
                        isIncome
                          ? "text-green-600 dark:text-green-400"
                          : "text-red-600 dark:text-red-400"
                      }`}
                    >
                      {isIncome ? (
                        <ArrowUpRight size={15} />
                      ) : (
                        <ArrowDownRight size={15} />
                      )}

                      {isIncome ? "+" : "-"} NPR{" "}
                      {formatMoney(item.amount)}
                    </p>

                    <p className="mt-1 text-[10px] capitalize text-gray-400">
                      {item.paymentMethod?.replace("-", " ") || "Cash"}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      onClick={() => openEditModal(item)}
                      title="Edit transaction"
                      className="rounded-lg p-2 text-gray-400 transition hover:bg-teal-50 hover:text-[#087E78] dark:hover:bg-teal-950/30"
                    >
                      <Pencil size={15} />
                    </button>

                    <button
                      onClick={() => setDeleteTarget(item._id)}
                      title="Delete transaction"
                      className="rounded-lg p-2 text-gray-400 transition hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/30"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {filteredTransactions.length > 8 && (
          <div className="border-t border-gray-200 p-4 text-center dark:border-gray-800">
            <button
              onClick={() => setShowAll((prev) => !prev)}
              className="text-xs font-semibold text-[#087E78] hover:underline"
            >
              {showAll ? "Show Less" : "View All Transactions"}
            </button>
          </div>
        )}
      </div>

      {/* PDF EXPORT */}

      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-teal-100 bg-teal-50 p-5 sm:flex-row sm:items-center dark:border-teal-900/50 dark:bg-teal-950/20">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-white p-3 text-[#087E78] dark:bg-gray-800">
            <Download size={21} />
          </div>

          <div>
            <h3 className="text-sm font-bold text-gray-900 dark:text-white">
              Download Monthly Report
            </h3>

            <p className="mt-1 text-xs text-gray-500">
              Export your selected month's financial report as PDF.
            </p>
          </div>
        </div>

        <button
          onClick={downloadPDF}
          disabled={exporting}
          className="flex items-center justify-center gap-2 rounded-xl bg-[#087E78] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#066963] disabled:opacity-50"
        >
          {exporting ? (
            <LoaderCircle size={17} className="animate-spin" />
          ) : (
            <Download size={17} />
          )}

          {exporting ? "Downloading..." : "Export PDF"}
        </button>
      </div>

      {/* ADD / EDIT MODAL */}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-gray-800 dark:bg-[#151b24]">
            <div className="flex items-center justify-between border-b border-gray-200 p-5 dark:border-gray-800">
              <div>
                <h2 className="font-bold text-gray-900 dark:text-white">
                  {editingId ? "Edit Transaction" : "Add Transaction"}
                </h2>

                <p className="mt-1 text-xs text-gray-500">
                  Enter your transaction details.
                </p>
              </div>

              <button
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"
              >
                <X size={19} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 p-5">

              {/* TYPE */}

              <div>
                <label className="mb-2 block text-xs font-semibold text-gray-600 dark:text-gray-300">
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
                            ? "border-green-500 bg-green-50 text-green-700 dark:bg-green-950/30 dark:text-green-400"
                            : "border-red-500 bg-red-50 text-red-700 dark:bg-red-950/30 dark:text-red-400"
                          : "border-gray-200 text-gray-500 dark:border-gray-700"
                      }`}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>

              {/* TITLE */}

              <div>
                <label className="mb-2 block text-xs font-semibold text-gray-600 dark:text-gray-300">
                  Title
                </label>

                <input
                  name="title"
                  value={form.title}
                  onChange={handleChange}
                  maxLength={120}
                  required
                  placeholder="e.g. College lunch"
                  className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none focus:border-[#087E78] dark:border-gray-700 dark:bg-[#10151c] dark:text-white"
                />
              </div>

              {/* AMOUNT */}

              <div>
                <label className="mb-2 block text-xs font-semibold text-gray-600 dark:text-gray-300">
                  Amount (NPR)
                </label>

                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm font-semibold text-gray-400">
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
                    className="w-full rounded-xl border border-gray-200 bg-gray-50 py-3 pl-16 pr-4 text-sm outline-none focus:border-[#087E78] dark:border-gray-700 dark:bg-[#10151c] dark:text-white"
                  />
                </div>
              </div>

              {/* CATEGORY */}

              <div>
                <label className="mb-2 block text-xs font-semibold text-gray-600 dark:text-gray-300">
                  Category
                </label>

                <select
                  name="category"
                  value={form.category}
                  onChange={handleChange}
                  required
                  className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none focus:border-[#087E78] dark:border-gray-700 dark:bg-[#10151c] dark:text-white"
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
                <label className="mb-2 block text-xs font-semibold text-gray-600 dark:text-gray-300">
                  Date
                </label>

                <input
                  type="date"
                  name="date"
                  value={form.date}
                  onChange={handleChange}
                  required
                  className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none focus:border-[#087E78] dark:border-gray-700 dark:bg-[#10151c] dark:text-white"
                />
              </div>

              {/* PAYMENT METHOD */}

              <div>
                <label className="mb-2 block text-xs font-semibold text-gray-600 dark:text-gray-300">
                  Payment Method
                </label>

                <select
                  name="paymentMethod"
                  value={form.paymentMethod}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none focus:border-[#087E78] dark:border-gray-700 dark:bg-[#10151c] dark:text-white"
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
                <label className="mb-2 block text-xs font-semibold text-gray-600 dark:text-gray-300">
                  Description (Optional)
                </label>

                <textarea
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  rows={3}
                  maxLength={1000}
                  placeholder="Add a short description..."
                  className="w-full resize-none rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none focus:border-[#087E78] dark:border-gray-700 dark:bg-[#10151c] dark:text-white"
                />
              </div>

              {error && (
                <p className="flex items-center gap-2 text-xs text-red-500">
                  <AlertCircle size={15} />
                  {error}
                </p>
              )}

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="flex-1 rounded-xl border border-gray-200 py-3 text-sm font-semibold text-gray-600 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#087E78] py-3 text-sm font-semibold text-white hover:bg-[#066963] disabled:opacity-50"
                >
                  {saving && (
                    <LoaderCircle
                      size={16}
                      className="animate-spin"
                    />
                  )}

                  {editingId ? "Update" : "Save Transaction"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION */}

      {deleteTarget && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl border border-gray-200 bg-white p-6 shadow-2xl dark:border-gray-800 dark:bg-[#151b24]">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600 dark:bg-red-950/30">
              <Trash2 size={22} />
            </div>

            <h3 className="mt-4 text-center font-bold text-gray-900 dark:text-white">
              Delete Transaction?
            </h3>

            <p className="mt-2 text-center text-sm leading-6 text-gray-500">
              This transaction will be permanently deleted. This action
              cannot be undone.
            </p>

            <div className="mt-6 flex gap-3">
              <button
                onClick={() => setDeleteTarget(null)}
                disabled={saving}
                className="flex-1 rounded-xl border border-gray-200 py-2.5 text-sm font-semibold text-gray-600 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
              >
                Cancel
              </button>

              <button
                onClick={handleDelete}
                disabled={saving}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-red-600 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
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
