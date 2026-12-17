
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
  RefreshCw,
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
  "#0D9488",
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
  color: "#0D9488",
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
      setError(
        err.response?.data?.message || "Failed to load timetable."
      );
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
      color: item.color || "#0D9488",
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
      setError(
        err.response?.data?.message || "Failed to save class."
      );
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
      setError(
        err.response?.data?.message || "Failed to delete class."
      );
    } finally {
      setDeleting(false);
    }
  };

  const changeDay = (direction) => {
    const currentIndex = days.indexOf(selectedDay);
    const nextIndex = (currentIndex + direction + 7) % 7;
    setSelectedDay(days[nextIndex]);
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-gray-200 border-t-[#087e78]" />
      </div>
    );
  }

  return (
    <div className="space-y-7 pb-10">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-semibold text-[#087e78]">
            STUDY PLANNER
          </p>
          <h1 className="mt-1 text-3xl font-bold text-gray-900">
            Timetable
          </h1>
          <p className="mt-2 text-sm text-gray-500">
            Organize your weekly classes and stay on schedule.
          </p>
        </div>

        <button
          onClick={openAddForm}
          className="flex items-center justify-center gap-2 rounded-xl bg-[#087e78] px-5 py-3 font-semibold text-white shadow-sm transition hover:bg-[#06635f]"
        >
          <Plus size={19} />
          Add Class
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-500">Total Classes</p>
            <BookOpen className="text-[#087e78]" size={21} />
          </div>
          <p className="mt-3 text-3xl font-bold text-gray-900">
            {timetables.length}
          </p>
          <p className="mt-1 text-xs text-gray-400">Weekly classes</p>
        </div>

        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-500">Today's Classes</p>
            <CalendarDays className="text-blue-600" size={21} />
          </div>
          <p className="mt-3 text-3xl font-bold text-gray-900">
            {todayClasses.length}
          </p>
          <p className="mt-1 text-xs text-gray-400">{getToday()}</p>
        </div>

        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-500">Selected Day</p>
            <Clock className="text-purple-600" size={21} />
          </div>
          <p className="mt-3 text-3xl font-bold text-gray-900">
            {timetables.filter((item) => item.day === selectedDay).length}
          </p>
          <p className="mt-1 text-xs text-gray-400">{selectedDay}</p>
        </div>
      </div>

      {error && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <span>{error}</span>
          <button onClick={() => setError("")}>
            <X size={18} />
          </button>
        </div>
      )}

      {/* Weekly selector */}
      <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h2 className="font-bold text-gray-900">Weekly Schedule</h2>
            <p className="mt-1 text-xs text-gray-500">
              Select a day to view your classes.
            </p>
          </div>

          <div className="flex gap-2">
            <button
              onClick={() => changeDay(-1)}
              className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-50"
            >
              <ChevronLeft size={19} />
            </button>
            <button
              onClick={() => changeDay(1)}
              className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-50"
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
                className={`rounded-xl border p-3 text-left transition ${
                  selectedDay === day
                    ? "border-[#087e78] bg-[#e6f4f2]"
                    : "border-gray-100 bg-gray-50 hover:border-gray-300"
                }`}
              >
                <p
                  className={`text-sm font-semibold ${
                    selectedDay === day
                      ? "text-[#087e78]"
                      : "text-gray-700"
                  }`}
                >
                  {day.slice(0, 3)}
                </p>
                <p className="mt-1 text-xs text-gray-400">
                  {count} {count === 1 ? "class" : "classes"}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Class list */}
      <div className="rounded-2xl border border-gray-100 bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-4 border-b border-gray-100 p-5 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-bold text-gray-900">
              {selectedDay}'s Classes
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              {filteredClasses.length} classes scheduled
            </p>
          </div>

          <div className="relative w-full sm:max-w-xs">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search classes..."
              className="w-full rounded-xl border border-gray-200 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-[#087e78] focus:ring-2 focus:ring-[#087e78]/10"
            />
          </div>
        </div>

        <div className="space-y-3 p-5">
          {filteredClasses.length === 0 ? (
            <div className="py-12 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#e6f4f2] text-[#087e78]">
                <CalendarDays size={26} />
              </div>
              <h3 className="mt-4 font-semibold text-gray-800">
                No classes scheduled
              </h3>
              <p className="mt-1 text-sm text-gray-500">
                Add a class to your {selectedDay} schedule.
              </p>
              <button
                onClick={openAddForm}
                className="mt-4 font-semibold text-[#087e78] hover:underline"
              >
                + Add your first class
              </button>
            </div>
          ) : (
            filteredClasses.map((item) => (
              <div
                key={item._id}
                className="flex flex-col gap-4 rounded-xl border border-gray-100 bg-gray-50/70 p-4 sm:flex-row sm:items-center"
              >
                <div
                  className="h-14 w-1.5 shrink-0 rounded-full"
                  style={{ backgroundColor: item.color || "#0D9488" }}
                />

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-bold text-gray-900">
                      {item.subject}
                    </h3>
                    <span
                      className="rounded-full px-2.5 py-1 text-xs font-medium"
                      style={{
                        backgroundColor: `${item.color || "#0D9488"}18`,
                        color: item.color || "#0D9488",
                      }}
                    >
                      {item.day}
                    </span>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm text-gray-500">
                    <span className="flex items-center gap-1.5">
                      <Clock size={15} />
                      {formatTime(item.startTime)} - {formatTime(item.endTime)}
                    </span>

                    {item.teacher && (
                      <span className="flex items-center gap-1.5">
                        <User size={15} />
                        {item.teacher}
                      </span>
                    )}

                    {item.room && (
                      <span className="flex items-center gap-1.5">
                        <MapPin size={15} />
                        {item.room}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex gap-2 self-end sm:self-center">
                  <button
                    onClick={() => openEditForm(item)}
                    title="Edit class"
                    className="rounded-lg border border-gray-200 bg-white p-2.5 text-gray-600 hover:border-[#087e78] hover:text-[#087e78]"
                  >
                    <Pencil size={17} />
                  </button>
                  <button
                    onClick={() => setDeleteId(item._id)}
                    title="Delete class"
                    className="rounded-lg border border-gray-200 bg-white p-2.5 text-gray-600 hover:border-red-300 hover:text-red-600"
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
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/40 p-4">
          <div className="my-auto w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-gray-900">
                  {editingId ? "Edit Class" : "Add New Class"}
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  Enter your class details.
                </p>
              </div>
              <button
                onClick={() => setShowForm(false)}
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-gray-700">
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
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#087e78]"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-gray-700">
                    Day *
                  </label>
                  <select
                    required
                    value={form.day}
                    onChange={(e) =>
                      setForm({ ...form, day: e.target.value })
                    }
                    className="w-full rounded-xl border border-gray-200 bg-white px-3 py-3 text-sm outline-none focus:border-[#087e78]"
                  >
                    {days.map((day) => (
                      <option key={day} value={day}>
                        {day}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-gray-700">
                    Teacher
                  </label>
                  <input
                    value={form.teacher}
                    onChange={(e) =>
                      setForm({ ...form, teacher: e.target.value })
                    }
                    placeholder="Teacher name"
                    className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#087e78]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-gray-700">
                    Start Time *
                  </label>
                  <input
                    required
                    type="time"
                    value={form.startTime}
                    onChange={(e) =>
                      setForm({ ...form, startTime: e.target.value })
                    }
                    className="w-full rounded-xl border border-gray-200 px-3 py-3 text-sm outline-none focus:border-[#087e78]"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-gray-700">
                    End Time *
                  </label>
                  <input
                    required
                    type="time"
                    value={form.endTime}
                    onChange={(e) =>
                      setForm({ ...form, endTime: e.target.value })
                    }
                    className="w-full rounded-xl border border-gray-200 px-3 py-3 text-sm outline-none focus:border-[#087e78]"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-gray-700">
                  Room
                </label>
                <input
                  value={form.room}
                  onChange={(e) =>
                    setForm({ ...form, room: e.target.value })
                  }
                  placeholder="e.g. Room 204"
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#087e78]"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Subject Color
                </label>
                <div className="flex flex-wrap gap-3">
                  {colors.map((color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => setForm({ ...form, color })}
                      className={`h-8 w-8 rounded-full transition ${
                        form.color === color
                          ? "ring-2 ring-gray-800 ring-offset-2"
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
                  className="rounded-xl border border-gray-200 px-5 py-3 text-sm font-semibold text-gray-600 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-[#087e78] px-6 py-3 text-sm font-semibold text-white hover:bg-[#06635f] disabled:opacity-60"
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600">
              <Trash2 size={23} />
            </div>
            <h3 className="mt-4 text-center text-lg font-bold text-gray-900">
              Delete Class?
            </h3>
            <p className="mt-2 text-center text-sm text-gray-500">
              This class will be permanently deleted from your timetable.
            </p>
            <div className="mt-6 flex gap-3">
              <button
                onClick={() => setDeleteId(null)}
                className="flex-1 rounded-xl border border-gray-200 py-3 text-sm font-semibold text-gray-600"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                disabled={deleting}
                className="flex-1 rounded-xl bg-red-600 py-3 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
              >
                {deleting ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Success popup */}
      {successMessage && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/30 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 text-center shadow-xl">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#e6f4f2] text-[#087e78]">
              <BookOpen size={24} />
            </div>
            <h3 className="mt-4 text-lg font-bold text-gray-900">
              Success
            </h3>
            <p className="mt-2 text-sm text-gray-500">{successMessage}</p>
            <button
              onClick={() => setSuccessMessage("")}
              className="mt-5 w-full rounded-xl bg-[#087e78] py-3 text-sm font-semibold text-white hover:bg-[#06635f]"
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
