
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  BookOpen,
  CalendarDays,
  CheckSquare,
  ClipboardList,
  Wallet,
  RefreshCw,
  Clock3,
  FileText,
  GraduationCap,
  NotebookPen,
  CircleCheck,
  AlertCircle,
  CalendarClock,
  ArrowUpRight,
  Plus,
  Sigma,
  Percent,
  ArrowRight,
} from "lucide-react";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";
import { getDashboardData } from "../services/dashboardService";
import api from "../lib/api";

/* ---------------------------------- */
/* Helpers */
/* ---------------------------------- */

const formatDate = (value) => {
  if (!value) return "No date";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "No date";

  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

const currency = (value) =>
  `NPR ${Number(value || 0).toLocaleString("en-IN")}`;

const percentOf = (value, total) =>
  total ? Math.round((value / total) * 100) : 0;

const cardClass =
  "min-w-0 rounded-lg border border-border bg-surface p-4 sm:p-6";

const pillTooltip = (renderText) => ({ active, payload }) => {
  if (!active || !payload?.length) return null;

  return (
    <div className="rounded-md border border-border bg-surface px-3 py-2 text-xs font-medium text-text-primary shadow-lg">
      {renderText(payload[0].payload)}
    </div>
  );
};

/* ---------------------------------- */
/* Reusable Components */
/* ---------------------------------- */

function ProgressBar({ percent, color = "var(--primary)" }) {
  const width = Math.min(100, Math.max(0, Number(percent) || 0));

  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-page">
      <div
        className="h-full rounded-full transition-all duration-500"
        style={{
          width: `${width}%`,
          backgroundColor: color,
        }}
      />
    </div>
  );
}

function CardHeader({ title, subtitle, onOpen, children }) {
  return (
    <div className="flex min-w-0 items-start justify-between gap-2 sm:gap-3">
      <div className="min-w-0">
        <h2 className="font-heading text-base font-semibold text-text-primary sm:text-lg sm:text-xl">
          {title}
        </h2>

        {subtitle && (
          <p className="mt-1 text-xs leading-relaxed text-text-secondary">
            {subtitle}
          </p>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {children}

        {onOpen && (
          <button
            onClick={onOpen}
            aria-label={`Open ${title}`}
            className="flex h-9 w-9 items-center justify-center rounded-md border border-border bg-surface text-text-secondary transition hover:border-primary hover:bg-primary hover:text-on-primary"
          >
            <ArrowUpRight size={16} />
          </button>
        )}
      </div>
    </div>
  );
}

function StatCard({
  title,
  value,
  badge,
  badgeTone = "text-text-secondary",
  detail,
  icon: Icon,
  onOpen,
}) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className={`${cardClass} group cursor-pointer border-t-2 border-t-accent p-4 text-left transition hover:border-primary/40 hover:shadow-md sm:p-6`}
    >
      <div className="flex items-center justify-between gap-2 sm:gap-3">
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-primary-light text-primary transition group-hover:bg-primary group-hover:text-on-primary sm:h-11 sm:w-11">
            <Icon size={19} strokeWidth={1.9} />
          </div>

          <p className="text-xs font-semibold leading-tight text-text-secondary sm:text-sm">
            {title}
          </p>
        </div>

        <ArrowUpRight
          size={16}
          className="shrink-0 text-text-secondary transition group-hover:text-primary"
        />
      </div>

      <div className="mt-4 flex flex-wrap items-end gap-2 sm:mt-6">
        <p className="font-heading text-3xl font-semibold text-text-primary sm:text-4xl">
          {value}
        </p>

        {badge && (
          <span className={`mb-1 text-[10px] font-semibold sm:mb-2 sm:text-xs ${badgeTone}`}>
            {badge}
          </span>
        )}
      </div>

      <div className="mt-3 border-t border-border pt-3 sm:mt-4">
        <p className="text-[11px] leading-relaxed text-text-secondary sm:text-xs">
          {detail}
        </p>
      </div>
    </button>
  );
}

function EmptyState({ icon: Icon, message }) {
  return (
    <div className="flex flex-col items-center justify-center px-3 py-10 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary-light text-primary">
        <Icon size={21} />
      </div>

      <p className="mt-3 text-sm font-medium text-text-secondary">
        {message}
      </p>
    </div>
  );
}

