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
  Sparkles,
  Lightbulb,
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
  "#0D9488",
  "#14B8A6",
  "#2DD4BF",
  "#0F766E",
  "#5EEAD4",
  "#115E59",
  "#99F6E4",
  "#0D9488",
  "#64748B",
];

const navItems = [
  { id: "overview", label: "Overview" },
  { id: "analytics", label: "Analytics" },
  { id: "transactions", label: "Transactions" },
  { id: "reports", label: "Reports" },
];

const weekdayLabels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const formatMoney = (amount = 0) =>
  new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 2,
  }).format(Number(amount) || 0);

const formatCompact = (amount = 0) =>
  new Intl.NumberFormat("en-IN", {
    notation: "compact",
    maximumFractionDigits: 1,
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
  "min-w-0 rounded-2xl border border-border/60 bg-surface shadow-sm";

const inputClass =
  "w-full min-w-0 rounded-xl border border-border bg-page px-3.5 py-2.5 text-sm text-text-primary outline-none transition placeholder:text-text-secondary focus:border-primary focus:ring-2 focus:ring-primary/10";

const pillSelectClass =
  "w-full appearance-none rounded-full border border-border/60 bg-surface py-2.5 pl-9 pr-8 text-xs font-semibold text-text-primary shadow-sm outline-none transition focus:border-primary";

function HatchBar({ percent, color, tint }) {
  const width = Math.min(100, Math.max(0, Number(percent) || 0));

  return (
    <div className="h-2.5 w-full overflow-hidden rounded-full bg-page">
      <div
        className="h-full rounded-full transition-all duration-500"
        style={{
          width: `${width}%`,
          backgroundColor: tint,
          backgroundImage: `repeating-linear-gradient(135deg, ${color} 0px, ${color} 2px, transparent 2px, transparent 5px)`,
        }}
      />
    </div>
  );
}

function CardTitle({ title, subtitle, right }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <h2 className="text-lg font-semibold tracking-tight text-text-primary">
          {title}
        </h2>
        {subtitle && (
          <p className="mt-0.5 text-xs text-text-secondary">{subtitle}</p>
        )}
      </div>
      {right}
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

  const [activeNav, setActiveNav] = useState("overview");
  const [activeBar, setActiveBar] = useState(1);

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

  // TRANSACTIONS OF THE SELECTED MONTH

  const monthTransactions = useMemo(() => {
    return transactions.filter((item) => {
      const date = new Date(item.date);

      return (
        date.getFullYear() === Number(selectedYear) &&
        date.getMonth() + 1 === Number(selectedMonth)
      );
    });
  }, [transactions, selectedMonth, selectedYear]);

  const previousMonthCount = useMemo(() => {
    const previous = new Date(
      Number(selectedYear),
      Number(selectedMonth) - 2,
      1
    );

    return transactions.filter((item) => {
      const date = new Date(item.date);

      return (
        date.getFullYear() === previous.getFullYear() &&
        date.getMonth() === previous.getMonth()
      );
    }).length;
  }, [transactions, selectedMonth, selectedYear]);

  const dailySpending = useMemo(() => {
    const daysInMonth = new Date(
      Number(selectedYear),
      Number(selectedMonth),
      0
    ).getDate();

    const data = Array.from({ length: daysInMonth }, (_, index) => ({
      day: index + 1,
      total: 0,
    }));

    monthTransactions.forEach((item) => {
      if (item.type !== "expense") return;

      const index = new Date(item.date).getDate() - 1;

      if (data[index]) {
        data[index].total += Number(item.amount) || 0;
      }
    });

    return data;
  }, [monthTransactions, selectedMonth, selectedYear]);

  const weekdayCounts = useMemo(() => {
    const counts = [0, 0, 0, 0, 0, 0, 0];

    monthTransactions.forEach((item) => {
      const index = (new Date(item.date).getDay() + 6) % 7;
      counts[index] += 1;
    });

    return counts;
  }, [monthTransactions]);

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

  const scrollToSection = (id) => {
    setActiveNav(id);

    document.getElementById(id)?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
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
        <LoaderCircle size={30} className="animate-spin text-primary" />
      </div>
    );
  }

  const totalIncome = Number(dashboard?.totalIncome) || 0;
  const totalExpenses = Number(dashboard?.totalExpenses) || 0;
  const balance = Number(dashboard?.balance) || 0;

  const monthLabel = new Date(
    Number(selectedYear),
    Number(selectedMonth) - 1
  ).toLocaleString("en-US", { month: "long" });

  const monthShort = new Date(
    Number(selectedYear),
    Number(selectedMonth) - 1
  ).toLocaleString("en-US", { month: "short" });

  const monthIncome = Number(report?.income) || 0;
  const monthExpenses = Number(report?.expenses) || 0;
  const monthBalance = Number(report?.balance) || 0;

  const overviewData = [
    { name: "Income", value: monthIncome },
    { name: "Expenses", value: monthExpenses },
    { name: "Balance", value: monthBalance },
  ];

  const maxTotal = Math.max(totalIncome, totalExpenses, Math.abs(balance), 1);

  const peakDay = dailySpending.reduce(
    (best, item) => (item.total > (best?.total || 0) ? item : best),
    null
  );

  const monthCount = monthTransactions.length;
  const countDelta = monthCount - previousMonthCount;
  const maxWeekdayCount = Math.max(...weekdayCounts);
  const peakWeekdayIndex =
    maxWeekdayCount > 0 ? weekdayCounts.indexOf(maxWeekdayCount) : -1;
  const dotRows = 6;

  const savingsRate =
    monthIncome > 0
      ? Math.round(((monthIncome - monthExpenses) / monthIncome) * 100)
      : null;

  const topCategory = [...categoryBreakdown].sort(
    (a, b) => b.total - a.total
  )[0];

  let insightText = "Add some transactions to unlock spending insights.";

  if (monthExpenses > 0) {
    const parts = [];

    if (monthIncome > 0) {
      parts.push(
        `You spent ${Math.round(
          (monthExpenses / monthIncome) * 100
        )}% of your income in ${monthLabel}.`
      );
    } else {
      parts.push(
        `You spent NPR ${formatMoney(monthExpenses)} in ${monthLabel}.`
      );
    }

    if (topCategory && totalCategoryExpenses > 0) {
      parts.push(
        `${topCategory.label} is your biggest category at ${Math.round(
          (topCategory.total / totalCategoryExpenses) * 100
        )}%.`
      );
    }

    insightText = parts.join(" ");
  }

  const pillTooltip = (renderText) => ({ active, payload }) => {
    if (!active || !payload?.length) return null;

    return (
      <div className="rounded-full border border-border/60 bg-surface px-3 py-1.5 text-[11px] font-medium text-text-primary shadow-lg">
        {renderText(payload[0].payload)}
      </div>
    );
  };

  return (
    <div className="w-full min-w-0 space-y-4 pb-6 sm:space-y-5">
      {/* PAGE HEADER */}

      <div className="min-w-0 space-y-4">
        <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 text-xs text-text-secondary">
            <Wallet size={14} />
            <span>Finance</span>
            <span>/</span>
            <span className="text-primary">Expenses</span>
          </div>

          <nav className="-mx-1 flex min-w-0 gap-1 overflow-x-auto px-1 pb-1 sm:pb-0">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => scrollToSection(item.id)}
                className={`shrink-0 rounded-full px-4 py-2 text-xs font-semibold transition ${
                  activeNav === item.id
                    ? "bg-primary text-white shadow-sm"
                    : "text-text-secondary hover:bg-surface hover:text-primary"
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>
        </div>

        <div className="flex min-w-0 flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
          <div className="flex min-w-0 items-center gap-3">
            <h1 className="text-3xl font-semibold tracking-tight text-text-primary sm:text-4xl">
              Expenses
            </h1>

            <button
              onClick={loadDashboard}
              title="Refresh"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border/60 bg-surface text-text-secondary shadow-sm transition hover:text-primary"
            >
              <RefreshCw size={15} />
            </button>
          </div>

          <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            <div className="grid grid-cols-2 gap-2">
              <div className="relative">
                <CalendarDays
                  size={14}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-text-secondary"
                />

                <select
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                  className={pillSelectClass}
                >
                  {Array.from({ length: 12 }, (_, index) => (
                    <option key={index + 1} value={index + 1}>
                      {new Date(2000, index).toLocaleString("en-US", {
                        month: "long",
                      })}
                    </option>
                  ))}
                </select>

                <ChevronDown
                  size={13}
                  className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-text-secondary"
                />
              </div>

              <div className="relative">
                <CalendarDays
                  size={14}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-text-secondary"
                />

                <select
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(e.target.value)}
                  className={pillSelectClass}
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
                  className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-text-secondary"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:flex">
              <button
                onClick={() => openAddModal("income")}
                className="flex items-center justify-center gap-2 rounded-full border border-success/20 bg-success-light px-4 py-2.5 text-sm font-semibold text-success transition hover:brightness-95"
              >
                <TrendingUp size={16} />
                Add Income
              </button>

              <button
                onClick={() => openAddModal("expense")}
                className="flex items-center justify-center gap-2 rounded-full bg-primary px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-primary-hover"
              >
                <Plus size={17} />
                Add Expense
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ALERTS */}

      {error && (
        <div className="flex items-start gap-2 rounded-2xl border border-danger/20 bg-danger-light p-3 text-sm text-danger">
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
        <div className="flex items-center gap-2 rounded-2xl border border-success/20 bg-success-light p-3 text-sm text-success">
          <CheckCircle2 size={18} className="shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {/* MONTHLY OVERVIEW + TOTAL BALANCE */}

      <div
        id="overview"
        className="grid min-w-0 scroll-mt-4 grid-cols-1 gap-4 lg:grid-cols-3"
      >
        <section className={`${cardClass} overflow-hidden lg:col-span-2`}>
          <div className="p-4 pb-3 sm:p-5 sm:pb-3">
            <CardTitle
              title="Monthly Overview"
              subtitle={`Income, expenses and balance for ${monthLabel} ${selectedYear}`}
            />
          </div>

          <div className="grid grid-cols-3 border-t border-border/60">
            {overviewData.map((item, index) => {
              const active = activeBar === index;

              return (
                <button
                  key={item.name}
                  type="button"
                  onClick={() => setActiveBar(index)}
                  onMouseEnter={() => setActiveBar(index)}
                  className={`min-w-0 border-l border-border/60 px-3 py-3 text-left transition first:border-l-0 ${
                    active ? "bg-primary-light/50" : ""
                  }`}
                >
                  <p
                    className={`truncate text-[11px] font-medium ${
                      active ? "text-primary" : "text-text-secondary"
                    }`}
                  >
                    {item.name}
                  </p>

                  <p
                    className={`mt-1 truncate text-xl font-semibold tracking-tight sm:text-2xl ${
                      active ? "text-text-primary" : "text-text-secondary/70"
                    }`}
                  >
                    {formatCompact(item.value)}
                  </p>
                </button>
              );
            })}
          </div>

          {reportLoading ? (
            <div className="flex h-60 items-center justify-center">
              <LoaderCircle className="animate-spin text-primary" size={25} />
            </div>
          ) : (
            <div className="h-56 w-full min-w-0 sm:h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={overviewData}
                  margin={{ top: 10, right: 0, left: 0, bottom: 0 }}
                  barCategoryGap="8%"
                >
                  <defs>
                    <pattern
                      id="hatchBlue"
                      patternUnits="userSpaceOnUse"
                      width="7"
                      height="7"
                      patternTransform="rotate(45)"
                    >
                      <rect width="7" height="7" fill="#CCFBF1" />
                      <rect width="3" height="7" fill="#0F766E" />
                    </pattern>

                    <linearGradient
                      id="solidBlue"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop offset="0%" stopColor="#14B8A6" />
                      <stop offset="100%" stopColor="#087E78" />
                    </linearGradient>
                  </defs>

                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#94A3B8"
                    opacity={0.2}
                  />

                  <XAxis dataKey="name" hide />

                  <YAxis
                    hide
                    domain={[(min) => Math.min(0, min), "auto"]}
                  />

                  <Tooltip
                    cursor={false}
                    content={pillTooltip(
                      (data) => `${data.name}: NPR ${formatMoney(data.value)}`
                    )}
                  />

                  <Bar
                    dataKey="value"
                    radius={[10, 10, 0, 0]}
                    onMouseEnter={(_, index) => setActiveBar(index)}
                  >
                    {overviewData.map((item, index) => (
                      <Cell
                        key={item.name}
                        fill={
                          activeBar === index
                            ? "url(#solidBlue)"
                            : "url(#hatchBlue)"
                        }
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          <div className="px-4 pb-4 sm:px-5 sm:pb-5">
            <div className="rounded-xl border border-primary/15 bg-primary-light/50 p-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-primary">
                <Sparkles size={14} />
                Spending insight
              </div>

              <p className="mt-2 text-sm leading-relaxed text-text-primary">
                {insightText}
              </p>
            </div>
          </div>
        </section>

        {/* TOTAL BALANCE */}

        <section className={`${cardClass} flex flex-col p-4 sm:p-5`}>
          <CardTitle title="Total Balance" subtitle="All recorded activity" />

          <h2
            className={`mt-5 break-words text-3xl font-semibold tracking-tight sm:text-4xl ${
              balance < 0 ? "text-danger" : "text-text-primary"
            }`}
          >
            <span className="mr-1 text-base font-semibold text-text-secondary">
              NPR
            </span>
            {formatMoney(balance)}
          </h2>

          <div className="my-4 h-px bg-border" />

          <div className="space-y-4">
            <div>
              <div className="mb-2 flex items-center justify-between gap-2 text-sm">
                <span className="flex items-center gap-2 text-text-secondary">
                  <TrendingUp size={14} className="text-success" />
                  Total Income
                </span>
                <span className="font-semibold text-text-primary">
                  NPR {formatMoney(totalIncome)}
                </span>
              </div>

              <HatchBar
                percent={(totalIncome / maxTotal) * 100}
                color="#087E78"
                tint="#CCFBF1"
              />
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between gap-2 text-sm">
                <span className="flex items-center gap-2 text-text-secondary">
                  <TrendingDown size={14} className="text-danger" />
                  Total Expenses
                </span>
                <span className="font-semibold text-text-primary">
                  NPR {formatMoney(totalExpenses)}
                </span>
              </div>

              <HatchBar
                percent={(totalExpenses / maxTotal) * 100}
                color="#0F766E"
                tint="#99F6E4"
              />
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between gap-2 text-sm">
                <span className="flex items-center gap-2 text-text-secondary">
                  <Wallet size={14} className="text-primary" />
                  Available Balance
                </span>
                <span className="font-semibold text-text-primary">
                  NPR {formatMoney(balance)}
                </span>
              </div>

              <HatchBar
                percent={(Math.abs(balance) / maxTotal) * 100}
                color="#0D9488"
                tint="#CCFBF1"
              />
            </div>
          </div>
        </section>
      </div>

      {/* ANALYTICS */}

      <div
        id="analytics"
        className="grid min-w-0 scroll-mt-4 grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3"
      >
        {/* CATEGORY BREAKDOWN */}

        <section className={`${cardClass} p-4 sm:p-5`}>
          <CardTitle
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
              <div className="relative mt-3 h-52">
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

              <div className="mt-3 grid grid-cols-1 gap-2.5">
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

        {/* DAILY SPENDING */}

        <section className={`${cardClass} flex flex-col p-4 sm:p-5`}>
          <CardTitle
            title="Daily Spending"
            subtitle={`${monthLabel} ${selectedYear}`}
            right={
              peakDay && peakDay.total > 0 ? (
                <span className="shrink-0 rounded-full border border-border/60 bg-page px-3 py-1 text-[11px] font-semibold text-text-primary">
                  Peak: {peakDay.day} {monthShort}
                </span>
              ) : null
            }
          />

          <p className="mt-5 text-3xl font-semibold tracking-tight text-text-primary">
            <span className="mr-1 text-base font-semibold text-text-secondary">
              NPR
            </span>
            {formatCompact(
              dailySpending.reduce((total, item) => total + item.total, 0)
            )}
          </p>

          <p className="mt-1 text-xs text-text-secondary">
            Total spent this month
          </p>

          <div className="mt-4 min-h-[170px] flex-1">
            {dailySpending.every((item) => item.total === 0) ? (
              <div className="flex h-full min-h-[170px] flex-col items-center justify-center text-center">
                <Receipt size={26} className="text-text-secondary/40" />
                <p className="mt-2 text-xs text-text-secondary">
                  No spending recorded this month.
                </p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={dailySpending}
                  margin={{ top: 5, right: 0, left: 0, bottom: 0 }}
                  barCategoryGap="12%"
                >
                  <XAxis dataKey="day" hide />
                  <YAxis hide />

                  <Tooltip
                    cursor={false}
                    content={pillTooltip(
                      (data) =>
                        `${data.day} ${monthShort}: NPR ${formatMoney(
                          data.total
                        )}`
                    )}
                  />

                  <Bar dataKey="total" radius={[3, 3, 0, 0]}>
                    {dailySpending.map((item) => (
                      <Cell
                        key={item.day}
                        fill={
                          peakDay && item.day === peakDay.day
                            ? "#087E78"
                            : "#99F6E4"
                        }
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>

        {/* RIGHT COLUMN */}

        <div className="grid min-w-0 grid-cols-1 gap-4 md:col-span-2 md:grid-cols-2 lg:col-span-1 lg:grid-cols-1">
          <section className={`${cardClass} p-4 sm:p-5`}>
            <CardTitle
              title="Transactions"
              subtitle={`${monthLabel} ${selectedYear}`}
            />

            <div className="mt-4 flex items-end justify-between gap-3">
              <p className="text-4xl font-semibold tracking-tight text-text-primary">
                {monthCount}
              </p>

              <div className="text-right">
                <p className="text-[11px] text-text-secondary">
                  vs last period
                </p>

                <p
                  className={`mt-0.5 flex items-center justify-end gap-1 text-sm font-semibold ${
                    countDelta >= 0 ? "text-success" : "text-danger"
                  }`}
                >
                  {countDelta >= 0 ? (
                    <ArrowUpRight size={15} />
                  ) : (
                    <ArrowDownRight size={15} />
                  )}
                  {countDelta >= 0 ? "+" : ""}
                  {countDelta}
                </p>
              </div>
            </div>

            <div className="mt-5">
              {peakWeekdayIndex >= 0 && (
                <div className="mb-2 flex justify-center">
                  <span className="rounded-full border border-border/60 bg-page px-3 py-0.5 text-[10px] font-semibold text-text-primary">
                    Peak: {weekdayLabels[peakWeekdayIndex]}
                  </span>
                </div>
              )}

              <div className="flex items-end justify-between gap-1.5">
                {weekdayCounts.map((count, dayIndex) => {
                  const filled =
                    count === 0 || maxWeekdayCount === 0
                      ? 0
                      : Math.max(
                          1,
                          Math.round((count / maxWeekdayCount) * dotRows)
                        );

                  return (
                    <div
                      key={weekdayLabels[dayIndex]}
                      className="flex flex-1 flex-col items-center gap-1"
                    >
                      <div className="flex flex-col-reverse gap-1">
                        {Array.from({ length: dotRows }, (_, dotIndex) => (
                          <span
                            key={dotIndex}
                            className={`h-2.5 w-2.5 rounded-full ${
                              dotIndex < filled
                                ? dayIndex === peakWeekdayIndex
                                  ? "bg-primary"
                                  : "bg-primary/55"
                                : "bg-primary/15"
                            }`}
                          />
                        ))}
                      </div>

                      <span className="mt-1 text-[9px] font-medium text-text-secondary">
                        {weekdayLabels[dayIndex].charAt(0)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* SAVINGS RATE */}

          <section className="relative flex min-h-[190px] flex-col justify-between overflow-hidden rounded-2xl border border-primary/15 bg-primary-light/60 p-5">
            <div className="pointer-events-none absolute -right-8 -top-8 h-36 w-36 rounded-full bg-primary/10 blur-2xl" />

            <span className="relative flex w-fit items-center gap-1.5 rounded-full border border-primary/15 bg-surface px-3 py-1 text-[11px] font-semibold text-primary">
              <Lightbulb size={12} />
              Insights
            </span>

            <div className="relative">
              <p className="text-5xl font-semibold tracking-tight text-primary">
                {savingsRate === null ? "—" : `${savingsRate}%`}
              </p>

              <p className="mt-1 text-xs font-medium text-text-secondary">
                {savingsRate === null
                  ? `No income recorded in ${monthLabel}`
                  : `Savings rate in ${monthLabel}`}
              </p>
            </div>
          </section>
        </div>
      </div>

      {/* TRANSACTIONS TABLE */}

      <section
        id="transactions"
        className={`${cardClass} scroll-mt-4 overflow-hidden`}
      >
        <div className="flex flex-col justify-between gap-3 border-b border-border/60 p-4 sm:flex-row sm:items-center sm:p-5">
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-text-primary">
              Recent Transactions
            </h2>
            <p className="mt-0.5 text-xs text-text-secondary">
              View and manage your income and expenses.
            </p>
          </div>

          <button
            onClick={loadDashboard}
            className="inline-flex items-center justify-center gap-2 self-start rounded-full border border-border/60 px-4 py-2 text-xs font-semibold text-text-secondary transition hover:bg-page sm:self-auto"
          >
            <RefreshCw size={14} />
            Refresh
          </button>
        </div>

        {/* FILTERS */}

        <div className="flex min-w-0 flex-col gap-3 border-b border-border/60 p-4 sm:flex-row">
          <div className="relative min-w-0 flex-1">
            <Search
              size={16}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-text-secondary"
            />

            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search transactions..."
              className={`${inputClass} rounded-full bg-page py-2.5 pl-10`}
            />
          </div>

          <div className="grid grid-cols-3 gap-1 rounded-full bg-page p-1 sm:flex">
            {["all", "income", "expense"].map((item) => (
              <button
                key={item}
                onClick={() => setFilter(item)}
                className={`rounded-full px-4 py-2 text-xs font-semibold capitalize transition sm:px-5 ${
                  filter === item
                    ? "bg-primary text-white shadow-sm"
                    : "text-text-secondary hover:bg-surface hover:text-primary"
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
              <tr className="border-b border-border/60 bg-page/70">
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

            <tbody className="divide-y divide-border/60">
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
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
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
                          className="rounded-full p-2 text-text-secondary transition hover:bg-primary-light hover:text-primary"
                        >
                          <Pencil size={15} />
                        </button>

                        <button
                          onClick={() => setDeleteTarget(item._id)}
                          title="Delete transaction"
                          className="rounded-full p-2 text-text-secondary transition hover:bg-danger-light hover:text-danger"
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

        <div className="divide-y divide-border/60 md:hidden">
          {displayedTransactions.map((item) => {
            const isIncome = item.type === "income";
            const Icon = categoryIcons[item.category] || Wallet;

            return (
              <div key={item._id} className="flex min-w-0 items-center gap-3 p-4">
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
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
                      className="rounded-full p-1.5 text-text-secondary hover:bg-primary-light hover:text-primary"
                    >
                      <Pencil size={14} />
                    </button>

                    <button
                      onClick={() => setDeleteTarget(item._id)}
                      title="Delete transaction"
                      className="rounded-full p-1.5 text-text-secondary hover:bg-danger-light hover:text-danger"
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
          <div className="border-t border-border/60 p-4 text-center">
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

      <section
        id="reports"
        className="flex min-w-0 scroll-mt-4 flex-col justify-between gap-4 rounded-2xl border border-primary/15 bg-primary-light/50 p-4 sm:flex-row sm:items-center sm:p-5"
      >
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-surface text-primary shadow-sm">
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
          className="flex w-full shrink-0 items-center justify-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-primary-hover disabled:opacity-50 sm:w-auto"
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
                className="rounded-full p-2 text-text-secondary transition hover:bg-page"
              >
                <X size={19} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 p-4 sm:p-5">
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
                            : "border-primary bg-primary-light text-primary"
                          : "border-border text-text-secondary hover:bg-page"
                      }`}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>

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
                  className="flex-1 rounded-full border border-border py-3 text-sm font-semibold text-text-secondary transition hover:bg-page"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="flex flex-1 items-center justify-center gap-2 rounded-full bg-primary py-3 text-sm font-semibold text-white transition hover:bg-primary-hover disabled:opacity-50"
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
                className="flex-1 rounded-full border border-border py-2.5 text-sm font-semibold text-text-secondary transition hover:bg-page"
              >
                Cancel
              </button>

              <button
                onClick={handleDelete}
                disabled={saving}
                className="flex flex-1 items-center justify-center gap-2 rounded-full bg-danger py-2.5 text-sm font-semibold text-white transition hover:brightness-95 disabled:opacity-50"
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