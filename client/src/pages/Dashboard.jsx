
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
  ArrowRight,
  Clock3,
  FileText,
  GraduationCap,
  NotebookPen,
  CircleCheck,
  AlertCircle,
  CalendarClock,
  ArrowUpRight,
  School,
} from "lucide-react";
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

function Heading({ title, subtitle, action, onAction }) {
  return (
    <div className="mb-5 flex min-w-0 flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h2 className="text-lg font-semibold tracking-tight text-text-primary">
          {title}
        </h2>
        {subtitle && (
          <p className="mt-1 text-sm text-text-secondary">{subtitle}</p>
        )}
      </div>

      {action && (
        <button
          onClick={onAction}
          className="inline-flex w-fit shrink-0 items-center gap-1.5 text-sm font-medium text-primary transition hover:text-primary-hover"
        >
          {action}
          <ArrowRight size={15} />
        </button>
      )}
    </div>
  );
}

function StatCard({ title, value, detail, icon: Icon }) {
  return (
    <div className="min-w-0 rounded-xl border border-border bg-surface p-4 shadow-sm transition duration-200 hover:border-primary/30 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <span className="min-w-0 text-sm font-medium text-text-secondary">
          {title}
        </span>
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-light text-primary">
          <Icon size={19} strokeWidth={1.8} />
        </div>
      </div>
      <p className="mt-4 break-words text-2xl font-semibold tracking-tight text-text-primary">
        {value}
      </p>
      <p className="mt-1 text-xs text-text-secondary">{detail}</p>
    </div>
  );
}

