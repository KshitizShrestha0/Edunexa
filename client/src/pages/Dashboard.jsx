
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  BookOpen,
  CalendarDays,
  CheckSquare,
  ClipboardList,
  Wallet,
  TrendingUp,
  TrendingDown,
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
  "min-w-0 rounded-3xl border border-border/60 bg-surface p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_12px_32px_rgba(15,23,42,0.05)]";

const hatchOverlay =
  "repeating-linear-gradient(135deg, rgba(255,255,255,0.32) 0px, rgba(255,255,255,0.32) 2px, transparent 2px, transparent 6px)";

const pillTooltip = (renderText) => ({ active, payload }) => {
  if (!active || !payload?.length) return null;

  return (
    <div className="rounded-full border border-border/60 bg-surface px-3 py-1.5 text-[11px] font-medium text-text-primary shadow-lg">
      {renderText(payload[0].payload)}
    </div>
  );
};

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

function CardHeader({ title, subtitle, onOpen, children }) {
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

      <div className="flex shrink-0 items-center gap-2">
        {children}

        {onOpen && (
          <button
            onClick={onOpen}
            aria-label={`Open ${title}`}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-primary-light text-primary transition hover:bg-primary hover:text-white"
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
  gradient,
  onOpen,
}) {
  return (
    <div className={`${cardClass} flex flex-col justify-between`}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary text-white shadow-sm">
            <Icon size={19} strokeWidth={1.9} />
          </span>

          <span className="text-sm font-medium leading-tight text-text-primary">
            {title}
          </span>
        </div>

        <button
          onClick={onOpen}
          aria-label={`Open ${title}`}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-light text-primary transition hover:bg-primary hover:text-white"
        >
          <ArrowUpRight size={17} />
        </button>
      </div>

      <div className="mt-5 flex items-end gap-2">
        <p className="text-5xl font-medium tracking-tight text-text-primary">
          {value}
        </p>

        {badge && (
          <span className={`mb-2 text-xs font-semibold ${badgeTone}`}>
            {badge}
          </span>
        )}
      </div>

      <div className="mt-5 flex items-center justify-between gap-2">
        <p className="min-w-0 truncate text-xs text-text-secondary">
          {detail}
        </p>

        <button
          onClick={onOpen}
          className="shrink-0 rounded-full border border-border/60 px-3 py-1.5 text-[11px] font-semibold text-text-secondary transition hover:bg-primary-light hover:text-primary"
        >
          View all
        </button>
      </div>
    </div>
  );
}

function EmptyState({ icon: Icon, message }) {
  return (
    <div className="flex flex-col items-center justify-center px-3 py-10 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary-light text-primary">
        <Icon size={21} />
      </div>
      <p className="mt-3 text-sm text-text-secondary">{message}</p>
    </div>
  );
}

function StatusBadge({ status }) {
  const styles = {
    completed: "bg-success-light text-success",
    submitted: "bg-success-light text-success",
    pending: "bg-warning-light text-amber-700 dark:text-amber-300",
    late: "bg-danger-light text-danger",
    "in-progress": "bg-info-light text-info",
  };

  const value = status || "pending";

  return (
    <span
      className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${
        styles[value] || "bg-page text-text-secondary"
      }`}
    >
      {value.replace("-", " ")}
    </span>
  );
}

function Dashboard() {
  const navigate = useNavigate();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [showPercent, setShowPercent] = useState(false);

  const loadDashboard = async (refresh = false) => {
    try {
      refresh ? setRefreshing(true) : setLoading(true);
      setError("");

      const result = await getDashboardData();
      setData(result);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Dashboard data could not be loaded."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  if (loading) {
    return (
      <div className="min-w-0 space-y-6">
        <div className="h-24 animate-pulse rounded-3xl bg-border" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4].map((item) => (
            <div
              key={item}
              className="h-44 animate-pulse rounded-3xl bg-border"
            />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="h-80 animate-pulse rounded-3xl bg-border"
            />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-3xl border border-danger/20 bg-surface p-6 text-center sm:p-10">
        <AlertCircle className="mx-auto text-danger" size={30} />
        <h2 className="mt-3 font-semibold text-text-primary">
          Unable to load dashboard
        </h2>
        <p className="mt-2 break-words text-sm text-text-secondary">
          {error}
        </p>
        <button
          onClick={() => loadDashboard()}
          className="mt-5 rounded-full bg-primary px-5 py-2.5 text-sm font-medium text-white transition hover:bg-primary-hover"
        >
          Try again
        </button>
      </div>
    );
  }

  const tasks = data?.tasks || [];
  const exams = data?.exams || [];
  const assignments = data?.assignments || [];
  const notes = data?.notes || [];
  const expenses = data?.expenses || {};

  const pendingTasks = tasks.filter(
    (item) => item.status === "pending"
  ).length;

  const completedTasks = tasks.filter(
    (item) => item.status === "completed"
  ).length;

  const inProgressTasks = tasks.filter(
    (item) => item.status === "in-progress"
  ).length;

  const upcomingExams = exams.filter(
    (item) => item.status === "upcoming"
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
        new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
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
        new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0)
    )
    .slice(0, 4);

  const submittedPercentage = percentOf(
    submittedAssignments,
    assignments.length
  );

  const today = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  const maxAssignment = Math.max(
    pendingAssignments,
    lateAssignments,
    submittedAssignments,
    1
  );

  const blockHeight = (count) => `${28 + (count / maxAssignment) * 62}%`;

  const assignmentBlocks = [
    {
      key: "pending",
      label: "Pending",
      count: pendingAssignments,
      gradient: "from-teal-400 to-teal-600",
      left: "0%",
      width: "46%",
      z: 10,
    },
    {
      key: "late",
      label: "Late",
      count: lateAssignments,
      gradient: "from-cyan-500 to-teal-700",
      left: "27%",
      width: "40%",
      z: 20,
    },
    {
      key: "submitted",
      label: "Submitted",
      count: submittedAssignments,
      gradient: "from-emerald-400 to-teal-600",
      left: "56%",
      width: "44%",
      z: 15,
    },
  ];

  const taskStatusData = [
    { name: "Completed", value: completedTasks, color: "#087E78", tint: "#BCE8E2" },
    { name: "In progress", value: inProgressTasks, color: "#14B8A6", tint: "#CCFBF1" },
    { name: "Pending", value: pendingTasks, color: "#64748B", tint: "#CBD5E1" },
  ];

  const donutHasData = taskStatusData.some((item) => item.value > 0);

  const donutData = donutHasData
    ? taskStatusData
    : [{ name: "No tasks", value: 1, color: "#E2E8F0" }];

  const weeklyActivity = Array.from({ length: 7 }, (_, index) => {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() - (6 - index));

    return {
      key: date.toDateString(),
      label: date.toLocaleDateString("en-US", { weekday: "short" }),
      tasks: 0,
      notes: 0,
    };
  });

  tasks.forEach((task) => {
    if (!task.createdAt) return;

    const row = weeklyActivity.find(
      (item) => item.key === new Date(task.createdAt).toDateString()
    );

    if (row) row.tasks += 1;
  });

  notes.forEach((note) => {
    if (!note.updatedAt) return;

    const row = weeklyActivity.find(
      (item) => item.key === new Date(note.updatedAt).toDateString()
    );

    if (row) row.notes += 1;
  });

  const weekTasks = weeklyActivity.reduce((sum, item) => sum + item.tasks, 0);
  const weekNotes = weeklyActivity.reduce((sum, item) => sum + item.notes, 0);

  const totalIncome = Number(expenses.totalIncome) || 0;
  const totalExpenses = Number(expenses.totalExpenses) || 0;
  const balance = Number(expenses.balance) || 0;
  const maxMoney = Math.max(totalIncome, totalExpenses, 1);

  return (
    <div className="mx-auto w-full min-w-0 max-w-[1500px] space-y-5 pb-8 sm:space-y-6">

      {/* Dashboard heading */}
      <div className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-primary/15 bg-primary-light px-3 py-1.5">
            <GraduationCap size={15} className="text-primary" />
            <span className="text-xs font-semibold text-primary">
              Edunexa Campus Portal
            </span>
          </div>

          <p className="text-sm text-text-secondary">{today}</p>

          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-text-primary sm:text-4xl">
            Welcome back, here's your overview
          </h1>

          <p className="mt-2 text-sm text-text-secondary">
            Keep track of your learning, tasks and academic progress.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => navigate("/timetable")}
            className="inline-flex items-center justify-center gap-2 rounded-full border border-border/60 bg-surface px-5 py-3 text-sm font-semibold text-text-primary shadow-sm transition hover:border-primary/30 hover:bg-primary-light hover:text-primary"
          >
            <CalendarDays size={16} />
            Timetable
          </button>

          <button
            onClick={() => navigate("/notes")}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-primary-hover"
          >
            <Plus size={16} />
            New note
          </button>
        </div>
      </div>

      {/* Row 1: stat cards */}
      <section className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total tasks"
          value={tasks.length}
          badge={`${pendingTasks} pending`}
          badgeTone="text-amber-600"
          detail="Tasks you are tracking"
          icon={CheckSquare}
          onOpen={() => navigate("/tasks")}
        />

        <StatCard
          title="Upcoming exams"
          value={upcomingExams.length}
          detail="Scheduled examinations"
          icon={CalendarDays}
          onOpen={() => navigate("/exams")}
        />

        <StatCard
          title="Assignments"
          value={assignments.length}
          badge={`${pendingAssignments} pending`}
          badgeTone="text-amber-600"
          detail={`${submittedAssignments} submitted so far`}
          icon={ClipboardList}
          onOpen={() => navigate("/assignments")}
        />

        <StatCard
          title="Study notes"
          value={notes.length}
          detail="Saved study resources"
          icon={BookOpen}
          onOpen={() => navigate("/notes")}
        />
      </section>

      {/* Row 2 */}
      <section className="grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-3">

        {/* Assignment progress */}
        <div className={cardClass}>
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-lg font-semibold tracking-tight text-text-primary">
                Assignment Progress
              </h2>

              <p className="mt-5 text-6xl font-semibold tracking-tight text-text-primary">
                {submittedPercentage}%
              </p>

              <p className="mt-1 text-xs text-text-secondary">
                {submittedAssignments} of {assignments.length} submitted
              </p>
            </div>

            <div className="shrink-0 space-y-2.5">
              {assignmentBlocks.map((block) => (
                <div key={block.key} className="flex items-center gap-2">
                  <span
                    className={`h-6 w-6 shrink-0 rounded-lg bg-gradient-to-br ${block.gradient}`}
                  />

                  <div className="leading-tight">
                    <p className="text-[10px] text-text-secondary">
                      {block.label}
                    </p>
                    <p className="text-sm font-semibold text-text-primary">
                      {percentOf(block.count, assignments.length)}%
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="relative mt-5 h-48">
            {assignmentBlocks.map((block) => (
              <div
                key={block.key}
                className={`absolute bottom-0 overflow-hidden rounded-2xl bg-gradient-to-br ${block.gradient} shadow-lg transition-all duration-500`}
                style={{
                  left: block.left,
                  width: block.width,
                  height: blockHeight(block.count),
                  zIndex: block.z,
                }}
              >
                <div
                  className="absolute inset-0"
                  style={{ backgroundImage: hatchOverlay }}
                />

                <div className="absolute inset-x-2 bottom-2 h-[38%] rounded-xl bg-white/15" />

                <span className="absolute left-2 top-2 rounded-md bg-white/30 px-1.5 py-0.5 text-[10px] font-semibold text-white backdrop-blur">
                  {block.count}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Task status */}
        <div className={cardClass}>
          <CardHeader title="Task Status" subtitle="Breakdown of all your tasks">
            <div className="flex gap-1 rounded-full bg-page p-1">
              <button
                onClick={() => setShowPercent(false)}
                aria-label="Show counts"
                className={`flex h-7 w-7 items-center justify-center rounded-full transition ${
                  !showPercent
                    ? "bg-primary text-white shadow"
                    : "text-text-secondary hover:text-primary"
                }`}
              >
                <Sigma size={14} />
              </button>

              <button
                onClick={() => setShowPercent(true)}
                aria-label="Show percentages"
                className={`flex h-7 w-7 items-center justify-center rounded-full transition ${
                  showPercent
                    ? "bg-primary text-white shadow"
                    : "text-text-secondary hover:text-primary"
                }`}
              >
                <Percent size={14} />
              </button>
            </div>
          </CardHeader>

          <div className="relative mx-auto mt-3 h-48 w-full max-w-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={donutData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={66}
                  outerRadius={84}
                  paddingAngle={donutHasData ? 4 : 0}
                  cornerRadius={8}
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
              <span className="text-4xl font-semibold tracking-tight text-text-primary">
                {tasks.length}
              </span>
              <span className="text-xs text-text-secondary">tasks</span>
            </div>
          </div>

          <div className="mt-4 space-y-3.5">
            {taskStatusData.map((item) => (
              <div key={item.name}>
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="text-text-secondary">{item.name}</span>

                  <span className="font-semibold text-text-primary">
                    {showPercent
                      ? `${percentOf(item.value, tasks.length)}%`
                      : `${item.value}/${tasks.length}`}
                  </span>
                </div>

                <HatchBar
                  percent={percentOf(item.value, tasks.length)}
                  color={item.color}
                  tint={item.tint}
                />
              </div>
            ))}
          </div>
        </div>

        {/* Weekly activity */}
        <div className={cardClass}>
          <CardHeader title="Weekly Activity" subtitle="Last 7 days">
            <span className="rounded-full border border-primary/15 bg-primary-light px-3 py-1.5 text-[11px] font-semibold text-primary">
              Daily
            </span>
          </CardHeader>

          <div className="mt-4 flex flex-wrap gap-2">
            <span className="flex items-center gap-1.5 rounded-full bg-page px-3 py-1 text-[11px] font-medium text-text-primary">
              <span className="h-2 w-2 rounded-full bg-primary" />
              Tasks created
            </span>

            <span className="flex items-center gap-1.5 rounded-full bg-page px-3 py-1 text-[11px] font-medium text-text-primary">
              <span className="h-2 w-2 rounded-full bg-teal-300" />
              Notes updated
            </span>
          </div>

          <div className="mt-3 h-44 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={weeklyActivity}
                margin={{ top: 10, right: 8, left: -28, bottom: 0 }}
              >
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
                  width={40}
                  tick={{ fill: "#94A3B8", fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                />

                <Tooltip
                  cursor={{ stroke: "#94A3B8", strokeDasharray: "3 3" }}
                  content={pillTooltip(
                    (row) =>
                      `${row.label}: ${row.tasks} tasks · ${row.notes} notes`
                  )}
                />

                <Line
                  type="monotone"
                  dataKey="tasks"
                  stroke="#087E78"
                  strokeWidth={2.5}
                  dot={false}
                  activeDot={{ r: 5 }}
                />

                <Line
                  type="monotone"
                  dataKey="notes"
                  stroke="#5EEAD4"
                  strokeWidth={2.5}
                  dot={false}
                  activeDot={{ r: 5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3 border-t border-border/60 pt-4">
            <div>
              <p className="text-[11px] text-text-secondary">Tasks created</p>
              <p className="mt-1 text-2xl font-semibold tracking-tight text-text-primary">
                {weekTasks}
              </p>
            </div>

            <div>
              <p className="text-[11px] text-text-secondary">Notes updated</p>
              <p className="mt-1 text-2xl font-semibold tracking-tight text-text-primary">
                {weekNotes}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Row 3 */}
      <section className="grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-3">

        {/* Student finance */}
        <div className={`${cardClass} flex flex-col`}>
          <CardHeader
            title="Student Finance"
            subtitle="A summary of your recorded finances"
            onOpen={() => navigate("/expenses")}
          />

          <p className="mt-5 text-xs text-text-secondary">Available balance</p>

          <p
            className={`mt-1 break-words text-4xl font-semibold tracking-tight ${
              balance < 0 ? "text-danger" : "text-text-primary"
            }`}
          >
            {currency(balance)}
          </p>

          <div className="my-5 h-px bg-border" />

          <div className="space-y-5">
            <div>
              <div className="mb-2 flex items-center justify-between gap-2 text-sm">
                <span className="flex items-center gap-2 text-text-secondary">
                  <TrendingUp size={14} className="text-success" />
                  Total income
                </span>
                <span className="font-semibold text-text-primary">
                  {currency(totalIncome)}
                </span>
              </div>

              <HatchBar
                percent={(totalIncome / maxMoney) * 100}
                color="#16A34A"
                tint="#BBF7D0"
              />
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between gap-2 text-sm">
                <span className="flex items-center gap-2 text-text-secondary">
                  <TrendingDown size={14} className="text-danger" />
                  Total expenses
                </span>
                <span className="font-semibold text-text-primary">
                  {currency(totalExpenses)}
                </span>
              </div>

              <HatchBar
                percent={(totalExpenses / maxMoney) * 100}
                color="#EC4899"
                tint="#FBCFE8"
              />
            </div>
          </div>

          <button
            onClick={() => navigate("/expenses")}
            className="mt-6 inline-flex w-fit items-center gap-2 rounded-full bg-primary-light px-4 py-2 text-xs font-semibold text-primary transition hover:bg-primary hover:text-white"
          >
            <Wallet size={14} />
            Manage expenses
          </button>
        </div>

        {/* Study activities */}
        <div className={cardClass}>
          <CardHeader
            title="My Study Activities"
            subtitle="Recently created tasks"
            onOpen={() => navigate("/tasks")}
          />

          <div className="mt-4">
            {recentTasks.length === 0 ? (
              <EmptyState
                icon={CheckSquare}
                message="No tasks available yet."
              />
            ) : (
              <div className="divide-y divide-border/60">
                {recentTasks.map((task) => (
                  <div
                    key={task._id}
                    className="flex min-w-0 items-center justify-between gap-2 py-3.5 first:pt-0 last:pb-0 sm:gap-3"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-light text-primary">
                        <CheckSquare size={16} />
                      </div>

                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-text-primary">
                          {task.title}
                        </p>
                        <p className="mt-0.5 text-xs text-text-secondary">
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
        </div>

        {/* Exam schedule */}
        <div className={cardClass}>
          <CardHeader
            title="Examination Schedule"
            subtitle="Your upcoming examinations"
            onOpen={() => navigate("/exams")}
          />

          <div className="mt-4">
            {nextExams.length === 0 ? (
              <EmptyState
                icon={CalendarClock}
                message="No upcoming exams scheduled."
              />
            ) : (
              <div className="divide-y divide-border/60">
                {nextExams.map((exam) => {
                  const date = new Date(exam.examDate);
                  const valid = !Number.isNaN(date.getTime());

                  return (
                    <div
                      key={exam._id}
                      className="flex min-w-0 items-center gap-3 py-3.5 first:pt-0 last:pb-0"
                    >
                      <div className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-2xl bg-primary text-white shadow-sm">
                        <span className="text-[10px] font-semibold uppercase">
                          {valid
                            ? date.toLocaleDateString("en-US", {
                                month: "short",
                              })
                            : "--"}
                        </span>
                        <span className="text-lg font-semibold leading-tight">
                          {valid ? date.getDate() : "--"}
                        </span>
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-text-primary">
                          {exam.title}
                        </p>
                        <p className="mt-0.5 break-words text-xs text-text-secondary">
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

      {/* Assignment noticeboard */}
      <section className={cardClass}>
        <CardHeader
          title="Assignment Noticeboard"
          subtitle="Monitor your submission progress"
          onOpen={() => navigate("/assignments")}
        />

        <div className="mt-5 grid min-w-0 grid-cols-1 gap-6 md:grid-cols-2 md:items-center">
          <div className="min-w-0">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-medium text-text-primary">
                Submission progress
              </p>
              <p className="shrink-0 text-sm font-semibold text-primary">
                {submittedPercentage}%
              </p>
            </div>

            <div className="mt-3">
              <HatchBar
                percent={submittedPercentage}
                color="#087E78"
                tint="#BCE8E2"
              />
            </div>

            <p className="mt-2 text-xs text-text-secondary">
              {submittedAssignments} of {assignments.length} assignments
              submitted
            </p>
          </div>

          <div className="grid min-w-0 grid-cols-3 gap-2 sm:gap-3">
            <div className="min-w-0 rounded-2xl bg-warning-light p-3">
              <Clock3 size={17} className="text-amber-700 dark:text-amber-300" />
              <p className="mt-3 text-xl font-semibold text-text-primary">
                {pendingAssignments}
              </p>
              <p className="mt-1 break-words text-xs text-text-secondary">
                Pending
              </p>
            </div>

            <div className="min-w-0 rounded-2xl bg-success-light p-3">
              <CircleCheck size={17} className="text-success" />
              <p className="mt-3 text-xl font-semibold text-text-primary">
                {submittedAssignments}
              </p>
              <p className="mt-1 break-words text-xs text-text-secondary">
                Submitted
              </p>
            </div>

            <div className="min-w-0 rounded-2xl bg-danger-light p-3">
              <AlertCircle size={17} className="text-danger" />
              <p className="mt-3 text-xl font-semibold text-text-primary">
                {lateAssignments}
              </p>
              <p className="mt-1 break-words text-xs text-text-secondary">
                Late
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Study resources */}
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
            <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-4">
              {recentNotes.map((note) => (
                <button
                  key={note._id}
                  onClick={() => navigate("/notes")}
                  className="group min-w-0 rounded-2xl border border-border/60 bg-page/50 p-4 text-left transition duration-200 hover:border-primary/40 hover:bg-surface hover:shadow-md"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-white shadow-sm">
                      <FileText size={18} />
                    </div>

                    <ArrowUpRight
                      size={17}
                      className="text-text-secondary transition group-hover:text-primary"
                    />
                  </div>

                  <h3 className="mt-4 truncate text-sm font-semibold text-text-primary">
                    {note.title}
                  </h3>

                  <p className="mt-1 text-xs text-text-secondary">
                    {note.subject || "General"}
                  </p>

                  <p className="mt-3 line-clamp-2 min-h-10 break-words text-xs leading-5 text-text-secondary">
                    {note.content || "No description available."}
                  </p>

                  <p className="mt-4 border-t border-border/60 pt-3 text-[11px] text-text-secondary">
                    Updated {formatDate(note.updatedAt)}
                  </p>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Footer */}
      <div className="flex min-w-0 flex-col items-start justify-between gap-3 pt-2 sm:flex-row sm:items-center">
        <div className="flex items-center gap-2 text-xs text-text-secondary">
          <GraduationCap size={16} className="text-primary" />
          Edunexa Campus Portal
        </div>

        <button
          onClick={() => loadDashboard(true)}
          disabled={refreshing}
          className="inline-flex items-center gap-2 rounded-full bg-primary-light px-4 py-2 text-xs font-semibold text-primary transition hover:bg-primary hover:text-white disabled:opacity-50"
        >
          <RefreshCw
            size={13}
            className={refreshing ? "animate-spin" : ""}
          />
          Update dashboard
        </button>
      </div>
    </div>
  );
}

export default Dashboard;
