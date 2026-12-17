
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
    const matchesSearch = task.title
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
    low: "bg-blue-50 text-blue-700",
    medium: "bg-amber-50 text-amber-700",
    high: "bg-red-50 text-red-700",
  };

  const statusStyle = {
    pending: "bg-gray-100 text-gray-700",
    "in-progress": "bg-blue-50 text-blue-700",
    completed: "bg-green-50 text-green-700",
  };

  const formatDate = (date) =>
    date
      ? new Date(date).toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
        })
      : "No due date";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 md:text-3xl">
            My Tasks
          </h1>
          <p className="mt-2 text-sm text-gray-500">
            Organize your study tasks and track your progress.
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="flex items-center gap-2 rounded-xl bg-[#087e78] px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#06635f]"
        >
          <Plus size={18} />
          Add New Task
        </button>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: "All Tasks", value: counts.all },
          { label: "Pending", value: counts.pending },
          { label: "In Progress", value: counts["in-progress"] },
          { label: "Completed", value: counts.completed },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm"
          >
            <p className="text-sm text-gray-500">{item.label}</p>
            <p className="mt-2 text-2xl font-bold text-gray-900">
              {item.value}
            </p>
          </div>
        ))}
      </div>

      {/* Search and Filters */}
      <div className="flex flex-col gap-4 rounded-2xl border border-gray-100 bg-white p-4 shadow-sm md:flex-row md:items-center md:justify-between">
        <div className="relative w-full md:max-w-sm">
          <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
          />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search tasks..."
            className="w-full rounded-xl border border-gray-200 py-3 pl-10 pr-4 text-sm outline-none focus:border-[#087e78]"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {["all", "pending", "in-progress", "completed"].map((item) => (
            <button
              key={item}
              onClick={() => setFilter(item)}
              className={`rounded-lg px-3 py-2 text-xs font-semibold capitalize ${
                filter === item
                  ? "bg-[#087e78] text-white"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              {item === "in-progress" ? "In Progress" : item}
            </button>
          ))}
        </div>
      </div>

      {/* Task List */}
      <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="font-bold text-gray-900">Your Tasks</h2>
          <button
            onClick={loadTasks}
            className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
            title="Refresh tasks"
          >
            <RefreshCw size={17} />
          </button>
        </div>

        {loading ? (
          <div className="flex justify-center py-12">
            <div className="h-9 w-9 animate-spin rounded-full border-4 border-gray-200 border-t-[#087e78]" />
          </div>
        ) : error ? (
          <div className="py-10 text-center">
            <AlertCircle className="mx-auto text-red-500" size={32} />
            <p className="mt-3 text-sm text-red-600">{error}</p>
            <button
              onClick={loadTasks}
              className="mt-3 text-sm font-semibold text-[#087e78]"
            >
              Try again
            </button>
          </div>
        ) : filteredTasks.length === 0 ? (
          <div className="py-14 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#e6f4f2] text-[#087e78]">
              <ClipboardList size={27} />
            </div>
            <h3 className="mt-4 font-semibold text-gray-800">
              {search || filter !== "all"
                ? "No matching tasks"
                : "No tasks yet"}
            </h3>
            <p className="mt-2 text-sm text-gray-400">
              Create your first task to get started.
            </p>
            {!search && filter === "all" && (
              <button
                onClick={openCreateModal}
                className="mt-5 rounded-xl bg-[#087e78] px-5 py-2.5 text-sm font-semibold text-white"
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
                className="flex flex-col gap-4 rounded-xl border border-gray-100 p-4 transition hover:border-gray-200 sm:flex-row sm:items-center sm:justify-between"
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
                    className={`mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                      task.status === "completed"
                        ? "border-green-500 bg-green-500 text-white"
                        : "border-gray-300 text-transparent"
                    }`}
                  >
                    <Check size={13} />
                  </button>

                  <div className="min-w-0">
                    <h3
                      className={`break-words text-sm font-semibold ${
                        task.status === "completed"
                          ? "text-gray-400 line-through"
                          : "text-gray-800"
                      }`}
                    >
                      {task.title}
                    </h3>

                    {task.description && (
                      <p className="mt-1 line-clamp-2 text-xs text-gray-500">
                        {task.description}
                      </p>
                    )}

                    <div className="mt-3 flex flex-wrap items-center gap-2">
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

                      <span className="flex items-center gap-1 text-xs text-gray-400">
                        <CalendarDays size={13} />
                        {formatDate(task.dueDate)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2 self-end sm:self-center">
                  <select
                    value={task.status || "pending"}
                    onChange={(e) => updateStatus(task, e.target.value)}
                    className="max-w-36 rounded-lg border border-gray-200 px-2 py-2 text-xs outline-none focus:border-[#087e78]"
                  >
                    <option value="pending">Pending</option>
                    <option value="in-progress">In Progress</option>
                    <option value="completed">Completed</option>
                  </select>

                  <button
                    onClick={() => openEditModal(task)}
                    className="rounded-lg p-2 text-gray-500 hover:bg-blue-50 hover:text-blue-600"
                    title="Edit task"
                  >
                    <Pencil size={16} />
                  </button>

                  <button
                    onClick={() => setDeleteTask(task)}
                    className="rounded-lg p-2 text-gray-500 hover:bg-red-50 hover:text-red-600"
                    title="Delete task"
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-gray-900">
                  {editingTask ? "Edit Task" : "Create New Task"}
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  Add details for your study task.
                </p>
              </div>

              <button
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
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
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#087e78]"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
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
                  className="w-full resize-none rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#087e78]"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    Priority
                  </label>
                  <select
                    value={form.priority}
                    onChange={(e) =>
                      setForm({ ...form, priority: e.target.value })
                    }
                    className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#087e78]"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    Due Date
                  </label>
                  <input
                    type="date"
                    value={form.dueDate}
                    onChange={(e) =>
                      setForm({ ...form, dueDate: e.target.value })
                    }
                    className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#087e78]"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-gray-200 px-5 py-2.5 text-sm font-semibold text-gray-600 hover:bg-gray-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-[#087e78] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#06635f] disabled:opacity-60"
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
          className="fixed inset-0 z-[60] flex items-center justify-center bg-gray-950/50 p-4 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget && !deleting) {
              setDeleteTask(null);
            }
          }}
        >
          <div className="w-full max-w-md rounded-2xl border border-gray-100 bg-white p-6 shadow-2xl">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-500">
              <AlertTriangle size={27} />
            </div>

            <div className="mt-5 text-center">
              <h2 className="text-xl font-bold text-gray-900">
                Delete this task?
              </h2>
              <p className="mt-2 text-sm leading-6 text-gray-500">
                Are you sure you want to delete{" "}
                <span className="font-semibold text-gray-800">
                  "{deleteTask.title}"
                </span>
                ? This action cannot be undone.
              </p>
            </div>

            <div className="mt-7 flex gap-3">
              <button
                disabled={deleting}
                onClick={() => setDeleteTask(null)}
                className="flex-1 rounded-xl border border-gray-200 px-4 py-3 text-sm font-semibold text-gray-600 transition hover:bg-gray-50 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                disabled={deleting}
                onClick={handleDelete}
                className="flex-1 rounded-xl bg-red-500 px-4 py-3 text-sm font-semibold text-white transition hover:bg-red-600 disabled:cursor-not-allowed disabled:opacity-60"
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
