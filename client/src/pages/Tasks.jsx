import { useEffect, useState, useRef } from "react";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  Check,
  CalendarDays,
  AlertCircle,
  RefreshCw,
  AlertTriangle,
  SlidersHorizontal,
  MoreVertical,
} from "lucide-react";
import api from "../lib/api";

const initialForm = {
  title: "",
  description: "",
  priority: "medium",
  status: "pending",
  dueDate: "",
};

// Edunexa teal card themes
const cardThemes = [
  {
    bg: "bg-[#E8F5F3]",
    border: "border-[#CDE9E5]",
    title: "text-[#087E78]",
    dotActive: "bg-[#087E78]",
    dotInactive: "bg-[#C5E5E0]",
    tagText: "text-[#087E78]",
  },
  {
    bg: "bg-[#E1F2EF]",
    border: "border-[#C5E7E1]",
    title: "text-[#075E59]",
    dotActive: "bg-[#075E59]",
    dotInactive: "bg-[#B9DFD8]",
    tagText: "text-[#075E59]",
  },
  {
    bg: "bg-[#EDF8F6]",
    border: "border-[#D5ECE7]",
    title: "text-[#0D9488]",
    dotActive: "bg-[#0D9488]",
    dotInactive: "bg-[#C9EAE4]",
    tagText: "text-[#0D9488]",
  },
  {
    bg: "bg-[#E5F4F1]",
    border: "border-[#C9E8E1]",
    title: "text-[#0F766E]",
    dotActive: "bg-[#0F766E]",
    dotInactive: "bg-[#C0E3DB]",
    tagText: "text-[#0F766E]",
  },
  {
    bg: "bg-[#EAF6F4]",
    border: "border-[#D1EAE5]",
    title: "text-[#087E78]",
    dotActive: "bg-[#087E78]",
    dotInactive: "bg-[#C9E7E2]",
    tagText: "text-[#087E78]",
  },
  {
    bg: "bg-[#E0F4F1]",
    border: "border-[#BFE7DF]",
    title: "text-[#0D8078]",
    dotActive: "bg-[#0D8078]",
    dotInactive: "bg-[#B8E2D9]",
    tagText: "text-[#0D8078]",
  },
];

const getThemeForTask = (task, index) => {
  if (task.priority === "high") return cardThemes[4];
  if (task.priority === "low") return cardThemes[0];
  if (task.status === "completed") return cardThemes[5];
  if (task.status === "in-progress") return cardThemes[2];
  return cardThemes[index % cardThemes.length];
};

const getProgressForStatus = (status) => {
  if (status === "completed") return 100;
  if (status === "in-progress") return 60;
  return 20;
};

const COLUMNS = [
  { key: "pending", title: "Todo list" },
  { key: "in-progress", title: "In Progress" },
  { key: "completed", title: "Done" },
];

