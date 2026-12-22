import { useEffect, useMemo, useState } from "react";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  MapPin,
  StickyNote,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  AlertCircle,
  Sun,
  Sunset,
  Moon,
  Sunrise,
} from "lucide-react";
import api from "../lib/api";

const days = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

const colors = [
  { hex: "#087E78", name: "Teal" },
  { hex: "#059669", name: "Sage" },
  { hex: "#D97706", name: "Amber" },
  { hex: "#E11D48", name: "Rose" },
  { hex: "#2563EB", name: "Sky" },
  { hex: "#7C3AED", name: "Lavender" },
  { hex: "#475569", name: "Slate" },
];

const initialForm = {
  subject: "", // Task name
  teacher: "", // Note / With whom
  day: "Monday",
  startTime: "08:00",
  endTime: "09:00",
  room: "", // Place / Room at home
  color: "#087E78",
};

function getToday() {
  return new Intl.DateTimeFormat("en-US", { weekday: "long" }).format(
    new Date()
  );
}

function toMinutes(time) {
  if (!time || !time.includes(":")) return null;
  const [hours, minutes] = time.split(":").map(Number);
  if (Number.isNaN(hours) || Number.isNaN(minutes)) return null;
  return hours * 60 + minutes;
}

function formatTime(time) {
  const mins = toMinutes(time);
  if (mins === null) return time || "";
  const hours = Math.floor(mins / 60);
  const minutes = mins % 60;
  const suffix = hours >= 12 ? "PM" : "AM";
  return `${hours % 12 || 12}:${String(minutes).padStart(2, "0")} ${suffix}`;
}

function getDurationLabel(startTime, endTime) {
  const start = toMinutes(startTime);
  const end = toMinutes(endTime);
  if (start === null || end === null || end <= start) return "";
  const diff = end - start;
  const h = Math.floor(diff / 60);
  const m = diff % 60;
  if (h && m) return `${h}h ${m}m`;
  if (h) return `${h}h`;
  return `${m}m`;
}

function getTimePeriod(startTime) {
  const mins = toMinutes(startTime);
  if (mins === null) return "Morning";
  if (mins >= 300 && mins < 720) return "Morning"; // 5:00 AM - 12:00 PM
  if (mins >= 720 && mins < 1020) return "Afternoon"; // 12:00 PM - 5:00 PM
  if (mins >= 1020 && mins < 1260) return "Evening"; // 5:00 PM - 9:00 PM
  return "Night"; // 9:00 PM - 5:00 AM
}

const periodMeta = {
  Morning: { label: "Morning", icon: Sunrise, hint: "5 AM – 12 PM" },
  Afternoon: { label: "Afternoon", icon: Sun, hint: "12 PM – 5 PM" },
  Evening: { label: "Evening", icon: Sunset, hint: "5 PM – 9 PM" },
  Night: { label: "Night", icon: Moon, hint: "9 PM onwards" },
};

