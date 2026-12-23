import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  CalendarDays,
  AlertCircle,
  RefreshCw,
  AlertTriangle,
  SlidersHorizontal,
  MoreVertical,
  ListTodo,
  Clock3,
  CircleCheck,
  CircleDashed,
  Flag,
  Check,
  RotateCcw,
} from "lucide-react";
import api from "../lib/api";

const initialForm = {
  title: "",
  description: "",
  priority: "medium",
  status: "pending",
  dueDate: "",
};

const COLUMNS = [
  {
    key: "pending",
    title: "To Do",
    subtitle: "Tasks waiting to start",
    icon: CircleDashed,
    color: "text-slate-500",
    bg: "bg-slate-100",
    accent: "border-t-slate-400",
  },
  {
    key: "in-progress",
    title: "In Progress",
    subtitle: "Currently working on",
    icon: Clock3,
    color: "text-orange-600",
    bg: "bg-orange-50",
    accent: "border-t-orange-500",
  },
  {
    key: "completed",
    title: "Completed",
    subtitle: "Successfully finished",
    icon: CircleCheck,
    color: "text-emerald-600",
    bg: "bg-emerald-50",
    accent: "border-t-emerald-500",
  },
];

const priorityStyles = {
  high: "bg-red-50 text-red-600 border-red-100",
  medium: "bg-orange-50 text-orange-700 border-orange-100",
  low: "bg-blue-50 text-blue-600 border-blue-100",
};

const inputClass =
  "w-full rounded-xl border border-gray-200 bg-white px-3.5 py-3 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-orange-400 focus:ring-4 focus:ring-orange-500/10";

function getErrorMessage(error, fallback) {
  return error?.response?.data?.message || fallback;
}