function Tasks() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [filterOpen, setFilterOpen] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [form, setForm] = useState(initialForm);
  const [saving, setSaving] = useState(false);

  const [deleteTask, setDeleteTask] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [openMenuId, setOpenMenuId] = useState(null);

  const filterRef = useRef(null);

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

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (filterRef.current && !filterRef.current.contains(e.target)) {
        setFilterOpen(false);
      }
      if (!e.target.closest("[data-card-menu]")) {
        setOpenMenuId(null);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const openCreateModal = (defaultStatus = "pending") => {
    setEditingTask(null);
    setForm({ ...initialForm, status: defaultStatus });
    setModalOpen(true);
  };

  const openEditModal = (task) => {
    setOpenMenuId(null);
    setEditingTask(task);
    setForm({
      title: task.title || "",
      description: task.description || "",
      priority: task.priority || "medium",
      status: task.status || "pending",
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
    const q = search.toLowerCase();
    const matchesSearch =
      (task.title || "").toLowerCase().includes(q) ||
      (task.description || "").toLowerCase().includes(q);
    const matchesPriority =
      priorityFilter === "all" || task.priority === priorityFilter;

    return matchesSearch && matchesPriority;
  });

  const formatDate = (date) =>
    date
      ? new Date(date).toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
        })
      : "No due date";

  const today = new Date();
  const currentMonth = today.toLocaleDateString("en-US", {
    month: "long",
  });
  const formattedToday = today.toLocaleDateString("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  const inputClass =
    "w-full min-w-0 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-[#087E78] focus:ring-2 focus:ring-[#087E78]/10";

  return (
    <div className="min-h-full w-full min-w-0 space-y-6 pb-10">
      {/* Top Board Header */}
      <div className="flex flex-col gap-4 rounded-2xl border border-gray-200/80 bg-white p-4 shadow-sm sm:p-5 lg:flex-row lg:items-center lg:justify-between">
        {/* Date */}
        <div className="min-w-0">
          <h1 className="text-xl font-bold text-gray-900 sm:text-2xl">
            {currentMonth}
          </h1>
          <p className="mt-0.5 text-xs text-gray-500">
            Today is {formattedToday}
          </p>
        </div>

        {/* Center Board Title */}
        <div className="flex items-center gap-2 text-base font-medium text-gray-700 lg:text-lg">
          <span className="font-bold text-gray-900">Board</span>
          <span className="text-gray-300">—</span>
          <span className="text-sm text-gray-500 sm:text-base">
            Daily Tasks ({tasks.length})
          </span>
        </div>

        {/* Right Controls */}
        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
          <div className="relative flex-1 sm:w-48 sm:flex-none">
            <Search
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Find something..."
              className="w-full rounded-xl border border-gray-200 bg-gray-50/80 py-2.5 pl-9 pr-3 text-xs text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-[#087E78] focus:bg-white sm:text-sm"
            />
          </div>

          <div className="relative" ref={filterRef}>
            <button
              onClick={() => setFilterOpen((prev) => !prev)}
              className={`flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition sm:text-sm ${
                priorityFilter !== "all"
                  ? "border-[#087E78] bg-[#E8F5F3] text-[#087E78]"
                  : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
              }`}
            >
              <SlidersHorizontal size={15} />
              Filters
            </button>

            {filterOpen && (
              <div className="absolute right-0 z-30 mt-2 w-44 rounded-xl border border-gray-200 bg-white p-1.5 shadow-lg">
                <p className="px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                  Priority
                </p>
                {["all", "high", "medium", "low"].map((p) => (
                  <button
                    key={p}
                    onClick={() => {
                      setPriorityFilter(p);
                      setFilterOpen(false);
                    }}
                    className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium capitalize transition ${
                      priorityFilter === p
                        ? "bg-[#087E78] text-white"
                        : "text-gray-700 hover:bg-[#E8F5F3] hover:text-[#087E78]"
                    }`}
                  >
                    {p === "all" ? "All Priorities" : p}
                    {priorityFilter === p && <Check size={13} />}
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            onClick={loadTasks}
            title="Refresh tasks"
            aria-label="Refresh tasks"
            className="rounded-xl border border-gray-200 bg-white p-2.5 text-gray-600 transition hover:border-[#BFE7DF] hover:bg-[#E8F5F3] hover:text-[#087E78]"
          >
            <RefreshCw size={16} />
          </button>

          <button
            onClick={() => openCreateModal("pending")}
            className="flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#087E78] px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#075E59] sm:text-sm"
          >
            <Plus size={16} />
            Create task
          </button>
        </div>
      </div>

      {/* Loading / Error States */}
      {loading ? (
        <div className="flex justify-center py-20">
          <div className="h-9 w-9 animate-spin rounded-full border-4 border-[#D9F2EE] border-t-[#087E78]" />
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-gray-200 bg-white py-14 text-center shadow-sm">
          <AlertCircle className="mx-auto text-red-500" size={32} />
          <p className="mt-3 text-sm text-red-600">{error}</p>
          <button
            onClick={loadTasks}
            className="mt-3 text-sm font-semibold text-[#087E78] underline"
          >
            Try again
          </button>
        </div>
      ) : (
        /* Kanban Columns */
        <div className="grid grid-cols-1 items-start gap-5 md:grid-cols-2 xl:grid-cols-3">
          {COLUMNS.map((col) => {
            const colTasks = filteredTasks.filter(
              (t) => (t.status || "pending") === col.key
            );

            return (
              <section
                key={col.key}
                className="flex min-w-0 flex-col gap-3 rounded-2xl border border-gray-200/80 bg-[#F9FAFB] p-3.5 sm:p-4"
              >
                {/* Column Header */}
                <div className="flex items-center justify-between px-1 pb-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] text-[#087E78]">▸</span>
                    <h2 className="text-sm font-bold text-gray-900 sm:text-base">
                      {col.title}
                    </h2>
                    <span className="rounded-full bg-[#E8F5F3] px-2 py-0.5 text-[11px] font-semibold text-[#087E78]">
                      {colTasks.length}
                    </span>
                  </div>

                  <button
                    onClick={() => openCreateModal(col.key)}
                    title={`Add task to ${col.title}`}
                    aria-label={`Add task to ${col.title}`}
                    className="rounded-lg p-1 text-gray-500 transition hover:bg-[#E8F5F3] hover:text-[#087E78]"
                  >
                    <Plus size={18} />
                  </button>
                </div>

                {/* Cards */}
                {colTasks.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-gray-300 bg-white/60 px-4 py-8 text-center">
                    <p className="text-xs font-medium text-gray-400">
                      No tasks here
                    </p>
                    <button
                      onClick={() => openCreateModal(col.key)}
                      className="mt-2 text-xs font-semibold text-[#087E78] hover:underline"
                    >
                      + Add a task
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {colTasks.map((task, idx) => {
                      const theme = getThemeForTask(task, idx);
                      const progress = getProgressForStatus(task.status);
                      const filledDots = Math.round(progress / 10);

                      return (
                        <article
                          key={task._id}
                          className={`relative rounded-2xl border p-4 transition hover:shadow-md ${theme.bg} ${theme.border}`}
                        >
                          {/* Top Row */}
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className={`rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-medium capitalize shadow-xs ${theme.tagText}`}
                              >
                                #{task.priority || "medium"}
                              </span>
                              <span className="rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-medium text-gray-600 shadow-xs">
                                #
                                {task.status === "in-progress"
                                  ? "progress"
                                  : task.status || "pending"}
                              </span>
                            </div>

                            <div className="relative" data-card-menu>
                              <button
                                onClick={() =>
                                  setOpenMenuId(
                                    openMenuId === task._id ? null : task._id
                                  )
                                }
                                aria-label="Task options"
                                className="rounded-lg p-1 text-gray-500 transition hover:bg-white/70 hover:text-[#087E78]"
                              >
                                <MoreVertical size={16} />
                              </button>

                              {openMenuId === task._id && (
                                <div className="absolute right-0 z-20 mt-1 w-32 rounded-xl border border-gray-200 bg-white p-1 shadow-lg">
                                  <button
                                    onClick={() => openEditModal(task)}
                                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-gray-700 hover:bg-[#E8F5F3] hover:text-[#087E78]"
                                  >
                                    <Pencil size={13} />
                                    Edit
                                  </button>
                                  <button
                                    onClick={() => {
                                      setOpenMenuId(null);
                                      setDeleteTask(task);
                                    }}
                                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50"
                                  >
                                    <Trash2 size={13} />
                                    Delete
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Title */}
                          <h3
                            className={`mt-3 break-words text-sm font-bold leading-snug sm:text-[15px] ${
                              theme.title
                            } ${
                              task.status === "completed"
                                ? "line-through opacity-75"
                                : ""
                            }`}
                          >
                            {task.title}
                          </h3>

                          {/* Description */}
                          {task.description && (
                            <p className="mt-1.5 line-clamp-2 break-words text-xs leading-relaxed text-gray-600/90">
                              <span className="font-semibold">Note:</span>{" "}
                              {task.description}
                            </p>
                          )}

                          {/* Progress Bar */}
                          <div className="mt-4">
                            <div className="mb-1.5 flex items-center justify-between text-[11px] font-medium text-gray-500">
                              <span>Progress</span>
                              <span className={theme.title}>{progress}%</span>
                            </div>
                            <div className="flex items-center gap-1">
                              {Array.from({ length: 10 }).map((_, dotIdx) => (
                                <span
                                  key={dotIdx}
                                  className={`h-2.5 flex-1 rounded-full transition-colors ${
                                    dotIdx < filledDots
                                      ? theme.dotActive
                                      : theme.dotInactive
                                  }`}
                                />
                              ))}
                            </div>
                          </div>

                          {/* Footer */}
                          <div className="mt-4 flex items-center justify-between gap-2 pt-1">
                            <span className="flex items-center gap-1.5 text-[11px] font-medium text-gray-600">
                              <CalendarDays size={13} />
                              {formatDate(task.dueDate)}
                            </span>

                            <select
                              value={task.status || "pending"}
                              onChange={(e) =>
                                updateStatus(task, e.target.value)
                              }
                              aria-label={`Change status for ${task.title}`}
                              className="rounded-lg border border-black/5 bg-white/80 px-2 py-1 text-[11px] font-semibold text-gray-700 outline-none backdrop-blur-sm transition hover:bg-white focus:border-[#087E78]"
                            >
                              <option value="pending">Todo</option>
                              <option value="in-progress">In Progress</option>
                              <option value="completed">Done</option>
                            </select>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-3 backdrop-blur-xs sm:p-4">
          <div className="my-auto max-h-[94dvh] w-full max-w-lg overflow-y-auto rounded-2xl border border-gray-200 bg-white p-5 shadow-xl sm:p-6">
            <div className="mb-5 flex items-start justify-between gap-3 sm:mb-6">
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
                className="shrink-0 rounded-lg p-2 text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
                aria-label="Close modal"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-900">
                  Task Title *
                </label>
                <input
                  required
                  maxLength={120}
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="e.g. Complete Mathematics Chapter 5"
                  className={inputClass}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-900">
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

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-900">
                    Status
                  </label>
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm({ ...form, status: e.target.value })
                    }
                    className={inputClass}
                  >
                    <option value="pending">Todo list</option>
                    <option value="in-progress">In Progress</option>
                    <option value="completed">Done</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-900">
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

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-900">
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
                  className="rounded-xl border border-gray-200 px-5 py-2.5 text-sm font-semibold text-gray-600 transition hover:bg-gray-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-[#087E78] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#075E59] disabled:opacity-60"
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
          <div className="my-auto w-full max-w-md rounded-2xl border border-gray-200 bg-white p-5 shadow-2xl sm:p-6">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-600">
              <AlertTriangle size={27} />
            </div>

            <div className="mt-5 text-center">
              <h2 className="text-xl font-bold text-gray-900">
                Delete this task?
              </h2>
              <p className="mt-2 break-words text-sm leading-6 text-gray-500">
                Are you sure you want to delete{" "}
                <span className="font-semibold text-gray-900">
                  "{deleteTask.title}"
                </span>
                ? This action cannot be undone.
              </p>
            </div>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <button
                disabled={deleting}
                onClick={() => setDeleteTask(null)}
                className="flex-1 rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-600 transition hover:bg-gray-50 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                disabled={deleting}
                onClick={handleDelete}
                className="flex-1 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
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