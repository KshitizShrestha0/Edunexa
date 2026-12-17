
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  CheckSquare,
  ClipboardList,
  CalendarDays,
  Wallet,
  TrendingUp,
  TrendingDown,
  Clock,
  AlertCircle,
  RefreshCw,
  BookOpen,
  FileText,
  Plus,
} from "lucide-react";
import { getDashboardData } from "../services/dashboardService";

function StatCard({ title, value, subtitle, icon: Icon, color }) {
  return (
    <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-gray-500">{title}</p>
        <div className={`rounded-xl p-3 ${color}`}>
          <Icon size={21} />
        </div>
      </div>

      <h2 className="mt-4 text-3xl font-bold text-gray-900">
        {value}
      </h2>

      <p className="mt-1 text-xs text-gray-400">{subtitle}</p>
    </div>
  );
}

function Dashboard() {
  const navigate = useNavigate();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = async () => {
    try {
      setLoading(true);
      setError("");

      const result = await getDashboardData();
      setData(result);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Dashboard data load गर्न सकिएन।"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-gray-200 border-t-[#087e78]" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-red-100 bg-white p-8 text-center">
        <AlertCircle className="mx-auto text-red-500" size={36} />
        <h2 className="mt-3 font-semibold text-gray-900">
          Something went wrong
        </h2>
        <p className="mt-2 text-sm text-gray-500">{error}</p>
        <button
          onClick={loadDashboard}
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#087e78] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#06635f]"
        >
          <RefreshCw size={16} />
          Try Again
        </button>
      </div>
    );
  }

  const tasks = data?.tasks || [];
  const exams = data?.exams || [];
  const assignments = data?.assignments || [];
  const expenses = data?.expenses || {};
  const notes = data?.notes || [];

  const pendingTasks = tasks.filter(
    (task) => task.status === "pending"
  ).length;

  const upcomingExams = exams.filter(
    (exam) => exam.status === "upcoming"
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
        new Date(b.createdAt) - new Date(a.createdAt)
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
        new Date(b.updatedAt) - new Date(a.updatedAt)
    )
    .slice(0, 4);

  const formatDate = (date) =>
    date
      ? new Date(date).toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
        })
      : "No date";

  const formatCurrency = (amount) =>
    `NPR ${Number(amount || 0).toLocaleString("en-IN")}`;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 md:text-3xl">
            Dashboard
          </h1>
          <p className="mt-2 text-sm text-gray-500">
            Here's what's happening with your studies.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => navigate("/notes")}
            className="flex items-center gap-2 rounded-xl bg-[#087e78] px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#06635f]"
          >
            <Plus size={17} />
            Add Note
          </button>

          <button
            onClick={loadDashboard}
            className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-600 hover:bg-gray-50"
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard
          title="Total Tasks"
          value={tasks.length}
          subtitle={`${pendingTasks} pending tasks`}
          icon={CheckSquare}
          color="bg-blue-50 text-blue-600"
        />

        <StatCard
          title="Upcoming Exams"
          value={upcomingExams.length}
          subtitle="Exams to prepare for"
          icon={CalendarDays}
          color="bg-purple-50 text-purple-600"
        />

        <StatCard
          title="Total Assignments"
          value={assignments.length}
          subtitle={`${pendingAssignments} pending`}
          icon={ClipboardList}
          color="bg-orange-50 text-orange-600"
        />

        <StatCard
          title="Total Notes"
          value={notes.length}
          subtitle="Your saved study notes"
          icon={BookOpen}
          color="bg-teal-50 text-teal-600"
        />

        <StatCard
          title="Account Balance"
          value={formatCurrency(expenses.balance)}
          subtitle="Your current balance"
          icon={Wallet}
          color="bg-emerald-50 text-emerald-600"
        />
      </div>

      {/* Financial Overview */}
      <section>
        <h2 className="mb-4 text-lg font-bold text-gray-900">
          Financial Overview
        </h2>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          <StatCard
            title="Total Income"
            value={formatCurrency(expenses.totalIncome)}
            subtitle="All recorded income"
            icon={TrendingUp}
            color="bg-green-50 text-green-600"
          />

          <StatCard
            title="Total Expenses"
            value={formatCurrency(expenses.totalExpenses)}
            subtitle="All recorded expenses"
            icon={TrendingDown}
            color="bg-red-50 text-red-600"
          />

          <StatCard
            title="Pending Assignments"
            value={pendingAssignments}
            subtitle={`${submittedAssignments} submitted · ${lateAssignments} late`}
            icon={Clock}
            color="bg-amber-50 text-amber-600"
          />
        </div>
      </section>

      {/* Recent Activity */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        {/* Recent Tasks */}
        <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="font-bold text-gray-900">Recent Tasks</h2>
            <span className="text-xs text-gray-400">
              Latest activities
            </span>
          </div>

          {recentTasks.length === 0 ? (
            <p className="py-8 text-center text-sm text-gray-400">
              No tasks available yet.
            </p>
          ) : (
            <div className="space-y-4">
              {recentTasks.map((task) => (
                <div
                  key={task._id}
                  className="flex items-center justify-between gap-3 border-b border-gray-50 pb-4 last:border-0"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-gray-800">
                      {task.title}
                    </p>
                    <p className="mt-1 text-xs text-gray-400">
                      Due: {formatDate(task.dueDate)}
                    </p>
                  </div>

                  <span
                    className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium ${
                      task.status === "completed"
                        ? "bg-green-50 text-green-600"
                        : task.status === "in-progress"
                        ? "bg-blue-50 text-blue-600"
                        : "bg-amber-50 text-amber-600"
                    }`}
                  >
                    {task.status || "pending"}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Upcoming Exams */}
        <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="font-bold text-gray-900">Upcoming Exams</h2>
            <span className="text-xs text-gray-400">
              Your exam schedule
            </span>
          </div>

          {nextExams.length === 0 ? (
            <p className="py-8 text-center text-sm text-gray-400">
              No upcoming exams.
            </p>
          ) : (
            <div className="space-y-4">
              {nextExams.map((exam) => (
                <div
                  key={exam._id}
                  className="flex items-center gap-4 border-b border-gray-50 pb-4 last:border-0"
                >
                  <div className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl bg-[#e6f4f2] text-[#087e78]">
                    <span className="text-xs font-medium">
                      {new Date(exam.examDate).toLocaleDateString(
                        "en-US",
                        { month: "short" }
                      )}
                    </span>
                    <span className="text-lg font-bold">
                      {new Date(exam.examDate).getDate()}
                    </span>
                  </div>

                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-gray-800">
                      {exam.title}
                    </p>
                    <p className="mt-1 text-xs text-gray-400">
                      {exam.subject} · {exam.startTime || "Time not set"}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Recent Notes */}
      <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="font-bold text-gray-900">Recent Notes</h2>
          <span className="text-xs text-gray-400">
            Latest saved notes
          </span>
        </div>

        {recentNotes.length === 0 ? (
          <p className="py-8 text-center text-sm text-gray-400">
            No notes available yet.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {recentNotes.map((note) => (
              <div
                key={note._id}
                className="rounded-xl border border-gray-100 p-4"
              >
                <div className="flex items-start gap-3">
                  <div className="rounded-lg bg-teal-50 p-2 text-teal-600">
                    <FileText size={19} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-sm font-semibold text-gray-800">
                      {note.title}
                    </h3>
                    <p className="mt-1 text-xs text-gray-400">
                      {note.subject || "General"}
                    </p>
                  </div>
                </div>

                <p className="mt-3 line-clamp-2 text-sm text-gray-500">
                  {note.content}
                </p>

                <p className="mt-3 text-xs text-gray-400">
                  Updated: {formatDate(note.updatedAt)}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Assignment Summary */}
      <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
        <h2 className="mb-5 font-bold text-gray-900">
          Assignment Overview
        </h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl bg-amber-50 p-4">
            <p className="text-sm text-amber-700">Pending</p>
            <p className="mt-2 text-2xl font-bold text-amber-800">
              {pendingAssignments}
            </p>
          </div>

          <div className="rounded-xl bg-green-50 p-4">
            <p className="text-sm text-green-700">Submitted</p>
            <p className="mt-2 text-2xl font-bold text-green-800">
              {submittedAssignments}
            </p>
          </div>

          <div className="rounded-xl bg-red-50 p-4">
            <p className="text-sm text-red-700">Late</p>
            <p className="mt-2 text-2xl font-bold text-red-800">
              {lateAssignments}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

export default Dashboard;
