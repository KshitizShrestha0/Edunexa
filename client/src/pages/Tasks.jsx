
import { useEffect, useState } from "react";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  Check,
  CalendarDays,
  ClipboardList,
  AlertCircle,
  RefreshCw,
  AlertTriangle,
} from "lucide-react";
import api from "../lib/api";

const initialForm = {
  title: "",
  description: "",
  priority: "medium",
  dueDate: "",
};

function Tasks() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [form, setForm] = useState(initialForm);
  const [saving, setSaving] = useState(false);
  const [deleteTask, setDeleteTask] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadTasks = async () => {
    try {
      setLoading(true);
      setError("");
      const response = await api.get("/tasks");
      setTasks(response.data.data || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load tasks.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTasks();
  }, []);

  const openCreateModal = () => {
    setEditingTask(null);
    setForm(initialForm);
    setModalOpen(true);
  };

  const openEditModal = (task) => {
    setEditingTask(task);
    setForm({
      title: task.title || "",
      description: task.description || "",
      priority: task.priority || "medium",
      dueDate: task.dueDate
        ? new Date(task.dueDate).toISOString().slice(0, 10)
        : "",
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return;

    try {
      setSaving(true);

      const payload = {
        ...form,
        title: form.title.trim(),
        dueDate: form.dueDate || null,
      };

      if (editingTask) {
        await api.patch(`/tasks/${editingTask._id}`, payload);
      } else {
        await api.post("/tasks", payload);
      }

      setModalOpen(false);
      setForm(initialForm);
      setEditingTask(null);
      await loadTasks();
    } catch (err) {
      alert(err.response?.data?.message || "Unable to save task.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTask) return;

    try {
      setDeleting(true);
      await api.delete(`/tasks/${deleteTask._id}`);
      setDeleteTask(null);
      await loadTasks();
    } catch (err) {
      alert(err.response?.data?.message || "Unable to delete task.");
    } finally {
      setDeleting(false);
    }
  };

  const updateStatus = async (task, status) => {
    try {
      await api.patch(`/tasks/${task._id}`, { status });
      await loadTasks();
    } catch (err) {
      alert(err.response?.data?.message || "Unable to update status.");
    }
  };

  const filteredTasks = tasks.filter((task) => {
    const matchesSearch = (task.title || "")
      .toLowerCase()
      .includes(search.toLowerCase());

    const matchesFilter =
      filter === "all" || task.status === filter;

    return matchesSearch && matchesFilter;
  });

  const counts = {
    all: tasks.length,
    pending: tasks.filter((t) => t.status === "pending").length,
    "in-progress": tasks.filter((t) => t.status === "in-progress").length,
    completed: tasks.filter((t) => t.status === "completed").length,
  };

  const priorityStyle = {
    low: "bg-info-light text-info",
    medium: "bg-warning-light text-warning",
    high: "bg-danger-light text-danger",
  };

  const statusStyle = {
    pending: "bg-page text-text-secondary",
    "in-progress": "bg-info-light text-info",
    completed: "bg-success-light text-success",
  };

  const formatDate = (date) =>
    date
      ? new Date(date).toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
        })
      : "No due date";

  const inputClass =
    "w-full min-w-0 rounded-xl border border-border bg-surface px-4 py-3 text-sm text-text-primary outline-none transition placeholder:text-text-secondary focus:border-primary focus:ring-2 focus:ring-primary/10";

  return (
    <div className="w-full min-w-0 space-y-6 pb-10">
      {/* Header */}
      <div className="flex min-w-0 flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold text-text-primary sm:text-3xl">
            My Tasks
          </h1>
          <p className="mt-2 text-sm text-text-secondary">
            Organize your study tasks and track your progress.
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="flex w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-primary-hover sm:w-auto"
        >
          <Plus size={18} />
          Add New Task
        </button>
      </div>

      {/* Statistics */}
      <div className="grid min-w-0 grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {[
          {
            label: "All Tasks",
            value: counts.all,
            icon: ClipboardList,
            color: "text-primary",
            bg: "bg-primary-light",
          },
          {
            label: "Pending",
            value: counts.pending,
            icon: CalendarDays,
            color: "text-warning",
            bg: "bg-warning-light",
          },
          {
            label: "In Progress",
            value: counts["in-progress"],
            icon: RefreshCw,
            color: "text-info",
            bg: "bg-info-light",
          },
          {
            label: "Completed",
            value: counts.completed,
            icon: Check,
            color: "text-success",
            bg: "bg-success-light",
          },
        ].map((item) => {
          const Icon = item.icon;

          return (
            <div
              key={item.label}
              className="min-w-0 rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-medium text-text-secondary sm:text-sm">
                  {item.label}
                </p>
                <div className={`rounded-xl p-2 ${item.bg} ${item.color}`}>
                  <Icon size={18} />
                </div>
              </div>
              <p className="mt-3 text-2xl font-bold text-text-primary sm:text-3xl">
                {item.value}
              </p>
            </div>
          );
        })}
      </div>

      {/* Search and Filters */}
      <div className="min-w-0 rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5">
        <div className="flex min-w-0 flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
          <div className="relative w-full min-w-0 xl:max-w-sm">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary"
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tasks..."
              className="w-full rounded-xl border border-border bg-surface py-3 pl-10 pr-4 text-sm text-text-primary outline-none transition placeholder:text-text-secondary focus:border-primary focus:ring-2 focus:ring-primary/10"
            />
          </div>

          <div className="flex w-full flex-wrap gap-2 xl:w-auto">
            {["all", "pending", "in-progress", "completed"].map((item) => (
              <button
                key={item}
                onClick={() => setFilter(item)}
                className={`flex-1 rounded-lg px-3 py-2.5 text-xs font-semibold capitalize transition sm:flex-none ${
                  filter === item
                    ? "bg-primary text-white"
                    : "bg-page text-text-secondary hover:bg-primary-light hover:text-primary"
                }`}
              >
                {item === "in-progress"
                  ? "In Progress"
                  : item === "all"
                  ? "All"
                  : item}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Task List */}
      <section className="min-w-0 rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5">
        <div className="mb-5 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-bold text-text-primary">Your Tasks</h2>
            <p className="mt-1 text-xs text-text-secondary">
              {filteredTasks.length} tasks found
            </p>
          </div>
          <button
            onClick={loadTasks}
            className="shrink-0 rounded-lg p-2 text-text-secondary transition hover:bg-page hover:text-primary"
            title="Refresh tasks"
            aria-label="Refresh tasks"
          >
            <RefreshCw size={17} />
          </button>
        </div>

        {loading ? (
          <div className="flex justify-center py-12">
            <div className="h-9 w-9 animate-spin rounded-full border-4 border-border border-t-primary" />
          </div>
        ) : error ? (
          <div className="py-10 text-center">
            <AlertCircle className="mx-auto text-danger" size={32} />
            <p className="mt-3 break-words text-sm text-danger">{error}</p>
            <button
              onClick={loadTasks}
              className="mt-3 text-sm font-semibold text-primary hover:underline"
            >
              Try again
            </button>
          </div>
        ) : filteredTasks.length === 0 ? (
          <div className="py-12 text-center sm:py-14">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-light text-primary">
              <ClipboardList size={27} />
            </div>
            <h3 className="mt-4 font-semibold text-text-primary">
              {search || filter !== "all"
                ? "No matching tasks"
                : "No tasks yet"}
            </h3>
            <p className="mt-2 text-sm text-text-secondary">
              Create your first task to get started.
            </p>
            {!search && filter === "all" && (
              <button
                onClick={openCreateModal}
                className="mt-5 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-hover"
              >
                Create Task
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {filteredTasks.map((task) => (
              <div
                key={task._id}
                className="flex min-w-0 flex-col gap-4 rounded-xl border border-border p-3 transition hover:border-primary/30 sm:p-4 lg:flex-row lg:items-center lg:justify-between"
              >
                <div className="flex min-w-0 items-start gap-3">
                  <button
                    onClick={() =>
                      updateStatus(
                        task,
                        task.status === "completed"
                          ? "pending"
                          : "completed"
                      )
                    }
                    title="Toggle completed"
                    aria-label="Toggle completed"
                    className={`mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition ${
                      task.status === "completed"
                        ? "border-success bg-success text-white"
                        : "border-border text-transparent hover:border-primary"
                    }`}
                  >
                    <Check size={13} />
                  </button>

                  <div className="min-w-0 flex-1">
                    <h3
                      className={`break-words text-sm font-semibold ${
                        task.status === "completed"
                          ? "text-text-secondary line-through"
                          : "text-text-primary"
                      }`}
                    >
                      {task.title}
                    </h3>

                    {task.description && (
                      <p className="mt-1 line-clamp-2 break-words text-xs text-text-secondary">
                        {task.description}
                      </p>
                    )}

                    <div className="mt-3 flex min-w-0 flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                          priorityStyle[task.priority] || priorityStyle.medium
                        }`}
                      >
                        {task.priority || "medium"} priority
                      </span>

                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                          statusStyle[task.status] || statusStyle.pending
                        }`}
                      >
                        {task.status || "pending"}
                      </span>

                      <span className="flex items-center gap-1 text-xs text-text-secondary">
                        <CalendarDays size={13} />
                        {formatDate(task.dueDate)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex w-full shrink-0 items-center justify-end gap-2 border-t border-border pt-3 sm:pt-0 lg:w-auto lg:border-0">
                  <select
                    value={task.status || "pending"}
                    onChange={(e) => updateStatus(task, e.target.value)}
                    aria-label={`Change status for ${task.title}`}
                    className="min-w-0 max-w-36 rounded-lg border border-border bg-surface px-2 py-2 text-xs text-text-primary outline-none focus:border-primary"
                  >
                    <option value="pending">Pending</option>
                    <option value="in-progress">In Progress</option>
                    <option value="completed">Completed</option>
                  </select>

                  <button
                    onClick={() => openEditModal(task)}
                    className="rounded-lg p-2 text-text-secondary transition hover:bg-info-light hover:text-info"
                    title="Edit task"
                    aria-label="Edit task"
                  >
                    <Pencil size={16} />
                  </button>

                  <button
                    onClick={() => setDeleteTask(task)}
                    className="rounded-lg p-2 text-text-secondary transition hover:bg-danger-light hover:text-danger"
                    title="Delete task"
                    aria-label="Delete task"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-3 sm:p-4">
          <div className="my-auto max-h-[94dvh] w-full max-w-lg overflow-y-auto rounded-2xl border border-border bg-surface p-4 shadow-xl sm:p-6">
            <div className="mb-5 flex items-start justify-between gap-3 sm:mb-6">
              <div className="min-w-0">
                <h2 className="text-xl font-bold text-text-primary">
                  {editingTask ? "Edit Task" : "Create New Task"}
                </h2>
                <p className="mt-1 text-sm text-text-secondary">
                  Add details for your study task.
                </p>
              </div>

              <button
                onClick={() => setModalOpen(false)}
                className="shrink-0 rounded-lg p-2 text-text-secondary transition hover:bg-page"
                aria-label="Close modal"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="mb-2 block text-sm font-medium text-text-primary">
                  Task Title *
                </label>
                <input
                  required
                  maxLength={120}
                  value={form.title}
                  onChange={(e) =>
                    setForm({ ...form, title: e.target.value })
                  }
                  placeholder="e.g. Complete Mathematics Chapter 5"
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
                  placeholder="Add task details..."
                  className={`${inputClass} resize-none`}
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="min-w-0">
                  <label className="mb-2 block text-sm font-medium text-text-primary">
                    Priority
                  </label>
                  <select
                    value={form.priority}
                    onChange={(e) =>
                      setForm({ ...form, priority: e.target.value })
                    }
                    className={inputClass}
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>

                <div className="min-w-0">
                  <label className="mb-2 block text-sm font-medium text-text-primary">
                    Due Date
                  </label>
                  <input
                    type="date"
                    value={form.dueDate}
                    onChange={(e) =>
                      setForm({ ...form, dueDate: e.target.value })
                    }
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="flex flex-col-reverse gap-3 pt-3 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-border px-5 py-3 text-sm font-semibold text-text-secondary transition hover:bg-page"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white transition hover:bg-primary-hover disabled:opacity-60"
                >
                  {saving
                    ? "Saving..."
                    : editingTask
                    ? "Save Changes"
                    : "Create Task"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTask && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-black/50 p-3 backdrop-blur-sm sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget && !deleting) {
              setDeleteTask(null);
            }
          }}
        >
          <div className="my-auto w-full max-w-md rounded-2xl border border-border bg-surface p-5 shadow-2xl sm:p-6">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-danger-light text-danger">
              <AlertTriangle size={27} />
            </div>

            <div className="mt-5 text-center">
              <h2 className="text-xl font-bold text-text-primary">
                Delete this task?
              </h2>
              <p className="mt-2 break-words text-sm leading-6 text-text-secondary">
                Are you sure you want to delete{" "}
                <span className="font-semibold text-text-primary">
                  "{deleteTask.title}"
                </span>
                ? This action cannot be undone.
              </p>
            </div>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <button
                disabled={deleting}
                onClick={() => setDeleteTask(null)}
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

export default Tasks;