function Timetable() {
  const today = useMemo(() => getToday(), []);
  const [timetables, setTimetables] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [modalError, setModalError] = useState("");
  const [search, setSearch] = useState("");
  const [selectedDay, setSelectedDay] = useState(today);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(initialForm);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");

  const loadTimetable = async () => {
    try {
      setError("");
      const response = await api.get("/timetable");
      setTimetables(response.data.timetables || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load daily routine.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTimetable();
  }, []);

  useEffect(() => {
    if (!successMessage) return;
    const timer = setTimeout(() => setSuccessMessage(""), 3000);
    return () => clearTimeout(timer);
  }, [successMessage]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        if (deleteTarget) setDeleteTarget(null);
        else if (showForm) setShowForm(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showForm, deleteTarget]);

  const countsByDay = useMemo(() => {
    return timetables.reduce((acc, item) => {
      acc[item.day] = (acc[item.day] || 0) + 1;
      return acc;
    }, {});
  }, [timetables]);

  const filteredTasks = useMemo(() => {
    const query = search.trim().toLowerCase();
    return timetables
      .filter((item) => item.day === selectedDay)
      .filter((item) =>
        !query
          ? true
          : `${item.subject} ${item.teacher} ${item.room}`
              .toLowerCase()
              .includes(query)
      )
      .sort((a, b) => (a.startTime || "").localeCompare(b.startTime || ""));
  }, [timetables, selectedDay, search]);

  const groupedTasks = useMemo(() => {
    const groups = { Morning: [], Afternoon: [], Evening: [], Night: [] };
    filteredTasks.forEach((item) => {
      groups[getTimePeriod(item.startTime)].push(item);
    });
    return Object.entries(groups).filter(([, items]) => items.length > 0);
  }, [filteredTasks]);

  const selectedDayHours = useMemo(() => {
    const mins = filteredTasks.reduce((sum, item) => {
      const s = toMinutes(item.startTime);
      const e = toMinutes(item.endTime);
      return s !== null && e !== null && e > s ? sum + (e - s) : sum;
    }, 0);
    if (mins === 0) return "0m";
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    if (h && m) return `${h}h ${m}m`;
    return h ? `${h}h` : `${m}m`;
  }, [filteredTasks]);

  const nowMinutes = useMemo(() => {
    const now = new Date();
    return now.getHours() * 60 + now.getMinutes();
  }, [selectedDay, timetables]);

  const nextTaskId = useMemo(() => {
    if (selectedDay !== today) return null;
    const upcoming = filteredTasks.find((item) => {
      const start = toMinutes(item.startTime);
      return start !== null && start > nowMinutes;
    });
    return upcoming?._id || null;
  }, [filteredTasks, selectedDay, today, nowMinutes]);

  const openAddForm = () => {
    setModalError("");
    setEditingId(null);
    setForm({ ...initialForm, day: selectedDay });
    setShowForm(true);
  };

  const openEditForm = (item) => {
    setModalError("");
    setEditingId(item._id);
    setForm({
      subject: item.subject || "",
      teacher: item.teacher || "",
      day: item.day,
      startTime: item.startTime,
      endTime: item.endTime,
      room: item.room || "",
      color: item.color || "#087E78",
    });
    setShowForm(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();

    if (form.startTime >= form.endTime) {
      setModalError("End time must be after start time.");
      return;
    }

    try {
      setSaving(true);
      setModalError("");

      if (editingId) {
        await api.patch(`/timetable/${editingId}`, form);
        setSuccessMessage("Task updated.");
      } else {
        await api.post("/timetable", form);
        setSuccessMessage("Task added to your routine.");
      }

      setShowForm(false);
      setEditingId(null);
      setForm(initialForm);
      await loadTimetable();
    } catch (err) {
      setModalError(err.response?.data?.message || "Failed to save task.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      setError("");
      await api.delete(`/timetable/${deleteTarget._id}`);
      setDeleteTarget(null);
      setSuccessMessage("Task removed.");
      await loadTimetable();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete task.");
    } finally {
      setDeleting(false);
    }
  };

  const changeDay = (direction) => {
    const index = days.indexOf(selectedDay);
    setSelectedDay(days[(index + direction + days.length) % days.length]);
  };

  const inputClass =
    "w-full rounded-xl border border-border bg-surface-secondary px-3.5 py-2.5 text-sm text-text-primary outline-none transition placeholder:text-text-muted focus:border-[#087E78] focus:bg-surface focus:ring-4 focus:ring-[#087E78]/10";

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-border border-t-[#087E78]" />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-5xl min-w-0 space-y-6 pb-12">
      {/* Toast */}
      {successMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-[70] flex items-center gap-2.5 rounded-xl border border-border bg-surface px-4 py-3 text-sm font-medium text-text-primary shadow-lg"
        >
          <CheckCircle2 size={17} className="shrink-0 text-[#087E78]" />
          <span>{successMessage}</span>
          <button
            onClick={() => setSuccessMessage("")}
            aria-label="Dismiss"
            className="ml-1 text-text-muted hover:text-text-primary"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* Header */}
      <header className="flex flex-col justify-between gap-4 border-b border-border pb-6 sm:flex-row sm:items-end">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-text-muted">
            <CalendarDays size={14} className="text-[#087E78]" />
            <span>Today is {today}</span>
            <span>•</span>
            <span>{timetables.length} weekly tasks</span>
          </div>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">
            Daily Routine
          </h1>
          <p className="mt-1 text-sm text-text-secondary">
            Organize your home tasks, chores, and personal time throughout the day.
          </p>
        </div>

        <button
          onClick={openAddForm}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#087E78] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#076B66] active:scale-[0.98]"
        >
          <Plus size={17} />
          Add Task
        </button>
      </header>

      {/* Page Error */}
      {error && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-200">
          <div className="flex items-center gap-2.5">
            <AlertCircle size={16} className="shrink-0" />
            <span>{error}</span>
          </div>
          <button onClick={() => setError("")} aria-label="Dismiss error">
            <X size={16} />
          </button>
        </div>
      )}

      {/* Day Selector */}
      <section aria-label="Day selector" className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold text-text-primary">
              Choose a Day
            </h2>
            {selectedDay !== today && (
              <button
                onClick={() => setSelectedDay(today)}
                className="rounded-lg px-2 py-0.5 text-xs font-medium text-[#087E78] transition hover:bg-[#087E78]/10"
              >
                Back to today
              </button>
            )}
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={() => changeDay(-1)}
              aria-label="Previous day"
              className="rounded-lg border border-border bg-surface p-1.5 text-text-secondary transition hover:bg-surface-secondary hover:text-text-primary"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              onClick={() => changeDay(1)}
              aria-label="Next day"
              className="rounded-lg border border-border bg-surface p-1.5 text-text-secondary transition hover:bg-surface-secondary hover:text-text-primary"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
          {days.map((day) => {
            const count = countsByDay[day] || 0;
            const active = selectedDay === day;
            const isToday = today === day;

            return (
              <button
                key={day}
                onClick={() => setSelectedDay(day)}
                aria-pressed={active}
                className={`flex flex-col justify-between rounded-xl border px-3.5 py-3 text-left transition ${
                  active
                    ? "border-[#087E78] bg-[#087E78] text-white shadow-sm"
                    : "border-border bg-surface text-text-primary hover:border-[#087E78]/40 hover:bg-surface-secondary"
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-sm font-semibold">{day.slice(0, 3)}</span>
                  {isToday && (
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        active ? "bg-white" : "bg-[#087E78]"
                      }`}
                      title="Today"
                    />
                  )}
                </div>
                <span
                  className={`mt-1.5 text-xs ${
                    active ? "text-white/80" : "text-text-muted"
                  }`}
                >
                  {count === 0
                    ? "Free day"
                    : `${count} ${count === 1 ? "task" : "tasks"}`}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Day Timeline */}
      <section className="rounded-2xl border border-border bg-surface">
        <div className="flex flex-col justify-between gap-3 border-b border-border px-4 py-4 sm:flex-row sm:items-center sm:px-6">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-semibold text-text-primary">
              {selectedDay}'s Plan
            </h2>
            {selectedDay === today && (
              <span className="rounded-md bg-[#087E78]/10 px-2 py-0.5 text-[11px] font-semibold text-[#087E78] dark:text-[#5EEAD4]">
                Today
              </span>
            )}
            <span className="text-xs text-text-muted">
              • {filteredTasks.length}{" "}
              {filteredTasks.length === 1 ? "task" : "tasks"}
              {filteredTasks.length > 0 && ` • ${selectedDayHours} planned`}
            </span>
          </div>

          <div className="relative w-full sm:w-64">
            <Search
              size={15}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-muted"
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tasks, place, notes..."
              className="w-full rounded-xl border border-border bg-surface-secondary py-2 pl-9 pr-8 text-xs text-text-primary outline-none transition placeholder:text-text-muted focus:border-[#087E78] focus:bg-surface"
            />
            {search && (
              <button
                onClick={() => setSearch("")}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-primary"
              >
                <X size={14} />
              </button>
            )}
          </div>
        </div>

        {filteredTasks.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <p className="text-sm font-medium text-text-primary">
              {search.trim()
                ? `No tasks matching "${search.trim()}"`
                : `Nothing planned for ${selectedDay}`}
            </p>
            <p className="mt-1 text-xs text-text-muted">
              {search.trim()
                ? "Try another word or clear the filter."
                : "Add chores, meals, exercise, or personal time to organize your day."}
            </p>
            <button
              onClick={search.trim() ? () => setSearch("") : openAddForm}
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface-secondary px-3.5 py-2 text-xs font-semibold text-text-primary transition hover:border-[#087E78]/50 hover:text-[#087E78]"
            >
              {search.trim() ? (
                "Clear filter"
              ) : (
                <>
                  <Plus size={14} /> Add task for {selectedDay}
                </>
              )}
            </button>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {groupedTasks.map(([period, items]) => {
              const { label, icon: PeriodIcon, hint } = periodMeta[period];

              return (
                <div key={period} className="py-2">
                  {/* Time-of-day header */}
                  <div className="flex items-center gap-2 px-4 py-2 sm:px-6">
                    <PeriodIcon size={14} className="text-[#087E78]" />
                    <span className="text-xs font-semibold uppercase tracking-wider text-text-secondary">
                      {label}
                    </span>
                    <span className="text-[11px] text-text-muted">
                      ({hint})
                    </span>
                  </div>

                  <div className="divide-y divide-border/60">
                    {items.map((item) => {
                      const accent = item.color || "#087E78";
                      const duration = getDurationLabel(
                        item.startTime,
                        item.endTime
                      );
                      const startMins = toMinutes(item.startTime);
                      const endMins = toMinutes(item.endTime);
                      const isOngoing =
                        selectedDay === today &&
                        startMins !== null &&
                        endMins !== null &&
                        nowMinutes >= startMins &&
                        nowMinutes < endMins;
                      const isNext = item._id === nextTaskId;

                      return (
                        <article
                          key={item._id}
                          className="group flex flex-col gap-3 px-4 py-3.5 transition hover:bg-surface-secondary/50 sm:flex-row sm:items-center sm:gap-6 sm:px-6"
                        >
                          {/* Time Column */}
                          <div className="flex shrink-0 items-baseline justify-between gap-2 sm:w-32 sm:flex-col sm:justify-center">
                            <div className="text-sm font-semibold tabular-nums text-text-primary">
                              {formatTime(item.startTime)}
                            </div>
                            <div className="flex items-center gap-1.5 text-xs tabular-nums text-text-muted">
                              <span>{formatTime(item.endTime)}</span>
                              {duration && (
                                <>
                                  <span>•</span>
                                  <span>{duration}</span>
                                </>
                              )}
                            </div>
                          </div>

                          {/* Task Details */}
                          <div className="relative flex min-w-0 flex-1 items-start gap-3.5">
                            <span
                              className="mt-1.5 h-3 w-3 shrink-0 rounded-full"
                              style={{ backgroundColor: accent }}
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <h3 className="truncate text-sm font-semibold text-text-primary sm:text-base">
                                  {item.subject}
                                </h3>
                                {isOngoing && (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
                                    Doing now
                                  </span>
                                )}
                                {!isOngoing && isNext && (
                                  <span className="rounded-full bg-[#087E78]/10 px-2 py-0.5 text-[11px] font-semibold text-[#087E78] dark:text-[#5EEAD4]">
                                    Up next
                                  </span>
                                )}
                              </div>

                              {(item.room || item.teacher) && (
                                <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-text-secondary">
                                  {item.room && (
                                    <span className="inline-flex items-center gap-1.5">
                                      <MapPin
                                        size={13}
                                        className="text-text-muted"
                                      />
                                      {item.room}
                                    </span>
                                  )}
                                  {item.teacher && (
                                    <span className="inline-flex items-center gap-1.5">
                                      <StickyNote
                                        size={13}
                                        className="text-text-muted"
                                      />
                                      {item.teacher}
                                    </span>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Actions */}
                          <div className="flex shrink-0 items-center justify-end gap-1 sm:opacity-0 sm:transition-opacity sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
                            <button
                              onClick={() => openEditForm(item)}
                              title="Edit task"
                              aria-label={`Edit ${item.subject}`}
                              className="rounded-lg p-2 text-text-muted transition hover:bg-surface-secondary hover:text-text-primary"
                            >
                              <Pencil size={15} />
                            </button>
                            <button
                              onClick={() => setDeleteTarget(item)}
                              title="Delete task"
                              aria-label={`Delete ${item.subject}`}
                              className="rounded-lg p-2 text-text-muted transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Add / Edit Modal */}
      {showForm && (
        <div
          onClick={() => setShowForm(false)}
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="routine-modal-title"
            className="my-auto w-full max-w-lg rounded-2xl border border-border bg-surface p-6 shadow-xl"
          >
            <div className="flex items-start justify-between gap-4 border-b border-border pb-4">
              <div>
                <h2
                  id="routine-modal-title"
                  className="text-lg font-bold text-text-primary"
                >
                  {editingId ? "Edit Task" : "Add Task"}
                </h2>
                <p className="mt-0.5 text-xs text-text-muted">
                  What do you want to do, and at what time?
                </p>
              </div>
              <button
                onClick={() => setShowForm(false)}
                aria-label="Close modal"
                className="rounded-lg p-1.5 text-text-muted transition hover:bg-surface-secondary hover:text-text-primary"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-5 space-y-4">
              {modalError && (
                <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-200">
                  <AlertCircle size={15} className="shrink-0" />
                  <span>{modalError}</span>
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-text-secondary">
                  Task / Activity *
                </label>
                <input
                  required
                  maxLength={100}
                  value={form.subject}
                  onChange={(e) =>
                    setForm({ ...form, subject: e.target.value })
                  }
                  placeholder="e.g. Morning walk, Cook lunch, Clean room"
                  className={inputClass}
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-text-secondary">
                    Day *
                  </label>
                  <select
                    required
                    value={form.day}
                    onChange={(e) => setForm({ ...form, day: e.target.value })}
                    className={inputClass}
                  >
                    {days.map((day) => (
                      <option key={day} value={day}>
                        {day}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-text-secondary">
                    Place / Area
                  </label>
                  <input
                    value={form.room}
                    onChange={(e) => setForm({ ...form, room: e.target.value })}
                    placeholder="e.g. Kitchen, Terrace, Market"
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-text-secondary">
                    Start Time *
                  </label>
                  <input
                    required
                    type="time"
                    value={form.startTime}
                    onChange={(e) =>
                      setForm({ ...form, startTime: e.target.value })
                    }
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-text-secondary">
                    End Time *
                  </label>
                  <input
                    required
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
                <label className="mb-1.5 block text-xs font-semibold text-text-secondary">
                  Notes / With
                </label>
                <input
                  value={form.teacher}
                  onChange={(e) =>
                    setForm({ ...form, teacher: e.target.value })
                  }
                  placeholder="e.g. Buy vegetables, With family"
                  className={inputClass}
                />
              </div>

              <div>
                <label className="mb-2 block text-xs font-semibold text-text-secondary">
                  Color Tag
                </label>
                <div className="flex flex-wrap gap-2.5">
                  {colors.map(({ hex, name }) => {
                    const selected = form.color === hex;
                    return (
                      <button
                        key={hex}
                        type="button"
                        title={name}
                        aria-label={`Select ${name}`}
                        onClick={() => setForm({ ...form, color: hex })}
                        className={`h-7 w-7 rounded-full transition ${
                          selected
                            ? "ring-2 ring-text-primary ring-offset-2 ring-offset-surface"
                            : "hover:scale-110"
                        }`}
                        style={{ backgroundColor: hex }}
                      />
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 border-t border-border pt-4">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="rounded-xl border border-border px-4 py-2 text-sm font-medium text-text-secondary transition hover:bg-surface-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-[#087E78] px-5 py-2 text-sm font-semibold text-white transition hover:bg-[#076B66] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving
                    ? "Saving..."
                    : editingId
                    ? "Save Changes"
                    : "Add Task"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          onClick={() => setDeleteTarget(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            className="w-full max-w-sm rounded-2xl border border-border bg-surface p-6 shadow-xl"
          >
            <h3 className="text-base font-bold text-text-primary">
              Remove "{deleteTarget.subject}"?
            </h3>
            <p className="mt-1.5 text-sm text-text-muted">
              This will permanently delete this {deleteTarget.day} task from
              your routine.
            </p>
            <div className="mt-6 flex justify-end gap-2.5">
              <button
                onClick={() => setDeleteTarget(null)}
                className="rounded-xl border border-border px-4 py-2 text-sm font-medium text-text-secondary transition hover:bg-surface-secondary"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                disabled={deleting}
                className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-rose-700 disabled:opacity-60"
              >
                {deleting ? "Removing..." : "Remove"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Timetable;