function EmptyState({ icon: Icon, message }) {
  return (
    <div className="flex flex-col items-center justify-center px-3 py-10 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-page text-text-secondary">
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
      className={`shrink-0 rounded-md px-2.5 py-1 text-xs font-medium ${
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
        <div className="h-48 animate-pulse rounded-2xl bg-border" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4].map((item) => (
            <div
              key={item}
              className="h-32 animate-pulse rounded-xl bg-border"
            />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-danger/20 bg-surface p-6 text-center sm:p-10">
        <AlertCircle className="mx-auto text-danger" size={30} />
        <h2 className="mt-3 font-semibold text-text-primary">
          Unable to load dashboard
        </h2>
        <p className="mt-2 break-words text-sm text-text-secondary">
          {error}
        </p>
        <button
          onClick={() => loadDashboard()}
          className="mt-5 rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-white transition hover:bg-primary-hover"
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

  const submittedPercentage = assignments.length
    ? Math.round(
        (submittedAssignments / assignments.length) * 100
      )
    : 0;

  const today = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  return (
    <div className="mx-auto w-full min-w-0 max-w-[1500px] space-y-6 pb-8 sm:space-y-8">

      {/* Welcome banner */}
      <section className="relative isolate min-w-0 overflow-hidden rounded-2xl bg-[#075e59] px-4 py-7 text-white sm:px-6 sm:py-8 md:px-9 md:py-10">
        <div className="pointer-events-none absolute -right-12 -top-24 -z-10 h-72 w-72 rounded-full border-[35px] border-white/[0.06]" />
        <div className="pointer-events-none absolute -bottom-36 right-32 -z-10 h-72 w-72 rounded-full border-[35px] border-white/[0.05]" />

        <div className="relative flex min-w-0 flex-wrap items-center justify-between gap-6">
          <div className="min-w-0 max-w-xl">
            <div className="mb-4 inline-flex max-w-full items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-medium text-teal-50">
              <School size={14} className="shrink-0" />
              <span>EDUNEX PORTAL</span>
            </div>

            <p className="text-sm text-teal-100">{today}</p>

            <h1 className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl md:text-4xl">
              Welcome back!
            </h1>

            <p className="mt-3 max-w-md text-sm leading-6 text-teal-100">
              Your learning journey continues here. Stay organized,
              keep learning and make progress every day.
            </p>

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                onClick={() => navigate("/notes")}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-[#075e59] transition hover:bg-teal-50"
              >
                <NotebookPen size={16} />
                Create note
              </button>

              <button
                onClick={() => navigate("/timetable")}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/30 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-white/10"
              >
                <CalendarDays size={16} />
                Timetable
              </button>
            </div>
          </div>

          <div className="hidden min-w-[180px] flex-col items-center justify-center rounded-2xl border border-white/15 bg-white/[0.08] p-7 lg:flex">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/10">
              <GraduationCap size={37} strokeWidth={1.4} />
            </div>
            <p className="mt-4 text-sm font-semibold">Keep learning</p>
            <p className="mt-1 text-xs text-teal-100">
              Keep moving forward
            </p>
          </div>
        </div>
      </section>

      {/* Academic overview */}
      <section className="min-w-0">
        <Heading
          title="Academic overview"
          subtitle="Your academic activities at a glance."
        />

        <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-4">
          <StatCard
            title="Total tasks"
            value={tasks.length}
            detail={`${pendingTasks} pending tasks`}
            icon={CheckSquare}
          />
          <StatCard
            title="Upcoming exams"
            value={upcomingExams.length}
            detail="Scheduled examinations"
            icon={CalendarDays}
          />
          <StatCard
            title="Assignments"
            value={assignments.length}
            detail={`${pendingAssignments} pending`}
            icon={ClipboardList}
          />
          <StatCard
            title="Study notes"
            value={notes.length}
            detail="Saved study resources"
            icon={BookOpen}
          />
        </div>
      </section>

      {/* Finance */}
      <section className="min-w-0">
        <Heading
          title="Student finance"
          subtitle="A summary of your recorded finances."
          action="Manage expenses"
          onAction={() => navigate("/expenses")}
        />

        <div className="grid min-w-0 grid-cols-1 gap-3 sm:gap-4 md:grid-cols-3">
          {[
            {
              title: "Total income",
              amount: currency(expenses.totalIncome),
              detail: "Recorded income",
              icon: TrendingUp,
              color: "bg-success-light text-success",
            },
            {
              title: "Total expenses",
              amount: currency(expenses.totalExpenses),
              detail: "Recorded spending",
              icon: TrendingDown,
              color:
                "bg-warning-light text-amber-700 dark:text-amber-300",
            },
            {
              title: "Available balance",
              amount: currency(expenses.balance),
              detail: "Current balance",
              icon: Wallet,
              color: "bg-primary-light text-primary",
            },
          ].map((item) => (
            <div
              key={item.title}
              className="flex min-w-0 items-center gap-3 rounded-xl border border-border bg-surface p-4 shadow-sm sm:gap-4 sm:p-5"
            >
              <div
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${item.color}`}
              >
                <item.icon size={20} strokeWidth={1.8} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm text-text-secondary">
                  {item.title}
                </p>
                <p className="mt-1 break-words text-lg font-semibold text-text-primary sm:text-xl">
                  {item.amount}
                </p>
                <p className="mt-1 text-xs text-text-secondary">
                  {item.detail}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Campus activity */}
      <section className="grid min-w-0 grid-cols-1 gap-4 sm:gap-5 xl:grid-cols-2">

        {/* Study activities */}
        <div className="min-w-0 rounded-xl border border-border bg-surface p-4 shadow-sm sm:p-5">
          <Heading
            title="My study activities"
            subtitle="Recently created tasks."
            action="All tasks"
            onAction={() => navigate("/tasks")}
          />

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
                  className="flex min-w-0 items-center justify-between gap-2 py-4 first:pt-0 last:pb-0 sm:gap-3"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-page text-text-secondary">
                      <CheckSquare size={17} />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-text-primary">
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

        {/* Exam schedule */}
        <div className="min-w-0 rounded-xl border border-border bg-surface p-4 shadow-sm sm:p-5">
          <Heading
            title="Examination schedule"
            subtitle="Your upcoming examinations."
            action="All exams"
            onAction={() => navigate("/exams")}
          />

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
                    <div className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl bg-primary-light text-primary">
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
                      <p className="mt-1 break-words text-xs text-text-secondary">
                        {exam.subject || "General"} ·{" "}
                        {exam.startTime || "Time not set"}
                      </p>
                    </div>
                    <CalendarDays
                      size={17}
                      className="shrink-0 text-text-secondary"
                    />
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Assignment board */}
      <section className="min-w-0 rounded-xl border border-border bg-surface p-4 shadow-sm sm:p-5">
        <Heading
          title="Assignment noticeboard"
          subtitle="Monitor your submission progress."
          action="View assignments"
          onAction={() => navigate("/assignments")}
        />

        <div className="grid min-w-0 grid-cols-1 gap-6 md:grid-cols-2 md:items-center">
          <div className="min-w-0">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-medium text-text-primary">
                Submission progress
              </p>
              <p className="shrink-0 text-sm font-semibold text-primary">
                {submittedPercentage}%
              </p>
            </div>

            <div className="mt-3 h-2 overflow-hidden rounded-full bg-page">
              <div
                className="h-full rounded-full bg-primary transition-all"
                style={{ width: `${submittedPercentage}%` }}
              />
            </div>

            <p className="mt-2 text-xs text-text-secondary">
              {submittedAssignments} of {assignments.length} assignments
              submitted
            </p>
          </div>

          <div className="grid min-w-0 grid-cols-3 gap-2 sm:gap-3">
            <div className="min-w-0 rounded-lg bg-warning-light p-2.5 sm:p-3">
              <Clock3 size={17} className="text-amber-700 dark:text-amber-300" />
              <p className="mt-3 text-xl font-semibold text-text-primary">
                {pendingAssignments}
              </p>
              <p className="mt-1 break-words text-xs text-text-secondary">
                Pending
              </p>
            </div>
            <div className="min-w-0 rounded-lg bg-success-light p-2.5 sm:p-3">
              <CircleCheck size={17} className="text-success" />
              <p className="mt-3 text-xl font-semibold text-text-primary">
                {submittedAssignments}
              </p>
              <p className="mt-1 break-words text-xs text-text-secondary">
                Submitted
              </p>
            </div>
            <div className="min-w-0 rounded-lg bg-danger-light p-2.5 sm:p-3">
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
      <section className="min-w-0">
        <Heading
          title="Study resources"
          subtitle="Recently updated notes and learning materials."
          action="Browse notes"
          onAction={() => navigate("/notes")}
        />

        {recentNotes.length === 0 ? (
          <div className="rounded-xl border border-border bg-surface">
            <EmptyState
              icon={NotebookPen}
              message="No saved study resources yet."
            />
          </div>
        ) : (
          <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-4">
            {recentNotes.map((note) => (
              <button
                key={note._id}
                onClick={() => navigate("/notes")}
                className="group min-w-0 rounded-xl border border-border bg-surface p-4 text-left shadow-sm transition duration-200 hover:border-primary/40"
              >
                <div className="flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-light text-primary">
                    <FileText size={19} />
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
                <p className="mt-4 border-t border-border pt-3 text-[11px] text-text-secondary">
                  Updated {formatDate(note.updatedAt)}
                </p>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Footer */}
      <div className="flex min-w-0 flex-col items-start justify-between gap-3 border-t border-border pt-5 sm:flex-row sm:items-center">
        <div className="flex items-center gap-2 text-xs text-text-secondary">
          <GraduationCap size={16} />
          Edunexa Campus Portal
        </div>

        <button
          onClick={() => loadDashboard(true)}
          disabled={refreshing}
          className="inline-flex items-center gap-2 text-xs font-medium text-primary transition hover:text-primary-hover disabled:opacity-50"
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