function StatusBadge({ status }) {
  const styles = {
    completed: "bg-success-light text-success",
    submitted: "bg-success-light text-success",
    pending: "bg-warning-light text-warning-text",
    late: "bg-danger-light text-danger",
    "in-progress": "bg-info-light text-info",
  };

  const value = status || "pending";

  return (
    <span
      className={`shrink-0 whitespace-nowrap rounded-lg px-2 py-1 text-[10px] font-semibold capitalize sm:px-2.5 sm:text-[11px] ${
        styles[value] || "bg-page text-text-secondary"
      }`}
    >
      {value.replace("-", " ")}
    </span>
  );
}

/* ---------------------------------- */
/* Dashboard */
/* ---------------------------------- */

function Dashboard() {
  const navigate = useNavigate();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [showPercent, setShowPercent] = useState(false);

  const [fees, setFees] = useState({
    totalAssigned: 0,
    totalPaid: 0,
    remainingBalance: 0,
  });

  const [feesLoading, setFeesLoading] = useState(true);
  const [feesError, setFeesError] = useState(false);
  const [refreshError, setRefreshError] = useState("");

  const loadFees = async () => {
    try {
      setFeesError(false);
      const response = await api.get("/fees/my");
      setFees(response.data.summary);
    } catch (err) {
      console.error("Fees loading error:", err);
      setFeesError(true);
    } finally {
      setFeesLoading(false);
    }
  };

  const loadDashboard = async (refresh = false) => {
    try {
      refresh ? setRefreshing(true) : setLoading(true);
      setError("");
      setRefreshError("");

      const result = await getDashboardData();
      setData(result);
    } catch (err) {
      const message =
        err.response?.data?.message || "Dashboard data could not be loaded.";

      refresh ? setRefreshError(message) : setError(message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleRefresh = () => {
    loadDashboard(true);
    loadFees();
  };

  useEffect(() => {
    loadDashboard();
    loadFees();
  }, []);

  /* Loading */

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-[1500px] space-y-6">
        <div className="h-36 animate-pulse rounded-lg bg-border" />

        <div className="grid grid-cols-1 gap-3 min-[380px]:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4].map((item) => (
            <div
              key={item}
              className="h-44 animate-pulse rounded-lg bg-border"
            />
          ))}
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="h-80 animate-pulse rounded-lg bg-border"
            />
          ))}
        </div>
      </div>
    );
  }

  /* Error */

  if (error) {
    return (
      <div className="rounded-lg border border-danger/20 bg-surface p-6 text-center sm:p-12">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-lg bg-danger-light text-danger">
          <AlertCircle size={27} />
        </div>

        <h2 className="mt-4 text-lg font-bold text-text-primary">
          Unable to load dashboard
        </h2>

        <p className="mt-2 text-sm text-text-secondary">
          {error}
        </p>

        <button
          onClick={() => loadDashboard()}
          className="mt-6 inline-flex items-center justify-center gap-2 rounded-md bg-primary px-5 py-2.5 text-sm font-semibold text-on-primary transition hover:bg-primary-hover"
        >
          <RefreshCw size={15} />
          Try again
        </button>
      </div>
    );
  }

  /* Data */

  const tasks = data?.tasks || [];
  const exams = data?.exams || [];
  const assignments = data?.assignments || [];
  const notes = data?.notes || [];

  const pendingTasks = tasks.filter(
    (item) => item.status === "pending"
  ).length;

  const completedTasks = tasks.filter(
    (item) => item.status === "completed"
  ).length;

  const inProgressTasks = tasks.filter(
    (item) => item.status === "in-progress"
  ).length;

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const upcomingExams = exams.filter(
    (item) =>
      item.status === "upcoming" && new Date(item.examDate) >= startOfToday
  );

  const pendingAssignments = assignments.filter(
    (item) => item.status === "pending"
  ).length;

  const submittedAssignments = assignments.filter(
    (item) => item.status === "submitted"
  ).length;

  const lateAssignments = assignments.filter(
    (item) => item.status === "late"
  ).length;

  const recentTasks = [...tasks]
    .sort(
      (a, b) =>
        new Date(b.createdAt || 0) -
        new Date(a.createdAt || 0)
    )
    .slice(0, 5);

  const nextExams = [...upcomingExams]
    .sort(
      (a, b) =>
        new Date(a.examDate) - new Date(b.examDate)
    )
    .slice(0, 5);

  const recentNotes = [...notes]
    .sort(
      (a, b) =>
        new Date(b.updatedAt || 0) -
        new Date(a.updatedAt || 0)
    )
    .slice(0, 4);

  const turnedIn = submittedAssignments + lateAssignments;

  const submittedPercentage = percentOf(
    turnedIn,
    assignments.length
  );

  const today = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  /* Task chart */

  const taskStatusData = [
    {
      name: "Completed",
      value: completedTasks,
      color: "var(--success)",
    },
    {
      name: "In progress",
      value: inProgressTasks,
      color: "var(--primary)",
    },
    {
      name: "Pending",
      value: pendingTasks,
      color: "var(--text-secondary)",
    },
  ];

  const donutHasData = taskStatusData.some(
    (item) => item.value > 0
  );

  const donutData = donutHasData
    ? taskStatusData
    : [{ name: "No tasks", value: 1, color: "var(--border)" }];

  /* Weekly activity */

  const weeklyActivity = Array.from({ length: 7 }, (_, index) => {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() - (6 - index));

    return {
      key: date.toDateString(),
      label: date.toLocaleDateString("en-US", {
        weekday: "short",
      }),
      tasks: 0,
      notes: 0,
    };
  });

  tasks.forEach((task) => {
    if (!task.createdAt) return;

    const row = weeklyActivity.find(
      (item) =>
        item.key === new Date(task.createdAt).toDateString()
    );

    if (row) row.tasks += 1;
  });

  notes.forEach((note) => {
    if (!note.updatedAt) return;

    const row = weeklyActivity.find(
      (item) =>
        item.key === new Date(note.updatedAt).toDateString()
    );

    if (row) row.notes += 1;
  });

  const weekTasks = weeklyActivity.reduce(
    (sum, item) => sum + item.tasks,
    0
  );

  const weekNotes = weeklyActivity.reduce(
    (sum, item) => sum + item.notes,
    0
  );

  return (
    <div className="mx-auto w-full min-w-0 max-w-[1500px] space-y-4 overflow-hidden pb-8 sm:space-y-6">

      {/* Header */}

      <section className="rounded-lg border-b-4 border-accent bg-navy p-4 sm:p-8">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end lg:gap-6">
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-accent sm:text-xs">
              Edunexa Student Portal
            </p>

            <h1 className="mt-2 font-heading text-2xl font-semibold text-white sm:mt-3 sm:text-4xl">
              Welcome back
            </h1>

            <p className="mt-2 text-xs text-blue-100 sm:text-sm">
              {today}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-2 min-[420px]:grid-cols-2 lg:flex">
            <button
              onClick={() => navigate("/timetable")}
              className="inline-flex w-full items-center justify-center gap-2 rounded-md border border-white/40 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10"
            >
              <CalendarDays size={17} />
              Timetable
            </button>

            <button
              onClick={() => navigate("/notes")}
              className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-accent px-4 py-2.5 text-sm font-semibold text-navy transition hover:brightness-105"
            >
              <Plus size={17} />
              New note
            </button>
          </div>
        </div>
      </section>

      {refreshError && (
        <p
          role="alert"
          className="break-words rounded-lg bg-danger-light px-4 py-3 text-sm text-danger"
        >
          {refreshError}
        </p>
      )}

      {/* Stats */}

      <section className="grid min-w-0 grid-cols-1 gap-3 min-[380px]:grid-cols-2 sm:gap-4 xl:grid-cols-4">
        <StatCard
          title="Total Tasks"
          value={tasks.length}
          badge={`${pendingTasks} pending`}
          badgeTone="text-warning-text"
          detail="Tasks you are currently tracking"
          icon={CheckSquare}
          onOpen={() => navigate("/tasks")}
        />

        <StatCard
          title="Upcoming Exams"
          value={upcomingExams.length}
          detail="Your scheduled examinations"
          icon={CalendarDays}
          onOpen={() => navigate("/exams")}
        />

        <StatCard
          title="Assignments"
          value={assignments.length}
          badge={`${pendingAssignments} pending`}
          badgeTone="text-warning-text"
          detail={`${turnedIn} assignments submitted`}
          icon={ClipboardList}
          onOpen={() => navigate("/assignments")}
        />

        <StatCard
          title="Study Notes"
          value={notes.length}
          detail="Your saved learning resources"
          icon={BookOpen}
          onOpen={() => navigate("/notes")}
        />
      </section>

      {/* Analytics */}

      <section className="grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-3">

        {/* Assignment Progress */}

        <div className={cardClass}>
          <CardHeader
            title="Assignment Progress"
            subtitle="Your submission overview"
            onOpen={() => navigate("/assignments")}
          />

          <div className="mt-5 flex items-end justify-between gap-3 sm:mt-6">
            <div>
              <p className="text-4xl font-bold tracking-tight text-primary sm:text-5xl">
                {submittedPercentage}%
              </p>
              <p className="mt-2 text-xs text-text-secondary">
                Overall completion
              </p>
            </div>

            <div className="rounded-md bg-primary-light p-3 text-primary">
              <ClipboardList size={24} />
            </div>
          </div>

          <div className="mt-5 sm:mt-6">
            <ProgressBar percent={submittedPercentage} />
          </div>

          <div className="mt-5 space-y-5 sm:mt-6">
            {[
              {
                label: "On time",
                count: submittedAssignments,
                color: "var(--success)",
              },
              {
                label: "Pending",
                count: pendingAssignments,
                color: "var(--accent)",
              },
              {
                label: "Submitted late",
                count: lateAssignments,
                color: "var(--danger)",
              },
            ].map((item) => (
              <div key={item.label}>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="text-xs text-text-secondary sm:text-sm">
                      {item.label}
                    </span>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <span className="text-sm font-bold text-text-primary">
                      {item.count}
                    </span>
                    <span className="text-xs text-text-secondary">
                      {percentOf(item.count, assignments.length)}%
                    </span>
                  </div>
                </div>

                <ProgressBar
                  percent={percentOf(item.count, assignments.length)}
                  color={item.color}
                />
              </div>
            ))}
          </div>
        </div>

        {/* Task Status */}

        <div className={cardClass}>
          <CardHeader
            title="Task Status"
            subtitle="Breakdown of all your tasks"
          >
            <div className="flex gap-1 rounded-lg bg-page p-1">
              <button
                onClick={() => setShowPercent(false)}
                aria-label="Show counts"
                className={`flex h-8 w-8 items-center justify-center rounded-md transition ${
                  !showPercent
                    ? "bg-primary text-on-primary shadow-sm"
                    : "text-text-secondary hover:text-primary"
                }`}
              >
                <Sigma size={15} />
              </button>

              <button
                onClick={() => setShowPercent(true)}
                aria-label="Show percentages"
                className={`flex h-8 w-8 items-center justify-center rounded-md transition ${
                  showPercent
                    ? "bg-primary text-on-primary shadow-sm"
                    : "text-text-secondary hover:text-primary"
                }`}
              >
                <Percent size={15} />
              </button>
            </div>
          </CardHeader>

          <div className="relative mx-auto mt-4 h-48 w-full max-w-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={donutData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={65}
                  outerRadius={85}
                  paddingAngle={donutHasData ? 4 : 0}
                  cornerRadius={5}
                  stroke="none"
                >
                  {donutData.map((item) => (
                    <Cell key={item.name} fill={item.color} />
                  ))}
                </Pie>

                {donutHasData && (
                  <Tooltip
                    content={pillTooltip(
                      (row) =>
                        `${row.name}: ${row.value} (${percentOf(
                          row.value,
                          tasks.length
                        )}%)`
                    )}
                  />
                )}
              </PieChart>
            </ResponsiveContainer>

            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-3xl font-bold tracking-tight text-text-primary sm:text-4xl">
                {tasks.length}
              </span>
              <span className="mt-1 text-xs text-text-secondary">
                Total tasks
              </span>
            </div>
          </div>

          <div className="mt-5 space-y-4">
            {taskStatusData.map((item) => (
              <div key={item.name}>
                <div className="mb-2 flex items-center justify-between gap-2 text-xs">
                  <span className="flex min-w-0 items-center gap-2 text-text-secondary">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: item.color }}
                    />
                    {item.name}
                  </span>

                  <span className="shrink-0 font-bold text-text-primary">
                    {showPercent
                      ? `${percentOf(item.value, tasks.length)}%`
                      : `${item.value}/${tasks.length}`}
                  </span>
                </div>

                <ProgressBar
                  percent={percentOf(item.value, tasks.length)}
                  color={item.color}
                />
              </div>
            ))}
          </div>
        </div>

        {/* Weekly Activity */}

        <div className={cardClass}>
          <CardHeader
            title="Weekly Activity"
            subtitle="Your activity over the last 7 days"
          >
            <span className="hidden rounded-lg bg-primary-light px-3 py-1.5 text-[11px] font-bold text-primary min-[400px]:inline-block">
              Last 7 days
            </span>
          </CardHeader>

          <div className="mt-5 flex flex-wrap gap-3">
            <span className="flex items-center gap-2 text-xs font-medium text-text-secondary">
              <span className="h-2.5 w-2.5 rounded-full bg-primary" />
              Tasks created
            </span>

            <span className="flex items-center gap-2 text-xs font-medium text-text-secondary">
              <span className="h-2.5 w-2.5 rounded-full bg-accent" />
              Notes updated
            </span>
          </div>

          <div className="mt-5 h-44 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={weeklyActivity}
                margin={{ top: 10, right: 8, left: -16, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="var(--text-secondary)"
                  opacity={0.2}
                />

                <XAxis
                  dataKey="label"
                  tick={{ fill: "var(--text-secondary)", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  interval="preserveStartEnd"
                />

                <YAxis
                  allowDecimals={false}
                  width={35}
                  tick={{ fill: "var(--text-secondary)", fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                />

                <Tooltip
                  cursor={{
                    stroke: "var(--text-secondary)",
                    strokeDasharray: "3 3",
                  }}
                  content={pillTooltip(
                    (row) =>
                      `${row.label}: ${row.tasks} tasks · ${row.notes} notes`
                  )}
                />

                <Line
                  type="linear"
                  dataKey="tasks"
                  stroke="var(--primary)"
                  strokeWidth={2.5}
                  dot={false}
                  activeDot={{ r: 5 }}
                />

                <Line
                  type="linear"
                  dataKey="notes"
                  stroke="var(--accent)"
                  strokeWidth={2.5}
                  dot={false}
                  activeDot={{ r: 5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-2 border-t border-border pt-5 sm:gap-3">
            <div className="rounded-md bg-primary-light p-3">
              <p className="text-[11px] font-medium text-primary sm:text-xs">
                Tasks created
              </p>
              <p className="mt-1 text-xl font-bold text-text-primary sm:text-2xl">
                {weekTasks}
              </p>
            </div>

            <div className="rounded-md bg-info-light p-3">
              <p className="text-[11px] font-medium text-info sm:text-xs">
                Notes updated
              </p>
              <p className="mt-1 text-xl font-bold text-text-primary sm:text-2xl">
                {weekNotes}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Activities */}

      <section className="grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-3">

        {/* Fees Overview */}

        <div className={cardClass}>
          <CardHeader
            title="My Fees"
            subtitle="Your college fee payment overview"
            onOpen={() => navigate("/fees")}
          />

          {feesLoading ? (
            <div className="mt-6 space-y-4">
              <div className="h-20 animate-pulse rounded-md bg-border" />
              <div className="h-12 animate-pulse rounded-md bg-border" />
              <div className="h-12 animate-pulse rounded-md bg-border" />
            </div>
          ) : feesError ? (
            <div className="mt-6 text-center">
              <EmptyState icon={AlertCircle} message="Fees could not be loaded." />
              <button
                onClick={loadFees}
                className="text-sm font-semibold text-primary underline underline-offset-4"
              >
                Try again
              </button>
            </div>
          ) : (
            <>
              <div className="mt-6 rounded-md border border-primary/10 bg-primary-light p-3 sm:p-4">
                <p className="text-xs font-semibold text-primary">
                  REMAINING BALANCE
                </p>

                <p className="mt-2 break-words text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">
                  {currency(fees.remainingBalance)}
                </p>
              </div>

              <div className="mt-6 space-y-5">
                <div>
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="text-xs text-text-secondary sm:text-sm">
                      Total Assigned
                    </span>
                    <span className="break-all text-right text-xs font-bold text-text-primary sm:text-sm">
                      {currency(fees.totalAssigned)}
                    </span>
                  </div>
                </div>

                <div>
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="text-xs text-text-secondary sm:text-sm">
                      Total Paid
                    </span>
                    <span className="break-all text-right text-xs font-bold text-success sm:text-sm">
                      {currency(fees.totalPaid)}
                    </span>
                  </div>
                  <ProgressBar
                    percent={percentOf(
                      fees.totalPaid,
                      fees.totalAssigned
                    )}
                    color="var(--success)"
                  />
                </div>
              </div>

              <button
                onClick={() => navigate("/fees")}
                className="mt-7 inline-flex w-full items-center justify-center gap-2 rounded-md bg-primary px-3 py-3 text-xs font-semibold text-on-primary transition hover:bg-primary-hover sm:px-4 sm:text-sm"
              >
                <Wallet size={16} />
                View Fee Details
                <ArrowRight size={15} />
              </button>
            </>
          )}
        </div>

        {/* Study Activities */}

        <div className={cardClass}>
          <CardHeader
            title="My Study Activities"
            subtitle="Your recently created tasks"
            onOpen={() => navigate("/tasks")}
          />

          <div className="mt-5">
            {recentTasks.length === 0 ? (
              <EmptyState
                icon={CheckSquare}
                message="No tasks available yet."
              />
            ) : (
              <div className="divide-y divide-border">
                {recentTasks.map((task) => (
                  <div
                    key={task._id}
                    className="flex min-w-0 flex-wrap items-center justify-between gap-2 py-4 first:pt-0 last:pb-0 sm:flex-nowrap sm:gap-3"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-primary-light text-primary">
                        <CheckSquare size={17} />
                      </div>

                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-text-primary">
                          {task.title}
                        </p>

                        <p className="mt-1 text-xs text-text-secondary">
                          Due {formatDate(task.dueDate)}
                        </p>
                      </div>
                    </div>

                    <StatusBadge status={task.status} />
                  </div>
                ))}
              </div>
            )}
          </div>

          {recentTasks.length > 0 && (
            <button
              onClick={() => navigate("/tasks")}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-md border border-border py-2.5 text-xs font-semibold text-text-secondary transition hover:border-primary hover:text-primary"
            >
              View all tasks
              <ArrowRight size={14} />
            </button>
          )}
        </div>

        {/* Exams */}

        <div className={cardClass}>
          <CardHeader
            title="Examination Schedule"
            subtitle="Your upcoming examinations"
            onOpen={() => navigate("/exams")}
          />

          <div className="mt-5">
            {nextExams.length === 0 ? (
              <EmptyState
                icon={CalendarClock}
                message="No upcoming exams scheduled."
              />
            ) : (
              <div className="divide-y divide-border">
                {nextExams.map((exam) => {
                  const date = new Date(exam.examDate);
                  const valid = !Number.isNaN(date.getTime());

                  return (
                    <div
                      key={exam._id}
                      className="flex min-w-0 items-center gap-3 py-4 first:pt-0 last:pb-0"
                    >
                      <div className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-md bg-primary text-on-primary">
                        <span className="text-[10px] font-bold uppercase">
                          {valid
                            ? date.toLocaleDateString("en-US", {
                                month: "short",
                              })
                            : "--"}
                        </span>

                        <span className="text-lg font-bold leading-tight">
                          {valid ? date.getDate() : "--"}
                        </span>
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-text-primary">
                          {exam.title}
                        </p>

                        <p className="mt-1 truncate text-xs text-text-secondary">
                          {exam.subject || "General"} ·{" "}
                          {exam.startTime || "Time not set"}
                        </p>
                      </div>

                      <CalendarDays
                        size={17}
                        className="shrink-0 text-primary"
                      />
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Assignment Noticeboard */}

      <section className={cardClass}>
        <CardHeader
          title="Assignment Noticeboard"
          subtitle="Monitor your assignment submission progress"
          onOpen={() => navigate("/assignments")}
        />

        <div className="mt-5 grid min-w-0 grid-cols-1 gap-5 md:mt-6 md:grid-cols-2 md:items-center md:gap-6">
          <div>
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs font-semibold text-text-primary sm:text-sm">
                Submission progress
              </p>

              <p className="text-sm font-bold text-primary">
                {submittedPercentage}%
              </p>
            </div>

            <div className="mt-3">
              <ProgressBar percent={submittedPercentage} />
            </div>

            <p className="mt-3 text-xs text-text-secondary">
              {turnedIn} of {assignments.length} assignments submitted
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-3">
            <div className="rounded-md border border-warning/15 bg-warning-light p-3">
              <Clock3 size={19} className="text-warning-text" />

              <p className="mt-2 text-xl font-bold text-text-primary sm:mt-3 sm:text-2xl">
                {pendingAssignments}
              </p>

              <p className="mt-1 text-xs font-medium text-text-secondary">
                Pending
              </p>
            </div>

            <div className="rounded-md border border-success/15 bg-success-light p-3">
              <CircleCheck size={19} className="text-success" />

              <p className="mt-2 text-xl font-bold text-text-primary sm:mt-3 sm:text-2xl">
                {submittedAssignments}
              </p>

              <p className="mt-1 text-xs font-medium text-text-secondary">
                On time
              </p>
            </div>

            <div className="rounded-md border border-danger/15 bg-danger-light p-3">
              <AlertCircle size={19} className="text-danger" />

              <p className="mt-2 text-xl font-bold text-text-primary sm:mt-3 sm:text-2xl">
                {lateAssignments}
              </p>

              <p className="mt-1 text-xs font-medium text-text-secondary">
                Submitted late
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Study Resources */}

      <section className={cardClass}>
        <CardHeader
          title="Study Resources"
          subtitle="Recently updated notes and learning materials"
          onOpen={() => navigate("/notes")}
        />

        <div className="mt-5">
          {recentNotes.length === 0 ? (
            <EmptyState
              icon={NotebookPen}
              message="No saved study resources yet."
            />
          ) : (
            <div className="grid min-w-0 grid-cols-1 gap-3 min-[420px]:grid-cols-2 xl:grid-cols-4">
              {recentNotes.map((note) => (
                <button
                  key={note._id}
                  onClick={() => navigate("/notes")}
                  className="group min-w-0 rounded-md border border-border bg-page/50 p-4 text-left transition duration-200 hover:border-primary/40 hover:bg-surface hover:shadow-md"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex h-10 w-10 items-center justify-center rounded-md bg-primary-light text-primary transition group-hover:bg-primary group-hover:text-on-primary">
                      <FileText size={19} />
                    </div>

                    <ArrowUpRight
                      size={17}
                      className="text-text-secondary transition group-hover:text-primary"
                    />
                  </div>

                  <h3 className="mt-4 truncate text-sm font-bold text-text-primary">
                    {note.title}
                  </h3>

                  <p className="mt-1 text-xs font-medium text-primary">
                    {note.subject || "General"}
                  </p>

                  <p className="mt-3 line-clamp-2 min-h-10 break-words text-xs leading-5 text-text-secondary">
                    {note.content || "No description available."}
                  </p>

                  <div className="mt-4 flex items-center gap-1.5 border-t border-border pt-3 text-[11px] text-text-secondary">
                    <Clock3 size={12} />
                    Updated {formatDate(note.updatedAt)}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Footer */}

      <footer className="flex min-w-0 flex-col justify-between gap-4 border-t border-border pt-5 sm:flex-row sm:items-center">
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-md bg-primary text-on-primary">
            <GraduationCap size={19} />
          </div>

          <div>
            <p className="text-sm font-bold text-text-primary">
              Edunexa
            </p>
            <p className="text-[11px] text-text-secondary">
              Manage · Learn · Grow
            </p>
          </div>
        </div>

        <button
          onClick={handleRefresh}
          disabled={refreshing}
          className="inline-flex w-full items-center justify-center gap-2 rounded-md border border-border bg-surface px-4 py-2.5 text-xs font-semibold text-text-secondary transition hover:border-primary hover:bg-primary-light hover:text-primary disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
        >
          <RefreshCw
            size={14}
            className={refreshing ? "animate-spin" : ""}
          />
          {refreshing ? "Updating..." : "Refresh dashboard"}
        </button>
      </footer>
    </div>
  );
}

export default Dashboard;
