import { useEffect, useState } from "react";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  CalendarDays,
  Clock,
  MapPin,
  BookOpen,
  AlertCircle,
  RefreshCw,
  AlertTriangle,
  Check,
  ChevronDown,
  Layers,
  GraduationCap,
} from "lucide-react";
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Area,
  Tooltip,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";
import api from "../lib/api";

const initialForm = {
  title: "",
  subject: "",
  examDate: "",
  startTime: "",
  endTime: "",
  location: "",
  description: "",
};

const monthLabels = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

const cardClass =
  "min-w-0 rounded-xl border border-border bg-surface shadow-none";

const softCardClass =
  "min-w-0 rounded-xl border border-border bg-surface shadow-none";

const pillTooltip = (renderText) => ({ active, payload }) => {
  if (!active || !payload?.length) return null;

  return (
    <div className="rounded-full border border-border bg-surface px-3 py-1.5 text-[11px] font-medium text-text-primary shadow-lg">
      {renderText(payload[0].payload)}
    </div>
  );
};

/* Circular progress ring with Edunexa teal gradient */
function RingProgress({ percent }) {
  const size = 104;
  const stroke = 11;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (percent / 100) * circumference;

  return (
    <div className="relative h-[104px] w-[104px] shrink-0">
      <svg width={size} height={size} className="-rotate-90">
        <defs>
          <linearGradient id="examRing" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#F28C18" />
            <stop offset="100%" stopColor="#2A5AA8" />
          </linearGradient>
        </defs>

        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#D6E2F5"
          strokeWidth={stroke}
          opacity={0.7}
        />

        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="url(#examRing)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-all duration-700"
        />
      </svg>

      <span className="absolute inset-0 flex items-center justify-center text-xl font-semibold text-text-primary">
        {percent}%
      </span>
    </div>
  );
}

