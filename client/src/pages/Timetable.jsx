
import { useEffect, useMemo, useState } from "react";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  Clock,
  MapPin,
  User,
  CalendarDays,
  BookOpen,
  ChevronLeft,
  ChevronRight,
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
  "#0F766E",
  "#2563EB",
  "#7C3AED",
  "#EA580C",
  "#DB2777",
  "#0891B2",
];

const initialForm = {
  subject: "",
  teacher: "",
  day: "Monday",
  startTime: "09:00",
  endTime: "10:00",
  room: "",
  color: "#0F766E",
};

function getToday() {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
  }).format(new Date());
}

function formatTime(time) {
  if (!time) return "";
  const [hours, minutes] = time.split(":").map(Number);
  const suffix = hours >= 12 ? "PM" : "AM";
  const formattedHours = hours % 12 || 12;
  return `${formattedHours}:${String(minutes).padStart(2, "0")} ${suffix}`;
}

function Timetable() {
  const [timetables, setTimetables] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [selectedDay, setSelectedDay] = useState(getToday());
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(initialForm);
  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");

  const loadTimetable = async () => {
    try {
      setError("");
      const response = await api.get("/timetable");
      setTimetables(response.data.timetables || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load timetable.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTimetable();
  }, []);

  const filteredClasses = useMemo(() => {
    return timetables
      .filter((item) => item.day === selectedDay)
      .filter((item) =>
        `${item.subject} ${item.teacher} ${item.room}`
          .toLowerCase()
          .includes(search.toLowerCase())
      )
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
  }, [timetables, selectedDay, search]);

  const todayClasses = timetables.filter(
    (item) => item.day === getToday()
  );

  const openAddForm = () => {
    setEditingId(null);
    setForm({ ...initialForm, day: selectedDay });
    setShowForm(true);
  };

  const openEditForm = (item) => {
    setEditingId(item._id);
    setForm({
      subject: item.subject || "",
      teacher: item.teacher || "",
      day: item.day,
      startTime: item.startTime,
      endTime: item.endTime,
      room: item.room || "",
      color: item.color || "#0F766E",
    });
    setShowForm(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();

    if (form.startTime >= form.endTime) {
      setError("End time must be after start time.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      if (editingId) {
        await api.patch(`/timetable/${editingId}`, form);
        setSuccessMessage("Class updated successfully.");
      } else {
        await api.post("/timetable", form);
        setSuccessMessage("Class added successfully.");
      }

      setShowForm(false);
      setEditingId(null);
      setForm(initialForm);
      await loadTimetable();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save class.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    try {
      setDeleting(true);
      await api.delete(`/timetable/${deleteId}`);
      setDeleteId(null);
      setSuccessMessage("Class deleted successfully.");
      await loadTimetable();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete class.");
    } finally {
      setDeleting(false);
    }
  };

  const changeDay = (direction) => {
    const currentIndex = days.indexOf(selectedDay);
    const nextIndex = (currentIndex + direction + 7) % 7;
    setSelectedDay(days[nextIndex]);
  };

  const inputClass =
    "w-full min-w-0 rounded-xl border border-border bg-surface px-4 py-3 text-sm text-text-primary outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/10";

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-border border-t-primary" />
      </div>
    );
  }

  return (
    <div className="w-full min-w-0 space-y-6 pb-10 sm:space-y-7">
      {/* Header */}
      <div className="flex min-w-0 flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="min-w-0">
          <p className="text-sm font-semibold tracking-wide text-primary">
            STUDY PLANNER
          </p>
          <h1 className="mt-1 text-2xl font-bold text-text-primary sm:text-3xl">
            Timetable
          </h1>
          <p className="mt-2 text-sm text-text-secondary">
            Organize your weekly classes and stay on schedule.
          </p>
        </div>

        <button
          onClick={openAddForm}
          className="flex w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-primary-hover focus-visible:outline-primary sm:w-auto"
        >
          <Plus size={19} />
          Add Class
        </button>
      </div>

      {/* Stats */}
      <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
        <div className="min-w-0 rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm text-text-secondary">Total Classes</p>
            <div className="rounded-xl bg-primary-light p-2 text-primary">
              <BookOpen size={20} />
            </div>
          </div>
          <p className="mt-3 text-3xl font-bold text-text-primary">
            {timetables.length}
          </p>
          <p className="mt-1 text-xs text-text-secondary">Weekly classes</p>
        </div>

        <div className="min-w-0 rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm text-text-secondary">Today's Classes</p>
            <div className="rounded-xl bg-info-light p-2 text-info">
              <CalendarDays size={20} />
            </div>
          </div>
          <p className="mt-3 text-3xl font-bold text-text-primary">
            {todayClasses.length}
          </p>
          <p className="mt-1 text-xs text-text-secondary">{getToday()}</p>
        </div>

        <div className="min-w-0 rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm text-text-secondary">Selected Day</p>
            <div className="rounded-xl bg-ai-light p-2 text-ai">
              <Clock size={20} />
            </div>
          </div>
          <p className="mt-3 text-3xl font-bold text-text-primary">
            {timetables.filter((item) => item.day === selectedDay).length}
          </p>
          <p className="mt-1 text-xs text-text-secondary">{selectedDay}</p>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="flex min-w-0 items-start justify-between gap-3 rounded-xl border border-danger/20 bg-danger-light p-4 text-sm text-danger">
          <span className="min-w-0 break-words">{error}</span>
          <button
            onClick={() => setError("")}
            className="shrink-0 rounded-lg p-1 hover:bg-danger/10"
          >
            <X size={18} />
          </button>
        </div>
      )}

      {/* Weekly selector */}
      <div className="min-w-0 rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5">
        <div className="mb-5 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-bold text-text-primary">Weekly Schedule</h2>
            <p className="mt-1 text-xs text-text-secondary">
              Select a day to view your classes.
            </p>
          </div>

          <div className="flex shrink-0 gap-2">
            <button
              onClick={() => changeDay(-1)}
              aria-label="Previous day"
              className="rounded-lg border border-border p-2 text-text-secondary transition hover:bg-page hover:text-primary"
            >
              <ChevronLeft size={19} />
            </button>
            <button
              onClick={() => changeDay(1)}
              aria-label="Next day"
              className="rounded-lg border border-border p-2 text-text-secondary transition hover:bg-page hover:text-primary"
            >
              <ChevronRight size={19} />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
          {days.map((day) => {
            const count = timetables.filter(
              (item) => item.day === day
            ).length;

            return (
              <button
                key={day}
                onClick={() => setSelectedDay(day)}
                className={`min-w-0 rounded-xl border p-3 text-left transition ${
                  selectedDay === day
                    ? "border-primary bg-primary-light"
                    : "border-border bg-page hover:border-primary/40"
                }`}
              >
                <p
                  className={`text-sm font-semibold ${
                    selectedDay === day
                      ? "text-primary"
                      : "text-text-primary"
                  }`}
                >
                  {day.slice(0, 3)}
                </p>
                <p className="mt-1 text-xs text-text-secondary">
                  {count} {count === 1 ? "class" : "classes"}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Class list */}
      <div className="min-w-0 overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">
        <div className="flex min-w-0 flex-col justify-between gap-4 border-b border-border p-4 sm:flex-row sm:items-center sm:p-5">
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-text-primary">
              {selectedDay}'s Classes
            </h2>
            <p className="mt-1 text-sm text-text-secondary">
              {filteredClasses.length} classes scheduled
            </p>
          </div>

          <div className="relative w-full min-w-0 sm:max-w-xs">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary"
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search classes..."
              className="w-full rounded-xl border border-border bg-surface py-2.5 pl-10 pr-4 text-sm text-text-primary outline-none transition placeholder:text-text-secondary focus:border-primary focus:ring-2 focus:ring-primary/10"
            />
          </div>
        </div>

        <div className="space-y-3 p-3 sm:p-5">
          {filteredClasses.length === 0 ? (
            <div className="px-3 py-10 text-center sm:py-12">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-light text-primary">
                <CalendarDays size={26} />
              </div>
              <h3 className="mt-4 font-semibold text-text-primary">
                No classes scheduled
              </h3>
              <p className="mt-1 text-sm text-text-secondary">
                Add a class to your {selectedDay} schedule.
              </p>
              <button
                onClick={openAddForm}
                className="mt-4 font-semibold text-primary hover:underline"
              >
                + Add your first class
              </button>
            </div>
          ) : (
            filteredClasses.map((item) => (
              <div
                key={item._id}
                className="flex min-w-0 flex-col gap-3 rounded-xl border border-border bg-page/60 p-3 sm:flex-row sm:items-center sm:gap-4 sm:p-4"
              >
                <div
                  className="h-1.5 w-12 shrink-0 rounded-full sm:h-14 sm:w-1.5"
                  style={{ backgroundColor: item.color || "#0F766E" }}
                />

                <div className="min-w-0 flex-1">
                  <div className="flex min-w-0 flex-wrap items-center gap-2">
                    <h3 className="min-w-0 break-words font-bold text-text-primary">
                      {item.subject}
                    </h3>
                    <span
                      className="shrink-0 rounded-full px-2.5 py-1 text-xs font-medium"
                      style={{
                        backgroundColor: `${item.color || "#0F766E"}18`,
                        color: item.color || "#0F766E",
                      }}
                    >
                      {item.day}
                    </span>
                  </div>

                  <div className="mt-3 flex min-w-0 flex-col gap-2 text-sm text-text-secondary sm:flex-row sm:flex-wrap sm:gap-x-5">
                    <span className="flex min-w-0 items-center gap-1.5">
                      <Clock size={15} className="shrink-0" />
                      <span className="break-words">
                        {formatTime(item.startTime)} - {formatTime(item.endTime)}
                      </span>
                    </span>

                    {item.teacher && (
                      <span className="flex min-w-0 items-center gap-1.5">
                        <User size={15} className="shrink-0" />
                        <span className="break-words">{item.teacher}</span>
                      </span>
                    )}

                    {item.room && (
                      <span className="flex min-w-0 items-center gap-1.5">
                        <MapPin size={15} className="shrink-0" />
                        <span className="break-words">{item.room}</span>
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 gap-2 self-end sm:self-center">
                  <button
                    onClick={() => openEditForm(item)}
                    title="Edit class"
                    aria-label="Edit class"
                    className="rounded-lg border border-border bg-surface p-2.5 text-text-secondary transition hover:border-primary hover:text-primary"
                  >
                    <Pencil size={17} />
                  </button>
                  <button
                    onClick={() => setDeleteId(item._id)}
                    title="Delete class"
                    aria-label="Delete class"
                    className="rounded-lg border border-border bg-surface p-2.5 text-text-secondary transition hover:border-danger/40 hover:text-danger"
                  >
                    <Trash2 size={17} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Add/Edit modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-3 sm:p-4">
          <div className="my-auto max-h-[94dvh] w-full max-w-lg overflow-y-auto rounded-2xl border border-border bg-surface p-4 shadow-xl sm:p-6">
            <div className="mb-5 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-xl font-bold text-text-primary">
                  {editingId ? "Edit Class" : "Add New Class"}
                </h2>
                <p className="mt-1 text-sm text-text-secondary">
                  Enter your class details.
                </p>
              </div>
              <button
                onClick={() => setShowForm(false)}
                aria-label="Close form"
                className="shrink-0 rounded-lg p-2 text-text-secondary hover:bg-page"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-text-primary">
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

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="min-w-0">
                  <label className="mb-1.5 block text-sm font-semibold text-text-primary">
                    Day *
                  </label>
                  <select
                    required
                    value={form.day}
                    onChange={(e) =>
                      setForm({ ...form, day: e.target.value })
                    }
                    className={inputClass}
                  >
                    {days.map((day) => (
                      <option key={day} value={day}>
                        {day}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="min-w-0">
                  <label className="mb-1.5 block text-sm font-semibold text-text-primary">
                    Teacher
                  </label>
                  <input
                    value={form.teacher}
                    onChange={(e) =>
                      setForm({ ...form, teacher: e.target.value })
                    }
                    placeholder="Teacher name"
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="min-w-0">
                  <label className="mb-1.5 block text-sm font-semibold text-text-primary">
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

                <div className="min-w-0">
                  <label className="mb-1.5 block text-sm font-semibold text-text-primary">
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
                <label className="mb-1.5 block text-sm font-semibold text-text-primary">
                  Room
                </label>
                <input
                  value={form.room}
                  onChange={(e) =>
                    setForm({ ...form, room: e.target.value })
                  }
                  placeholder="e.g. Room 204"
                  className={inputClass}
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-text-primary">
                  Subject Color
                </label>
                <div className="flex flex-wrap gap-3">
                  {colors.map((color) => (
                    <button
                      key={color}
                      type="button"
                      aria-label={`Select color ${color}`}
                      onClick={() => setForm({ ...form, color })}
                      className={`h-8 w-8 rounded-full transition ${
                        form.color === color
                          ? "ring-2 ring-text-primary ring-offset-2"
                          : ""
                      }`}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
              </div>

              <div className="flex flex-col-reverse gap-3 pt-3 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="rounded-xl border border-border px-5 py-3 text-sm font-semibold text-text-secondary transition hover:bg-page"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-white transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving
                    ? "Saving..."
                    : editingId
                    ? "Save Changes"
                    : "Add Class"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete confirmation */}
      {deleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 sm:p-4">
          <div className="w-full max-w-sm rounded-2xl border border-border bg-surface p-5 shadow-xl sm:p-6">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-danger-light text-danger">
              <Trash2 size={23} />
            </div>
            <h3 className="mt-4 text-center text-lg font-bold text-text-primary">
              Delete Class?
            </h3>
            <p className="mt-2 text-center text-sm text-text-secondary">
              This class will be permanently deleted from your timetable.
            </p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <button
                onClick={() => setDeleteId(null)}
                className="flex-1 rounded-xl border border-border py-3 text-sm font-semibold text-text-secondary transition hover:bg-page"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                disabled={deleting}
                className="flex-1 rounded-xl bg-danger py-3 text-sm font-semibold text-white transition hover:bg-red-700 disabled:opacity-60"
              >
                {deleting ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Success popup */}
      {successMessage && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-3 sm:p-4">
          <div className="w-full max-w-sm rounded-2xl border border-border bg-surface p-5 text-center shadow-xl sm:p-6">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary-light text-primary">
              <BookOpen size={24} />
            </div>
            <h3 className="mt-4 text-lg font-bold text-text-primary">
              Success
            </h3>
            <p className="mt-2 break-words text-sm text-text-secondary">
              {successMessage}
            </p>
            <button
              onClick={() => setSuccessMessage("")}
              className="mt-5 w-full rounded-xl bg-primary py-3 text-sm font-semibold text-white transition hover:bg-primary-hover"
            >
              Okay
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default Timetable;