// Local date string without UTC conversion
function getDateInputValue(date) {
  if (!date) return "";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "";

  const year = parsed.getFullYear();
  const month = String(parsed.getMonth() + 1).padStart(2, "0");
  const day = String(parsed.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function formatDate(date) {
  if (!date) return "No due date";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "Invalid date";

  return parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function getDueState(date, status) {
  if (!date || status === "completed") return null;

  const due = new Date(date);
  const today = new Date();

  if (Number.isNaN(due.getTime())) return null;

  due.setHours(0, 0, 0, 0);
  today.setHours(0, 0, 0, 0);

  if (due < today) return "overdue";
  if (due.getTime() === today.getTime()) return "today";

  return null;
}

function StatCard({ icon: Icon, label, value, color, bg }) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-gray-500 sm:text-sm">
            {label}
          </p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-gray-900">
            {value}
          </p>
        </div>

        <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${bg} ${color}`}>
          <Icon size={21} />
        </div>
      </div>
    </div>
  );
}

function TaskModal({
  open,
  task,
  defaultStatus,
  saving,
  onClose,
  onSubmit,
}) {
  const [form, setForm] = useState(initialForm);
  const [formError, setFormError] = useState("");
  const titleRef = useRef(null);

  useEffect(() => {
    if (!open) return;

    setForm(
      task
        ? {
            title: task.title || "",
            description: task.description || "",
            priority: task.priority || "medium",
            status: task.status || "pending",
            dueDate: getDateInputValue(task.dueDate),
          }
        : {
            ...initialForm,
            status: defaultStatus || "pending",
          }
    );

    setFormError("");

    const timer = setTimeout(() => titleRef.current?.focus(), 100);

    return () => clearTimeout(timer);
  }, [open, task, defaultStatus]);

  useEffect(() => {
    if (!open) return;

    const handleEscape = (event) => {
      if (event.key === "Escape" && !saving) onClose();
    };

    document.addEventListener("keydown", handleEscape);

    return () => document.removeEventListener("keydown", handleEscape);
  }, [open, saving, onClose]);

  if (!open) return null;

  const updateField = (field, value) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!form.title.trim()) {
      setFormError("Please enter a task title.");
      return;
    }

    setFormError("");

    await onSubmit({
      ...form,
      title: form.title.trim(),
      description: form.description.trim(),
      dueDate: form.dueDate || null,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/60 p-3 backdrop-blur-sm sm:p-5"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) onClose();
      }}
    >
      <div className="my-auto w-full max-w-lg overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl">
        <div className="flex items-start justify-between border-b border-gray-100 px-5 py-5 sm:px-6">
          <div>
            <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
              <ListTodo size={19} />
            </div>

            <h2 className="text-lg font-bold text-gray-900">
              {task ? "Edit task" : "Create a new task"}
            </h2>

            <p className="mt-1 text-xs text-gray-500">
              Organize your study work and stay on track.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close modal"
            className="rounded-xl p-2 text-gray-400 transition hover:bg-gray-100 hover:text-gray-700 disabled:opacity-50"
          >
            <X size={19} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5 sm:p-6">
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-gray-700">
              Task title <span className="text-red-500">*</span>
            </label>

            <input
              ref={titleRef}
              required
              maxLength={120}
              value={form.title}
              onChange={(event) => updateField("title", event.target.value)}
              placeholder="e.g. Complete Mathematics Chapter 5"
              className={inputClass}
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-semibold text-gray-700">
              Description
            </label>

            <textarea
              rows={3}
              maxLength={2000}
              value={form.description}
              onChange={(event) =>
                updateField("description", event.target.value)
              }
              placeholder="Add some details about this task..."
              className={`${inputClass} resize-none`}
            />

            <p className="mt-1 text-right text-[11px] text-gray-400">
              {form.description.length}/2000
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-gray-700">
                Status
              </label>

              <select
                value={form.status}
                onChange={(event) => updateField("status", event.target.value)}
                className={inputClass}
              >
                <option value="pending">To Do</option>
                <option value="in-progress">In Progress</option>
                <option value="completed">Completed</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-semibold text-gray-700">
                Priority
              </label>

              <select
                value={form.priority}
                onChange={(event) =>
                  updateField("priority", event.target.value)
                }
                className={inputClass}
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-semibold text-gray-700">
              Due date
            </label>

            <input
              type="date"
              value={form.dueDate}
              onChange={(event) =>
                updateField("dueDate", event.target.value)
              }
              className={inputClass}
            />
          </div>

          {formError && (
            <p className="rounded-xl border border-red-100 bg-red-50 px-3 py-2.5 text-sm text-red-600">
              {formError}
            </p>
          )}

          <div className="flex flex-col-reverse gap-2 border-t border-gray-100 pt-4 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-xl border border-gray-200 px-5 py-2.5 text-sm font-semibold text-gray-600 transition hover:bg-gray-50 disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving}
              className="flex items-center justify-center gap-2 rounded-xl bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving && (
                <RefreshCw size={15} className="animate-spin" />
              )}

              {saving
                ? "Saving..."
                : task
                  ? "Save changes"
                  : "Create task"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function DeleteModal({ task, deleting, onClose, onConfirm }) {
  useEffect(() => {
    if (!task) return;

    const handleEscape = (event) => {
      if (event.key === "Escape" && !deleting) onClose();
    };

    document.addEventListener("keydown", handleEscape);

    return () => document.removeEventListener("keydown", handleEscape);
  }, [task, deleting, onClose]);

  if (!task) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !deleting) onClose();
      }}
    >
      <div className="w-full max-w-sm rounded-2xl border border-gray-200 bg-white p-6 shadow-2xl">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-600">
          <AlertTriangle size={26} />
        </div>

        <div className="mt-5 text-center">
          <h2 className="text-lg font-bold text-gray-900">
            Delete this task?
          </h2>

          <p className="mt-2 break-words text-sm leading-6 text-gray-500">
            Are you sure you want to delete{" "}
            <span className="font-semibold text-gray-800">
              "{task.title}"
            </span>
            ? This action cannot be undone.
          </p>
        </div>

        <div className="mt-6 flex gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={deleting}
            className="flex-1 rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-600 hover:bg-gray-50 disabled:opacity-50"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={onConfirm}
            disabled={deleting}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700 disabled:opacity-60"
          >
            {deleting && <RefreshCw size={14} className="animate-spin" />}
            {deleting ? "Deleting..." : "Delete"}
          </button>
        </div>
      </div>
    </div>
  );
}

function TaskCard({
  task,
  onEdit,
  onDelete,
  onStatusChange,
  updating,
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!menuOpen) return;

    const handleOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutside);

    return () => document.removeEventListener("mousedown", handleOutside);
  }, [menuOpen]);

  const dueState = getDueState(task.dueDate, task.status);

  return (
    <article className="group rounded-2xl border border-gray-200 bg-white p-4 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-orange-200 hover:shadow-md">
      <div className="flex items-start justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-bold capitalize ${priorityStyles[task.priority] || priorityStyles.medium}`}
          >
            <Flag size={11} />
            {task.priority || "medium"}
          </span>

          {dueState === "overdue" && (
            <span className="rounded-lg bg-red-50 px-2 py-1 text-[10px] font-bold text-red-600">
              Overdue
            </span>
          )}

          {dueState === "today" && (
            <span className="rounded-lg bg-orange-50 px-2 py-1 text-[10px] font-bold text-orange-600">
              Due today
            </span>
          )}
        </div>

        <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={() => setMenuOpen((value) => !value)}
            aria-label="Task options"
            aria-expanded={menuOpen}
            className="rounded-lg p-1.5 text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
          >
            <MoreVertical size={17} />
          </button>

          {menuOpen && (
            <div className="absolute right-0 top-8 z-20 w-36 rounded-xl border border-gray-200 bg-white p-1.5 shadow-xl">
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onEdit(task);
                }}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-gray-700 hover:bg-orange-50 hover:text-orange-600"
              >
                <Pencil size={14} />
                Edit task
              </button>

              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onDelete(task);
                }}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50"
              >
                <Trash2 size={14} />
                Delete task
              </button>
            </div>
          )}
        </div>
      </div>

      <h3
        className={`mt-3 break-words text-sm font-bold leading-6 ${
          task.status === "completed"
            ? "text-gray-400 line-through"
            : "text-gray-900"
        }`}
      >
        {task.title}
      </h3>

      {task.description && (
        <p className="mt-1.5 line-clamp-3 break-words text-xs leading-5 text-gray-500">
          {task.description}
        </p>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-3">
        <span
          className={`flex items-center gap-1.5 text-[11px] font-medium ${
            dueState === "overdue"
              ? "text-red-500"
              : "text-gray-500"
          }`}
        >
          <CalendarDays size={13} />
          {formatDate(task.dueDate)}
        </span>

        <select
          value={task.status || "pending"}
          disabled={updating}
          onChange={(event) =>
            onStatusChange(task, event.target.value)
          }
          aria-label={`Change status for ${task.title}`}
          className="max-w-[125px] rounded-lg border border-gray-200 bg-gray-50 px-2 py-1.5 text-[11px] font-semibold text-gray-700 outline-none transition focus:border-orange-400 disabled:opacity-50"
        >
          <option value="pending">To Do</option>
          <option value="in-progress">In Progress</option>
          <option value="completed">Completed</option>
        </select>
      </div>
    </article>
  );
}