function ExamPageSkeleton() {
  return (
    <div className="mx-auto w-full min-w-0 max-w-[1500px] space-y-5 pb-6 sm:space-y-6 animate-pulse">
      {/* Header skeleton */}
      <div className="flex flex-col gap-4 rounded-xl border border-border bg-surface p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div className="min-w-0 flex-1 space-y-3">
          <div className="h-3 w-28 rounded bg-page" />
          <div className="h-8 w-36 rounded-lg bg-page sm:h-9" />
          <div className="h-3 w-64 max-w-full rounded bg-page" />
        </div>
        <div className="h-11 w-full rounded-lg bg-page sm:w-32" />
      </div>

      {/* Summary cards skeleton */}
      <div className="grid min-w-0 grid-cols-1 gap-3 min-[480px]:grid-cols-2 lg:grid-cols-3 sm:gap-4">
        {Array.from({ length: 3 }).map((_, index) => (
          <div key={index} className="min-w-0 rounded-xl border border-border bg-surface p-4 sm:p-5">
            <div className="h-3 w-28 rounded bg-page" />
            <div className="mt-5 flex items-center justify-between gap-4">
              <div className="space-y-3">
                <div className="h-9 w-20 rounded bg-page" />
                <div className="h-3 w-24 rounded bg-page" />
                <div className="h-6 w-28 rounded-full bg-page" />
              </div>
              {index === 0 && <div className="h-[104px] w-[104px] shrink-0 rounded-full border-[11px] border-page" />}
              {index !== 0 && <div className="h-12 w-12 rounded-xl bg-page" />}
            </div>
            <div className="mt-5 h-16 rounded-xl bg-page" />
          </div>
        ))}
      </div>

      {/* Chart skeletons */}
      <div className="grid min-w-0 grid-cols-1 gap-4 xl:grid-cols-[1.2fr_1fr]">
        {[0, 1].map((item) => (
          <section key={item} className="min-w-0 rounded-xl border border-border bg-surface p-5">
            <div className="h-4 w-32 rounded bg-page" />
            <div className="mt-2 h-3 w-48 max-w-full rounded bg-page" />
            <div className="mt-6 h-56 rounded-lg bg-page sm:h-64" />
          </section>
        ))}
      </div>

      {/* Exam list skeleton */}
      <section className="overflow-hidden rounded-xl border border-border bg-surface">
        <div className="space-y-4 border-b border-border p-4 sm:p-5">
          <div className="h-4 w-28 rounded bg-page" />
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="h-11 w-full rounded-xl bg-page md:max-w-sm" />
            <div className="h-10 w-full rounded-xl bg-page sm:w-64" />
          </div>
        </div>
        <div className="hidden md:block">
          {Array.from({ length: 5 }).map((_, index) => (
            <div key={index} className="grid grid-cols-[1.4fr_1fr_1fr_1fr_1fr] gap-5 border-b border-border px-5 py-5 last:border-0">
              <div className="h-4 rounded bg-page" />
              <div className="h-4 rounded bg-page" />
              <div className="h-4 rounded bg-page" />
              <div className="h-4 rounded bg-page" />
              <div className="h-4 rounded bg-page" />
            </div>
          ))}
        </div>
        <div className="grid gap-3 p-3 md:hidden">
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="rounded-lg border border-border p-4">
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 shrink-0 rounded-full bg-page" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-2/3 rounded bg-page" />
                  <div className="h-3 w-1/3 rounded bg-page" />
                </div>
              </div>
              <div className="mt-4 h-3 w-1/2 rounded bg-page" />
              <div className="mt-3 h-9 rounded-lg bg-page" />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function Exams() {
  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingExam, setEditingExam] = useState(null);
  const [form, setForm] = useState(initialForm);
  const [saving, setSaving] = useState(false);
  const [deleteExam, setDeleteExam] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [chartYear, setChartYear] = useState(new Date().getFullYear());
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkSaving, setBulkSaving] = useState(false);

  const loadExams = async () => {
    try {
      setLoading(true);
      setError("");
      const response = await api.get("/exams");
      setExams(response.data.data || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load exams.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadExams();
  }, []);

  // Show the page skeleton only on the initial load. During refreshes,
  // keep the current content visible to avoid unnecessary layout flicker.
  if (loading && exams.length === 0) {
    return <ExamPageSkeleton />;
  }

  const openCreateModal = () => {
    setEditingExam(null);
    setForm(initialForm);
    setModalOpen(true);
  };

  const openEditModal = (exam) => {
    setEditingExam(exam);
    setForm({
      title: exam.title || "",
      subject: exam.subject || "",
      examDate: exam.examDate
        ? new Date(exam.examDate).toISOString().slice(0, 10)
        : "",
      startTime: exam.startTime || "",
      endTime: exam.endTime || "",
      location: exam.location || "",
      description: exam.description || "",
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.title.trim() || !form.subject.trim() || !form.examDate) {
      return;
    }

    try {
      setSaving(true);

      const payload = {
        ...form,
        title: form.title.trim(),
        subject: form.subject.trim(),
        location: form.location.trim(),
      };

      if (editingExam) {
        await api.patch(`/exams/${editingExam._id}`, payload);
      } else {
        await api.post("/exams", payload);
      }

      setModalOpen(false);
      setEditingExam(null);
      setForm(initialForm);
      await loadExams();
    } catch (err) {
      alert(err.response?.data?.message || "Unable to save exam.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteExam) return;

    try {
      setDeleting(true);
      await api.delete(`/exams/${deleteExam._id}`);
      setSelectedIds((prev) => prev.filter((id) => id !== deleteExam._id));
      setDeleteExam(null);
      await loadExams();
    } catch (err) {
      alert(err.response?.data?.message || "Unable to delete exam.");
    } finally {
      setDeleting(false);
    }
  };

  const updateStatus = async (exam, status) => {
    try {
      await api.patch(`/exams/${exam._id}`, { status });
      await loadExams();
    } catch (err) {
      alert(err.response?.data?.message || "Unable to update exam.");
    }
  };

  const markSelectedCompleted = async () => {
    if (!selectedIds.length) return;

    try {
      setBulkSaving(true);

      await Promise.all(
        selectedIds.map((id) =>
          api.patch(`/exams/${id}`, { status: "completed" })
        )
      );

      setSelectedIds([]);
      await loadExams();
    } catch (err) {
      alert(err.response?.data?.message || "Unable to update selected exams.");
    } finally {
      setBulkSaving(false);
    }
  };

  const filteredExams = exams.filter((exam) => {
    const query = search.toLowerCase();

    const matchesSearch =
      exam.title?.toLowerCase().includes(query) ||
      exam.subject?.toLowerCase().includes(query);

    const matchesFilter =
      filter === "all" || exam.status === filter;

    return matchesSearch && matchesFilter;
  });

  const allSelected =
    filteredExams.length > 0 &&
    filteredExams.every((exam) => selectedIds.includes(exam._id));

  const toggleSelect = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedIds((prev) =>
        prev.filter((id) => !filteredExams.some((exam) => exam._id === id))
      );
    } else {
      setSelectedIds((prev) => [
        ...new Set([...prev, ...filteredExams.map((exam) => exam._id)]),
      ]);
    }
  };

  const upcomingCount = exams.filter(
    (exam) => exam.status === "upcoming"
  ).length;

  const completedCount = exams.filter(
    (exam) => exam.status === "completed"
  ).length;

  const completionPercent = exams.length
    ? Math.round((completedCount / exams.length) * 100)
    : 0;

  const formatDate = (date) =>
    date
      ? new Date(date).toLocaleDateString("en-US", {
          weekday: "short",
          month: "short",
          day: "numeric",
          year: "numeric",
        })
      : "Date not set";

  const formatShortDate = (date) =>
    date
      ? new Date(date).toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
        })
      : "Not set";

  const formatTime = (exam) =>
    exam.startTime || exam.endTime
      ? `${exam.startTime || "--"} - ${exam.endTime || "--"}`
      : "--";

  // Next exam
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const nextExam = exams
    .filter(
      (exam) =>
        exam.status !== "completed" &&
        exam.examDate &&
        new Date(exam.examDate) >= todayStart
    )
    .sort((a, b) => new Date(a.examDate) - new Date(b.examDate))[0];

  // Upcoming exams this month
  const now = new Date();
  const upcomingThisMonth = exams.filter((exam) => {
    if (exam.status === "completed" || !exam.examDate) return false;

    const date = new Date(exam.examDate);

    return (
      date.getFullYear() === now.getFullYear() &&
      date.getMonth() === now.getMonth()
    );
  }).length;

  // Weekly bars for the next 16 weeks
  const weekBars = Array.from({ length: 16 }, (_, index) => {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    start.setDate(start.getDate() + index * 7);

    const end = new Date(start);
    end.setDate(end.getDate() + 7);

    return exams.filter((exam) => {
      if (exam.status === "completed" || !exam.examDate) return false;

      const date = new Date(exam.examDate);
      return date >= start && date < end;
    }).length;
  });

  const maxWeek = Math.max(...weekBars, 1);

  // Monthly timeline for the selected year
  const timelineData = monthLabels.map((label, monthIndex) => {
    const inMonth = exams.filter((exam) => {
      if (!exam.examDate) return false;

      const date = new Date(exam.examDate);

      return (
        date.getFullYear() === chartYear &&
        date.getMonth() === monthIndex
      );
    });

    return {
      label,
      upcoming: inMonth.filter((exam) => exam.status !== "completed").length,
      completed: inMonth.filter((exam) => exam.status === "completed").length,
    };
  });

  const monthlyTotals = timelineData.map(
    (item) => item.upcoming + item.completed
  );
  const maxMonthlyTotal = Math.max(...monthlyTotals, 1);
  const peakMonthIndex = monthlyTotals.indexOf(Math.max(...monthlyTotals));

  const years = [
    ...new Set([
      new Date().getFullYear(),
      ...exams
        .filter((exam) => exam.examDate)
        .map((exam) => new Date(exam.examDate).getFullYear()),
    ]),
  ].sort();

  // Exams by subject
  const subjectMap = {};

  exams.forEach((exam) => {
    const name = (exam.subject || "General").trim() || "General";

    if (!subjectMap[name]) {
      subjectMap[name] = { subject: name, upcoming: 0, completed: 0 };
    }

    if (exam.status === "completed") {
      subjectMap[name].completed += 1;
    } else {
      subjectMap[name].upcoming += 1;
    }
  });

  const subjectStats = Object.values(subjectMap)
    .map((item) => ({ ...item, total: item.upcoming + item.completed }))
    .sort((a, b) => b.total - a.total);

  const topSubjects = subjectStats.slice(0, 5);
  const maxSubjectTotal = Math.max(...topSubjects.map((item) => item.total), 1);

  const inputClass =
    "w-full min-w-0 rounded-xl border border-border bg-surface px-4 py-3 text-sm text-text-primary outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/10";

  const statusStyle = (status) =>
    status === "completed"
      ? "bg-success-light text-success"
      : "bg-navy-50 text-primary";

  return (
    <div className="mx-auto w-full min-w-0 max-w-[1500px] space-y-5 pb-6 sm:space-y-6">
      {/* Header */}
      <div className="flex min-w-0 flex-col gap-4 rounded-xl border border-border bg-surface p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div className="min-w-0">
          <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">Academic planner</p>
          <h1 className="text-2xl font-semibold tracking-tight text-text-primary sm:text-3xl">
            Exams
          </h1>

          <p className="mt-1.5 text-sm text-text-secondary">
            {nextExam
              ? `Next exam: ${formatShortDate(nextExam.examDate)} · ${
                  nextExam.subject || nextExam.title
                }`
              : "No upcoming exams scheduled. Track your exams and stay prepared."}
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="flex min-h-11 w-full shrink-0 items-center justify-center gap-2 rounded-lg bg-primary px-5 py-3 text-sm font-semibold text-on-primary transition hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:w-auto"
        >
          <Plus size={18} />
          Add Exam
        </button>
      </div>

      {/* Top cards */}
      <div className="grid min-w-0 grid-cols-1 gap-3 min-[480px]:grid-cols-2 lg:grid-cols-3 sm:gap-4">
        {/* Completion */}
        <div className={`${softCardClass} p-4 sm:p-5`}>
          <p className="text-xs font-medium text-text-secondary">
            Completion rate
          </p>

          <div className="mt-3 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="text-4xl font-semibold tracking-tight text-text-primary">
                {completionPercent}%
              </p>

              <p className="mt-1 text-sm text-text-secondary">completed</p>

              <span className="mt-3 inline-flex items-center gap-1 rounded-full bg-success-light px-2.5 py-1 text-[11px] font-semibold text-success">
                <Check size={12} />
                {completedCount} of {exams.length} exams
              </span>
            </div>

            <RingProgress percent={completionPercent} />
          </div>

          <div className="mt-4 flex items-center gap-3 rounded-xl bg-surface/80 p-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary text-white">
              <GraduationCap size={17} />
            </span>

            <p className="min-w-0 text-xs leading-5 text-text-secondary">
              {upcomingCount} upcoming exam{upcomingCount !== 1 ? "s" : ""}{" "}
              still to prepare for.
            </p>
          </div>
        </div>

        {/* Upcoming exams */}
        <div className={`${softCardClass} p-4 sm:p-5`}>
          <div className="flex items-start justify-between gap-3">
            <p className="text-xs font-medium text-text-secondary">
              Upcoming exams
            </p>

            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-navy-50 text-primary">
              <CalendarDays size={16} />
            </span>
          </div>

          <div className="mt-3 flex items-end gap-2">
            <p className="text-4xl font-semibold tracking-tight text-text-primary">
              {upcomingCount}
            </p>

            <span className="mb-1.5 text-xs font-semibold text-success">
              +{upcomingThisMonth} this month
            </span>
          </div>

          <div className="mt-5 flex h-16 items-end justify-between gap-1">
            {weekBars.map((count, index) => (
              <span
                key={index}
                className="w-1.5 rounded-full"
                style={{
                  height: `${count > 0 ? 25 + (count / maxWeek) * 75 : 14}%`,
                  backgroundColor: count > 0 ? "#2A5AA8" : "#D6E2F5",
                }}
              />
            ))}
          </div>

          <p className="mt-2 text-[11px] text-text-secondary">
            Exams scheduled over the next 16 weeks
          </p>
        </div>

        {/* Total exams */}
        <div className={`${softCardClass} p-4 sm:p-5`}>
          <div className="flex items-start justify-between gap-3">
            <p className="text-xs font-medium text-text-secondary">
              Total exams
            </p>

            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-info-light text-info">
              <BookOpen size={16} />
            </span>
          </div>

          <div className="mt-3 flex items-end gap-2">
            <p className="text-4xl font-semibold tracking-tight text-text-primary">
              {exams.length}
            </p>

            <span className="mb-1.5 flex items-center gap-1 text-xs font-semibold text-primary">
              <Layers size={12} />
              {subjectStats.length} subject
              {subjectStats.length !== 1 ? "s" : ""}
            </span>
          </div>

          <div className="mt-5 flex h-16 items-end justify-between gap-1.5">
            {monthlyTotals.map((total, index) => (
              <span
                key={index}
                className="w-2 rounded-full"
                style={{
                  height: `${
                    total > 0 ? 25 + (total / maxMonthlyTotal) * 75 : 14
                  }%`,
                  backgroundColor:
                    total > 0 && index === peakMonthIndex
                      ? "#123C7C"
                      : total > 0
                      ? "#F28C18"
                      : "#D6E2F5",
                }}
              />
            ))}
          </div>

          <p className="mt-2 text-[11px] text-text-secondary">
            Exams per month in {chartYear}
          </p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid min-w-0 grid-cols-1 gap-4 xl:grid-cols-[1.2fr_1fr]">
        {/* Exam timeline */}
        <section className={`${cardClass} p-5`}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-bold text-text-primary">Exam Timeline</h2>
              <p className="mt-1 text-xs text-text-secondary">
                Exams scheduled each month
              </p>
            </div>

            <div className="relative">
              <select
                value={chartYear}
                onChange={(e) => setChartYear(Number(e.target.value))}
                className="appearance-none rounded-lg border border-border bg-surface py-2 pl-3 pr-8 text-xs font-semibold text-text-primary outline-none focus:border-primary"
              >
                {years.map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </select>

              <ChevronDown
                size={13}
                className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-text-secondary"
              />
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-text-secondary">
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full border-2 border-primary bg-surface" />
              Upcoming exams
            </span>

            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-teal-200" />
              Completed exams
            </span>
          </div>

          <div className="mt-3 h-56 w-full min-w-0 sm:h-64">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={timelineData}
                margin={{ top: 10, right: 8, left: -22, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="examArea" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#2A5AA8" stopOpacity={0.28} />
                    <stop offset="100%" stopColor="#2A5AA8" stopOpacity={0} />
                  </linearGradient>
                </defs>

                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#94A3B8"
                  opacity={0.2}
                />

                <XAxis
                  dataKey="label"
                  tick={{ fill: "#94A3B8", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />

                <YAxis
                  allowDecimals={false}
                  tick={{ fill: "#94A3B8", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />

                <Tooltip
                  cursor={false}
                  content={pillTooltip(
                    (row) =>
                      `${row.label}: ${row.upcoming} upcoming · ${row.completed} completed`
                  )}
                />

                <Bar
                  dataKey="completed"
                  fill="#D6E2F5"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={22}
                />

                <Area
                  type="monotone"
                  dataKey="upcoming"
                  stroke="#2A5AA8"
                  strokeWidth={2.5}
                  fill="url(#examArea)"
                  dot={{
                    r: 3,
                    fill: "#FFFFFF",
                    stroke: "#2A5AA8",
                    strokeWidth: 2,
                  }}
                  activeDot={{ r: 5 }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Exams by subject */}
        <section className={`${cardClass} p-5`}>
          <div>
            <h2 className="font-bold text-text-primary">Exams by Subject</h2>
            <p className="mt-1 text-xs text-text-secondary">
              Your top subjects by number of exams
            </p>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-text-secondary">
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-primary" />
              Upcoming
            </span>

            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-orange-400" />
              Completed
            </span>
          </div>

          {topSubjects.length === 0 ? (
            <div className="flex h-52 flex-col items-center justify-center text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-navy-50 text-primary">
                <BookOpen size={22} />
              </div>

              <p className="mt-3 text-sm text-text-secondary">
                Add exams to see subject statistics.
              </p>
            </div>
          ) : (
            <div className="mt-5 space-y-5">
              {topSubjects.map((item) => (
                <div
                  key={item.subject}
                  className="flex min-w-0 items-center gap-3"
                >
                  <span
                    className="w-20 shrink-0 truncate text-xs font-medium text-text-primary sm:w-24"
                    title={item.subject}
                  >
                    {item.subject}
                  </span>

                  <div className="h-4 min-w-0 flex-1 rounded-full bg-page">
                    <div
                      className="flex h-full gap-1 transition-all duration-500"
                      style={{
                        width: `${(item.total / maxSubjectTotal) * 100}%`,
                      }}
                    >
                      {item.upcoming > 0 && (
                        <span
                          className="h-full rounded-full bg-primary"
                          style={{
                            flexGrow: item.upcoming,
                            flexBasis: 0,
                          }}
                        />
                      )}

                      {item.completed > 0 && (
                        <span
                          className="h-full rounded-full bg-orange-400"
                          style={{
                            flexGrow: item.completed,
                            flexBasis: 0,
                          }}
                        />
                      )}
                    </div>
                  </div>

                  <span className="w-6 shrink-0 text-right text-xs font-semibold text-text-primary">
                    {item.total}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Browse exams */}
      <section className={`${cardClass} overflow-hidden`}>
        <div className="flex min-w-0 flex-col gap-4 border-b border-border p-4 sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <h2 className="font-bold text-text-primary">Browse Exams</h2>
              <p className="mt-1 text-xs text-text-secondary">
                {filteredExams.length} exam
                {filteredExams.length !== 1 ? "s" : ""} found
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {selectedIds.length > 0 && (
                <button
                  onClick={markSelectedCompleted}
                  disabled={bulkSaving}
                  className="flex items-center gap-2 rounded-xl border border-border bg-surface px-3.5 py-2.5 text-xs font-semibold text-text-primary shadow-sm transition hover:bg-success-light hover:text-success disabled:opacity-50"
                >
                  <Check size={15} />
                  {bulkSaving
                    ? "Updating..."
                    : `Mark completed (${selectedIds.length})`}
                </button>
              )}

              <button
                onClick={loadExams}
                disabled={loading}
                className="rounded-xl border border-border p-2.5 text-text-secondary transition hover:bg-page hover:text-primary disabled:opacity-50"
                title="Refresh exams"
              >
                <RefreshCw
                  size={17}
                  className={loading ? "animate-spin" : ""}
                />
              </button>
            </div>
          </div>

          <div className="flex min-w-0 flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="relative w-full min-w-0 md:max-w-sm">
              <Search
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary"
              />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search exam or subject..."
                className={`${inputClass} pl-10`}
              />
            </div>

            <div className="grid grid-cols-3 gap-2 sm:flex sm:flex-wrap">
              {["all", "upcoming", "completed"].map((item) => (
                <button
                  key={item}
                  onClick={() => setFilter(item)}
                  className={`rounded-xl px-3 py-2.5 text-xs font-semibold capitalize transition sm:px-4 ${
                    filter === item
                      ? "bg-primary text-white"
                      : "border border-border bg-page text-text-secondary hover:bg-navy-50 hover:text-primary"
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>
        </div>

        {loading ? (
          <div className="space-y-3 p-4 sm:p-5 animate-pulse">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="flex items-center gap-4 rounded-xl border border-border p-4">
                <div className="h-11 w-11 shrink-0 rounded-full bg-page" />
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="h-3 w-1/3 rounded bg-page" />
                  <div className="h-3 w-1/2 rounded bg-page" />
                </div>
                <div className="hidden h-8 w-20 rounded-lg bg-page sm:block" />
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="py-10 text-center">
            <AlertCircle
              className="mx-auto text-danger"
              size={32}
            />
            <p className="mt-3 break-words text-sm text-danger">
              {error}
            </p>
            <button
              onClick={loadExams}
              className="mt-3 text-sm font-semibold text-primary hover:underline"
            >
              Try again
            </button>
          </div>
        ) : filteredExams.length === 0 ? (
          <div className="py-12 text-center sm:py-14">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-navy-50 text-primary">
              <CalendarDays size={27} />
            </div>

            <h3 className="mt-4 font-semibold text-text-primary">
              {search || filter !== "all"
                ? "No matching exams"
                : "No exams scheduled"}
            </h3>

            <p className="mt-2 text-sm text-text-secondary">
              Add your exam schedule to stay organized.
            </p>

            {!search && filter === "all" && (
              <button
                onClick={openCreateModal}
                className="mt-5 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white transition hover:opacity-90"
              >
                Add Your First Exam
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden min-w-0 overflow-x-auto md:block">
              <table className="w-full min-w-[860px] text-left">
                <thead>
                  <tr className="border-b border-border bg-page/60">
                    <th className="w-12 px-4 py-3">
                      <input
                        type="checkbox"
                        checked={allSelected}
                        onChange={toggleSelectAll}
                        aria-label="Select all exams"
                        className="h-4 w-4 cursor-pointer rounded accent-[#2A5AA8]"
                      />
                    </th>

                    <th className="px-3 py-3 text-xs font-semibold text-text-secondary">
                      Exam
                    </th>
                    <th className="px-3 py-3 text-xs font-semibold text-text-secondary">
                      Date
                    </th>
                    <th className="px-3 py-3 text-xs font-semibold text-text-secondary">
                      Time
                    </th>
                    <th className="px-3 py-3 text-xs font-semibold text-text-secondary">
                      Location
                    </th>
                    <th className="px-3 py-3 text-xs font-semibold text-text-secondary">
                      Status
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-text-secondary">
                      Action
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-border">
                  {filteredExams.map((exam) => (
                    <tr
                      key={exam._id}
                      className={`transition hover:bg-page/60 ${
                        selectedIds.includes(exam._id) ? "bg-navy-50/30" : ""
                      }`}
                    >
                      <td className="px-4 py-3.5">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(exam._id)}
                          onChange={() => toggleSelect(exam._id)}
                          aria-label={`Select ${exam.title}`}
                          className="h-4 w-4 cursor-pointer rounded accent-[#2A5AA8]"
                        />
                      </td>

                      <td className="px-3 py-3.5">
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-full bg-navy-50 text-primary">
                            <span className="text-[9px] font-semibold uppercase leading-none">
                              {exam.examDate
                                ? new Date(exam.examDate).toLocaleDateString(
                                    "en-US",
                                    { month: "short" }
                                  )
                                : "--"}
                            </span>
                            <span className="text-base font-bold leading-tight">
                              {exam.examDate
                                ? new Date(exam.examDate).getDate()
                                : "--"}
                            </span>
                          </div>

                          <div className="min-w-0">
                            <p className="max-w-[220px] truncate text-sm font-semibold text-text-primary">
                              {exam.title}
                            </p>
                            <p className="mt-0.5 max-w-[220px] truncate text-xs font-medium text-primary">
                              {exam.subject}
                            </p>
                            {exam.description && (
                              <p className="mt-0.5 max-w-[220px] truncate text-[11px] text-text-secondary">
                                {exam.description}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="px-3 py-3.5">
                        <span className="whitespace-nowrap rounded-lg border border-primary/20 bg-navy-50 px-2.5 py-1 text-xs font-semibold text-primary">
                          {formatShortDate(exam.examDate)}
                        </span>
                      </td>

                      <td className="px-3 py-3.5">
                        <span className="flex items-center gap-1.5 whitespace-nowrap text-xs text-text-secondary">
                          <Clock size={13} className="shrink-0" />
                          {formatTime(exam)}
                        </span>
                      </td>

                      <td className="px-3 py-3.5">
                        {exam.location ? (
                          <span className="flex max-w-[160px] items-center gap-1.5 text-xs text-text-secondary">
                            <MapPin size={13} className="shrink-0" />
                            <span className="truncate">{exam.location}</span>
                          </span>
                        ) : (
                          <span className="text-xs text-text-secondary">
                            --
                          </span>
                        )}
                      </td>

                      <td className="px-3 py-3.5">
                        <select
                          value={exam.status || "upcoming"}
                          onChange={(e) =>
                            updateStatus(exam, e.target.value)
                          }
                          className={`cursor-pointer rounded-lg border border-border px-2.5 py-1.5 text-xs font-semibold capitalize outline-none transition focus:border-primary ${statusStyle(
                            exam.status || "upcoming"
                          )}`}
                        >
                          <option value="upcoming">Upcoming</option>
                          <option value="completed">Completed</option>
                        </select>
                      </td>

                      <td className="px-4 py-3.5">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setDeleteExam(exam)}
                            className="rounded-lg border border-border p-2 text-text-secondary transition hover:bg-danger-light hover:text-danger"
                            title="Delete exam"
                          >
                            <Trash2 size={15} />
                          </button>

                          <button
                            onClick={() => openEditModal(exam)}
                            className="rounded-lg border border-border p-2 text-text-secondary transition hover:bg-navy-50 hover:text-primary"
                            title="Edit exam"
                          >
                            <Pencil size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <div className="grid min-w-0 grid-cols-1 gap-3 p-3 sm:p-4 md:hidden">
              {filteredExams.map((exam) => (
                <div
                  key={exam._id}
                  className="min-w-0 rounded-lg border border-border p-3.5 sm:p-4"
                >
                  <div className="flex min-w-0 items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-3">
                      <div className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-full bg-navy-50 text-primary">
                        <span className="text-[10px] font-semibold uppercase">
                          {exam.examDate
                            ? new Date(exam.examDate).toLocaleDateString(
                                "en-US",
                                { month: "short" }
                              )
                            : "--"}
                        </span>
                        <span className="text-lg font-bold leading-tight">
                          {exam.examDate
                            ? new Date(exam.examDate).getDate()
                            : "--"}
                        </span>
                      </div>

                      <div className="min-w-0">
                        <h3 className="break-words font-bold text-text-primary">
                          {exam.title}
                        </h3>
                        <p className="mt-1 break-words text-sm font-medium text-primary">
                          {exam.subject}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-semibold capitalize ${statusStyle(
                        exam.status || "upcoming"
                      )}`}
                    >
                      {exam.status || "upcoming"}
                    </span>
                  </div>

                  <div className="mt-4 min-w-0 space-y-2.5 border-t border-border pt-3">
                    <p className="flex min-w-0 items-start gap-2 text-xs text-text-secondary">
                      <CalendarDays
                        size={15}
                        className="mt-0.5 shrink-0"
                      />
                      <span className="break-words">
                        {formatDate(exam.examDate)}
                      </span>
                    </p>

                    {(exam.startTime || exam.endTime) && (
                      <p className="flex min-w-0 items-start gap-2 text-xs text-text-secondary">
                        <Clock size={15} className="mt-0.5 shrink-0" />
                        <span className="break-words">
                          {exam.startTime || "--"} - {exam.endTime || "--"}
                        </span>
                      </p>
                    )}

                    {exam.location && (
                      <p className="flex min-w-0 items-start gap-2 text-xs text-text-secondary">
                        <MapPin size={15} className="mt-0.5 shrink-0" />
                        <span className="break-words">{exam.location}</span>
                      </p>
                    )}

                    {exam.description && (
                      <p className="break-words pt-1 text-xs leading-5 text-text-secondary">
                        {exam.description}
                      </p>
                    )}
                  </div>

                  <div className="mt-4 flex min-w-0 flex-col gap-3 border-t border-border pt-3 sm:flex-row sm:items-center sm:justify-between">
                    <select
                      value={exam.status || "upcoming"}
                      onChange={(e) =>
                        updateStatus(exam, e.target.value)
                      }
                      className="w-full rounded-xl border border-border bg-surface px-3 py-2.5 text-xs text-text-primary outline-none transition focus:border-primary sm:w-auto"
                    >
                      <option value="upcoming">Upcoming</option>
                      <option value="completed">Completed</option>
                    </select>

                    <div className="flex items-center gap-2 self-end sm:self-auto">
                      <button
                        onClick={() => openEditModal(exam)}
                        className="rounded-xl border border-border p-2.5 text-text-secondary transition hover:bg-navy-50 hover:text-primary"
                        title="Edit exam"
                      >
                        <Pencil size={16} />
                      </button>

                      <button
                        onClick={() => setDeleteExam(exam)}
                        className="rounded-xl border border-border p-2.5 text-text-secondary transition hover:bg-danger-light hover:text-danger"
                        title="Delete exam"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </section>

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-3 backdrop-blur-sm sm:p-5">
          <div className="my-auto max-h-[94dvh] w-full max-w-xl overflow-y-auto rounded-2xl border border-border bg-surface p-4 shadow-2xl sm:p-6">
            <div className="mb-5 flex items-start justify-between gap-3 sm:mb-6">
              <div className="min-w-0">
                <h2 className="text-lg font-bold text-text-primary sm:text-xl">
                  {editingExam ? "Edit Exam" : "Add New Exam"}
                </h2>
                <p className="mt-1 text-xs text-text-secondary sm:text-sm">
                  Enter your examination details.
                </p>
              </div>

              <button
                onClick={() => setModalOpen(false)}
                className="shrink-0 rounded-xl p-2 text-text-secondary transition hover:bg-page"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="min-w-0">
                  <label className="mb-2 block text-sm font-medium text-text-primary">
                    Exam Title *
                  </label>
                  <input
                    required
                    maxLength={120}
                    value={form.title}
                    onChange={(e) =>
                      setForm({ ...form, title: e.target.value })
                    }
                    placeholder="e.g. First Terminal Exam"
                    className={inputClass}
                  />
                </div>

                <div className="min-w-0">
                  <label className="mb-2 block text-sm font-medium text-text-primary">
                    Subject *
                  </label>
                  <input
                    required
                    maxLength={100}
                    value={form.subject}
                    onChange={(e) =>
                      setForm({ ...form, subject: e.target.value })
                    }
                    placeholder="e.g. Mathematics"
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-text-primary">
                  Exam Date *
                </label>
                <input
                  required
                  type="date"
                  value={form.examDate}
                  onChange={(e) =>
                    setForm({ ...form, examDate: e.target.value })
                  }
                  className={inputClass}
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-medium text-text-primary">
                    Start Time
                  </label>
                  <input
                    type="time"
                    value={form.startTime}
                    onChange={(e) =>
                      setForm({ ...form, startTime: e.target.value })
                    }
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-text-primary">
                    End Time
                  </label>
                  <input
                    type="time"
                    value={form.endTime}
                    onChange={(e) =>
                      setForm({ ...form, endTime: e.target.value })
                    }
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-text-primary">
                  Location
                </label>
                <input
                  maxLength={150}
                  value={form.location}
                  onChange={(e) =>
                    setForm({ ...form, location: e.target.value })
                  }
                  placeholder="e.g. Room 201"
                  className={inputClass}
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-text-primary">
                  Description
                </label>
                <textarea
                  rows={3}
                  maxLength={2000}
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                  placeholder="Additional exam information..."
                  className={`${inputClass} resize-none`}
                />
              </div>

              <div className="flex flex-col-reverse gap-3 border-t border-border pt-4 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="w-full rounded-xl border border-border px-5 py-3 text-sm font-semibold text-text-secondary transition hover:bg-page sm:w-auto"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="w-full rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
                >
                  {saving
                    ? "Saving..."
                    : editingExam
                    ? "Save Changes"
                    : "Create Exam"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteExam && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-slate-950/50 p-3 backdrop-blur-sm sm:p-5"
          onClick={(e) => {
            if (e.target === e.currentTarget && !deleting) {
              setDeleteExam(null);
            }
          }}
        >
          <div className="my-auto w-full max-w-md rounded-2xl border border-border bg-surface p-5 shadow-2xl sm:p-6">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-danger-light text-danger">
              <AlertTriangle size={27} />
            </div>

            <div className="mt-5 text-center">
              <h2 className="text-xl font-bold text-text-primary">
                Delete this exam?
              </h2>
              <p className="mt-2 break-words text-sm leading-6 text-text-secondary">
                Are you sure you want to delete{" "}
                <span className="font-semibold text-text-primary">
                  "{deleteExam.title}"
                </span>
                ? This action cannot be undone.
              </p>
            </div>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <button
                disabled={deleting}
                onClick={() => setDeleteExam(null)}
                className="flex-1 rounded-xl border border-border px-4 py-3 text-sm font-semibold text-text-secondary transition hover:bg-page disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                disabled={deleting}
                onClick={handleDelete}
                className="flex-1 rounded-xl bg-danger px-4 py-3 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {deleting ? "Deleting..." : "Yes, Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Exams;