function EmptyColumn({ onCreate }) {
  return (
    <div className="rounded-xl border border-dashed border-gray-200 bg-white/60 px-4 py-8 text-center">
      <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-gray-100 text-gray-400">
        <ListTodo size={19} />
      </div>

      <p className="mt-3 text-xs font-semibold text-gray-500">
        No tasks here
      </p>

      <button
        type="button"
        onClick={onCreate}
        className="mt-2 text-xs font-bold text-orange-600 hover:text-orange-700"
      >
        + Add a task
      </button>
    </div>
  );
}

function Tasks() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [filterOpen, setFilterOpen] = useState(false);
  const filterRef = useRef(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [defaultStatus, setDefaultStatus] = useState("pending");
  const [saving, setSaving] = useState(false);

  const [deleteTask, setDeleteTask] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [updatingId, setUpdatingId] = useState(null);
  const [notice, setNotice] = useState(null);
  const noticeTimer = useRef(null);

  const showNotice = useCallback((message, type = "success") => {
    setNotice({ message, type });

    if (noticeTimer.current) {
      clearTimeout(noticeTimer.current);
    }

    noticeTimer.current = setTimeout(() => {
      setNotice(null);
    }, 3500);
  }, []);

  useEffect(() => {
    return () => {
      if (noticeTimer.current) clearTimeout(noticeTimer.current);
    };
  }, []);

  const loadTasks = useCallback(async (silent = false) => {
    try {
      if (silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      const response = await api.get("/tasks");
      const result = response.data.data || [];

      setTasks(Array.isArray(result) ? result : []);
    } catch (err) {
      const message = getErrorMessage(err, "Failed to load tasks.");
      setError(message);

      if (silent) showNotice(message, "error");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [showNotice]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  useEffect(() => {
    const handleOutside = (event) => {
      if (filterRef.current && !filterRef.current.contains(event.target)) {
        setFilterOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutside);

    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const today = new Date();

  const formattedToday = today.toLocaleDateString("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  const counts = useMemo(() => {
    const pending = tasks.filter(
      (task) => (task.status || "pending") === "pending"
    ).length;

    const inProgress = tasks.filter(
      (task) => task.status === "in-progress"
    ).length;

    const completed = tasks.filter(
      (task) => task.status === "completed"
    ).length;

    const overdue = tasks.filter(
      (task) => getDueState(task.dueDate, task.status) === "overdue"
    ).length;

    return {
      total: tasks.length,
      pending,
      inProgress,
      completed,
      overdue,
    };
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    const query = search.trim().toLowerCase();

    return tasks.filter((task) => {
      const matchesSearch =
        !query ||
        (task.title || "").toLowerCase().includes(query) ||
        (task.description || "").toLowerCase().includes(query);

      const matchesPriority =
        priorityFilter === "all" ||
        task.priority === priorityFilter;

      return matchesSearch && matchesPriority;
    });
  }, [tasks, search, priorityFilter]);

  const openCreateModal = (status = "pending") => {
    setEditingTask(null);
    setDefaultStatus(status);
    setModalOpen(true);
  };

  const openEditModal = (task) => {
    setEditingTask(task);
    setDefaultStatus(task.status || "pending");
    setModalOpen(true);
  };

  const closeModal = useCallback(() => {
    if (saving) return;

    setModalOpen(false);
    setEditingTask(null);
  }, [saving]);

  const handleSubmit = async (payload) => {
    try {
      setSaving(true);

      if (editingTask) {
        const response = await api.patch(
          `/tasks/${editingTask._id}`,
          payload
        );

        const updatedTask =
          response.data.data || response.data.task || null;

        setTasks((previous) =>
          previous.map((task) =>
            task._id === editingTask._id
              ? updatedTask
                ? { ...task, ...updatedTask }
                : { ...task, ...payload }
              : task
          )
        );

        showNotice("Task updated successfully.");
      } else {
        await api.post("/tasks", payload);
        showNotice("Task created successfully.");
      }

      setModalOpen(false);
      setEditingTask(null);

      if (!editingTask) {
        await loadTasks(true);
      }
    } catch (err) {
      showNotice(
        getErrorMessage(err, "Unable to save task."),
        "error"
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTask) return;

    try {
      setDeleting(true);

      await api.delete(`/tasks/${deleteTask._id}`);

      setTasks((previous) =>
        previous.filter((task) => task._id !== deleteTask._id)
      );

      setDeleteTask(null);
      showNotice("Task deleted successfully.");
    } catch (err) {
      showNotice(
        getErrorMessage(err, "Unable to delete task."),
        "error"
      );
    } finally {
      setDeleting(false);
    }
  };

  const updateStatus = async (task, status) => {
    const previousStatus = task.status || "pending";

    if (previousStatus === status) return;

    setUpdatingId(task._id);

    // Update UI immediately
    setTasks((previous) =>
      previous.map((item) =>
        item._id === task._id ? { ...item, status } : item
      )
    );

    try {
      await api.patch(`/tasks/${task._id}`, { status });
      showNotice("Task status updated.");
    } catch (err) {
      // Restore previous status if request fails
      setTasks((previous) =>
        previous.map((item) =>
          item._id === task._id
            ? { ...item, status: previousStatus }
            : item
        )
      );

      showNotice(
        getErrorMessage(err, "Unable to update task status."),
        "error"
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const clearFilters = () => {
    setSearch("");
    setPriorityFilter("all");
  };

  const hasFilters = search.trim() || priorityFilter !== "all";

  return (
    <div className="mx-auto w-full min-w-0 space-y-6 pb-10">
      {/* Header */}
      <section className="relative overflow-hidden rounded-2xl bg-[#101D36] p-5 text-white shadow-sm sm:p-7">
        <div className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-orange-500/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 right-1/3 h-48 w-48 rounded-full bg-blue-500/10 blur-3xl" />

        <div className="relative flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/10 px-3 py-1.5 text-[11px] font-semibold text-orange-300">
              <ListTodo size={13} />
              STUDY PLANNER
            </div>

            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              My Tasks
            </h1>

            <p className="mt-2 max-w-lg text-sm leading-6 text-slate-300">
              Plan your work, manage priorities and keep your study goals
              moving forward.
            </p>

            <p className="mt-4 flex items-center gap-2 text-xs text-slate-400">
              <CalendarDays size={14} />
              {formattedToday}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => loadTasks(true)}
              disabled={refreshing}
              className="flex items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-4 py-3 text-sm font-semibold text-white transition hover:bg-white/15 disabled:opacity-50"
            >
              <RefreshCw
                size={16}
                className={refreshing ? "animate-spin" : ""}
              />
              Refresh
            </button>

            <button
              type="button"
              onClick={() => openCreateModal()}
              className="flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-orange-950/20 transition hover:bg-orange-600"
            >
              <Plus size={17} />
              Create task
            </button>
          </div>
        </div>
      </section>

      {/* Statistics */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
        <StatCard
          icon={ListTodo}
          label="Total tasks"
          value={counts.total}
          color="text-blue-700"
          bg="bg-blue-50"
        />

        <StatCard
          icon={CircleDashed}
          label="To do"
          value={counts.pending}
          color="text-slate-600"
          bg="bg-slate-100"
        />

        <StatCard
          icon={Clock3}
          label="In progress"
          value={counts.inProgress}
          color="text-orange-600"
          bg="bg-orange-50"
        />

        <StatCard
          icon={CircleCheck}
          label="Completed"
          value={counts.completed}
          color="text-emerald-600"
          bg="bg-emerald-50"
        />

        <StatCard
          icon={AlertCircle}
          label="Overdue"
          value={counts.overdue}
          color="text-red-600"
          bg="bg-red-50"
        />
      </section>

      {/* Board Toolbar */}
      <section className="flex flex-col gap-3 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-bold text-gray-900">
            Task board
          </h2>
          <p className="mt-0.5 text-xs text-gray-500">
            Manage all your tasks in one place.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-0 flex-1 sm:w-56 sm:flex-none">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />

            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search tasks..."
              className="w-full rounded-xl border border-gray-200 bg-gray-50 py-2.5 pl-9 pr-3 text-xs text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-orange-400 focus:bg-white sm:text-sm"
            />
          </div>

          <div className="relative" ref={filterRef}>
            <button
              type="button"
              onClick={() => setFilterOpen((value) => !value)}
              className={`flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition sm:text-sm ${
                priorityFilter !== "all"
                  ? "border-orange-300 bg-orange-50 text-orange-700"
                  : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
              }`}
            >
              <SlidersHorizontal size={15} />
              Priority
              {priorityFilter !== "all" && (
                <span className="h-1.5 w-1.5 rounded-full bg-orange-500" />
              )}
            </button>

            {filterOpen && (
              <div className="absolute right-0 z-30 mt-2 w-44 rounded-xl border border-gray-200 bg-white p-1.5 shadow-xl">
                <p className="px-2.5 py-2 text-[10px] font-bold uppercase tracking-wider text-gray-400">
                  Filter by priority
                </p>

                {["all", "high", "medium", "low"].map((priority) => (
                  <button
                    key={priority}
                    type="button"
                    onClick={() => {
                      setPriorityFilter(priority);
                      setFilterOpen(false);
                    }}
                    className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-xs font-semibold capitalize transition ${
                      priorityFilter === priority
                        ? "bg-[#101D36] text-white"
                        : "text-gray-600 hover:bg-orange-50 hover:text-orange-700"
                    }`}
                  >
                    {priority === "all" ? "All priorities" : priority}

                    {priorityFilter === priority && <Check size={14} />}
                  </button>
                ))}
              </div>
            )}
          </div>

          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="flex items-center gap-1.5 rounded-xl px-2.5 py-2.5 text-xs font-semibold text-gray-500 transition hover:bg-gray-100 hover:text-orange-600"
            >
              <RotateCcw size={13} />
              Clear
            </button>
          )}
        </div>
      </section>

      {/* Loading */}
      {loading ? (
        <div className="flex min-h-64 items-center justify-center rounded-2xl border border-gray-200 bg-white">
          <div className="text-center">
            <div className="mx-auto h-9 w-9 animate-spin rounded-full border-[3px] border-orange-100 border-t-orange-500" />
            <p className="mt-3 text-sm font-medium text-gray-500">
              Loading your tasks...
            </p>
          </div>
        </div>
      ) : error && tasks.length === 0 ? (
        <div className="rounded-2xl border border-red-100 bg-white px-5 py-14 text-center shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-red-500">
            <AlertCircle size={24} />
          </div>

          <h3 className="mt-4 font-bold text-gray-900">
            Unable to load tasks
          </h3>

          <p className="mt-1 text-sm text-gray-500">{error}</p>

          <button
            type="button"
            onClick={() => loadTasks()}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-orange-600"
          >
            <RefreshCw size={15} />
            Try again
          </button>
        </div>
      ) : (
        <>
          {/* Kanban Board */}
          <section className="grid grid-cols-1 items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
            {COLUMNS.map((column) => {
              const Icon = column.icon;

              const columnTasks = filteredTasks.filter(
                (task) =>
                  (task.status || "pending") === column.key
              );

              return (
                <div
                  key={column.key}
                  className={`min-w-0 overflow-hidden rounded-2xl border border-gray-200 border-t-[3px] bg-gray-50/70 ${column.accent}`}
                >
                  {/* Column Header */}
                  <div className="flex items-center justify-between gap-2 border-b border-gray-200/70 bg-white px-4 py-4">
                    <div className="flex min-w-0 items-center gap-3">
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${column.bg} ${column.color}`}
                      >
                        <Icon size={18} />
                      </div>

                      <div className="min-w-0">
                        <h3 className="text-sm font-bold text-gray-900">
                          {column.title}
                        </h3>

                        <p className="mt-0.5 text-[10px] text-gray-400">
                          {column.subtitle}
                        </p>
                      </div>

                      <span className="rounded-lg bg-gray-100 px-2 py-1 text-[11px] font-bold text-gray-600">
                        {columnTasks.length}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => openCreateModal(column.key)}
                      title={`Add task to ${column.title}`}
                      aria-label={`Add task to ${column.title}`}
                      className="rounded-lg p-2 text-gray-400 transition hover:bg-orange-50 hover:text-orange-600"
                    >
                      <Plus size={18} />
                    </button>
                  </div>

                  {/* Cards */}
                  <div className="space-y-3 p-3">
                    {columnTasks.length === 0 ? (
                      <EmptyColumn
                        onCreate={() => openCreateModal(column.key)}
                      />
                    ) : (
                      columnTasks.map((task) => (
                        <TaskCard
                          key={task._id}
                          task={task}
                          onEdit={openEditModal}
                          onDelete={setDeleteTask}
                          onStatusChange={updateStatus}
                          updating={updatingId === task._id}
                        />
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </section>

          {/* No Search Results */}
          {filteredTasks.length === 0 && hasFilters && (
            <div className="rounded-2xl border border-gray-200 bg-white px-5 py-10 text-center shadow-sm">
              <Search size={25} className="mx-auto text-gray-300" />

              <h3 className="mt-3 text-sm font-bold text-gray-800">
                No matching tasks found
              </h3>

              <p className="mt-1 text-xs text-gray-500">
                Try changing your search or priority filter.
              </p>

              <button
                type="button"
                onClick={clearFilters}
                className="mt-4 text-xs font-bold text-orange-600 hover:text-orange-700"
              >
                Clear all filters
              </button>
            </div>
          )}
        </>
      )}

      {/* Create / Edit Modal */}
      <TaskModal
        open={modalOpen}
        task={editingTask}
        defaultStatus={defaultStatus}
        saving={saving}
        onClose={closeModal}
        onSubmit={handleSubmit}
      />

      {/* Delete Modal */}
      <DeleteModal
        task={deleteTask}
        deleting={deleting}
        onClose={() => {
          if (!deleting) setDeleteTask(null);
        }}
        onConfirm={handleDelete}
      />

      {/* Notification */}
      {notice && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-5 right-4 z-[80] flex max-w-[calc(100vw-2rem)] items-center gap-3 rounded-xl border px-4 py-3 shadow-xl sm:right-6 ${
            notice.type === "error"
              ? "border-red-100 bg-white text-red-600"
              : "border-emerald-100 bg-white text-emerald-700"
          }`}
        >
          {notice.type === "error" ? (
            <AlertCircle size={18} className="shrink-0" />
          ) : (
            <Check size={18} className="shrink-0" />
          )}

          <span className="text-xs font-semibold sm:text-sm">
            {notice.message}
          </span>

          <button
            type="button"
            onClick={() => setNotice(null)}
            aria-label="Dismiss notification"
            className="ml-1 rounded-md p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
          >
            <X size={15} />
          </button>
        </div>
      )}
    </div>
  );
}

export default Tasks;