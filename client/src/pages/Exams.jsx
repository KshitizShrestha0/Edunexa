
import { useEffect, useState } from "react";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  CalendarDays,
  Clock,
  MapPin,
  BookOpen,
  AlertCircle,
  RefreshCw,
  AlertTriangle,
  Check,
} from "lucide-react";
import api from "../lib/api";

const initialForm = {
  title: "",
  subject: "",
  examDate: "",
  startTime: "",
  endTime: "",
  location: "",
  description: "",
};

function Exams() {
  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingExam, setEditingExam] = useState(null);
  const [form, setForm] = useState(initialForm);
  const [saving, setSaving] = useState(false);
  const [deleteExam, setDeleteExam] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadExams = async () => {
    try {
      setLoading(true);
      setError("");
      const response = await api.get("/exams");
      setExams(response.data.data || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load exams.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadExams();
  }, []);

  const openCreateModal = () => {
    setEditingExam(null);
    setForm(initialForm);
    setModalOpen(true);
  };

  const openEditModal = (exam) => {
    setEditingExam(exam);
    setForm({
      title: exam.title || "",
      subject: exam.subject || "",
      examDate: exam.examDate
        ? new Date(exam.examDate).toISOString().slice(0, 10)
        : "",
      startTime: exam.startTime || "",
      endTime: exam.endTime || "",
      location: exam.location || "",
      description: exam.description || "",
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.subject.trim() || !form.examDate) return;

    try {
      setSaving(true);

      const payload = {
        ...form,
        title: form.title.trim(),
        subject: form.subject.trim(),
        location: form.location.trim(),
      };

      if (editingExam) {
        await api.patch(`/exams/${editingExam._id}`, payload);
      } else {
        await api.post("/exams", payload);
      }

      setModalOpen(false);
      setEditingExam(null);
      setForm(initialForm);
      await loadExams();
    } catch (err) {
      alert(err.response?.data?.message || "Unable to save exam.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteExam) return;

    try {
      setDeleting(true);
      await api.delete(`/exams/${deleteExam._id}`);
      setDeleteExam(null);
      await loadExams();
    } catch (err) {
      alert(err.response?.data?.message || "Unable to delete exam.");
    } finally {
      setDeleting(false);
    }
  };

  const updateStatus = async (exam, status) => {
    try {
      await api.patch(`/exams/${exam._id}`, { status });
      await loadExams();
    } catch (err) {
      alert(err.response?.data?.message || "Unable to update exam.");
    }
  };

  const filteredExams = exams.filter((exam) => {
    const matchesSearch =
      exam.title?.toLowerCase().includes(search.toLowerCase()) ||
      exam.subject?.toLowerCase().includes(search.toLowerCase());

    const matchesFilter =
      filter === "all" || exam.status === filter;

    return matchesSearch && matchesFilter;
  });

  const upcomingCount = exams.filter(
    (exam) => exam.status === "upcoming"
  ).length;

  const completedCount = exams.filter(
    (exam) => exam.status === "completed"
  ).length;

  const formatDate = (date) =>
    date
      ? new Date(date).toLocaleDateString("en-US", {
          weekday: "short",
          month: "short",
          day: "numeric",
          year: "numeric",
        })
      : "Date not set";

  const isPast = (date) =>
    date && new Date(date).setHours(0, 0, 0, 0) <
      new Date().setHours(0, 0, 0, 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 md:text-3xl">
            Exams
          </h1>
          <p className="mt-2 text-sm text-gray-500">
            Track your upcoming exams and stay prepared.
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="flex items-center gap-2 rounded-xl bg-[#087e78] px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#06635f]"
        >
          <Plus size={18} />
          Add Exam
        </button>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          {
            label: "Total Exams",
            value: exams.length,
            icon: BookOpen,
            color: "bg-blue-50 text-blue-600",
          },
          {
            label: "Upcoming Exams",
            value: upcomingCount,
            icon: CalendarDays,
            color: "bg-purple-50 text-purple-600",
          },
          {
            label: "Completed Exams",
            value: completedCount,
            icon: Check,
            color: "bg-green-50 text-green-600",
          },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-500">{item.label}</p>
              <div className={`rounded-xl p-3 ${item.color}`}>
                <item.icon size={20} />
              </div>
            </div>
            <p className="mt-4 text-3xl font-bold text-gray-900">
              {item.value}
            </p>
          </div>
        ))}
      </div>

      {/* Search and Filter */}
      <div className="flex flex-col gap-4 rounded-2xl border border-gray-100 bg-white p-4 shadow-sm md:flex-row md:items-center md:justify-between">
        <div className="relative w-full md:max-w-sm">
          <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
          />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search exam or subject..."
            className="w-full rounded-xl border border-gray-200 py-3 pl-10 pr-4 text-sm outline-none focus:border-[#087e78]"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {["all", "upcoming", "completed"].map((item) => (
            <button
              key={item}
              onClick={() => setFilter(item)}
              className={`rounded-lg px-4 py-2 text-xs font-semibold capitalize ${
                filter === item
                  ? "bg-[#087e78] text-white"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      {/* Exam List */}
      <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="font-bold text-gray-900">Exam Schedule</h2>
          <button
            onClick={loadExams}
            className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
            title="Refresh exams"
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
              onClick={loadExams}
              className="mt-3 text-sm font-semibold text-[#087e78]"
            >
              Try again
            </button>
          </div>
        ) : filteredExams.length === 0 ? (
          <div className="py-14 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#e6f4f2] text-[#087e78]">
              <CalendarDays size={27} />
            </div>
            <h3 className="mt-4 font-semibold text-gray-800">
              {search || filter !== "all"
                ? "No matching exams"
                : "No exams scheduled"}
            </h3>
            <p className="mt-2 text-sm text-gray-400">
              Add your exam schedule to stay organized.
            </p>
            {!search && filter === "all" && (
              <button
                onClick={openCreateModal}
                className="mt-5 rounded-xl bg-[#087e78] px-5 py-2.5 text-sm font-semibold text-white"
              >
                Add Your First Exam
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {filteredExams.map((exam) => (
              <div
                key={exam._id}
                className="rounded-xl border border-gray-100 p-5 transition hover:border-gray-200"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3">
                    <div className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl bg-[#e6f4f2] text-[#087e78]">
                      <span className="text-[10px] font-semibold uppercase">
                        {exam.examDate
                          ? new Date(exam.examDate).toLocaleDateString(
                              "en-US",
                              { month: "short" }
                            )
                          : "--"}
                      </span>
                      <span className="text-lg font-bold">
                        {exam.examDate
                          ? new Date(exam.examDate).getDate()
                          : "--"}
                      </span>
                    </div>

                    <div className="min-w-0">
                      <h3 className="break-words font-bold text-gray-900">
                        {exam.title}
                      </h3>
                      <p className="mt-1 text-sm text-[#087e78]">
                        {exam.subject}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium ${
                      exam.status === "completed"
                        ? "bg-green-50 text-green-700"
                        : "bg-blue-50 text-blue-700"
                    }`}
                  >
                    {exam.status || "upcoming"}
                  </span>
                </div>

                <div className="mt-5 space-y-2 border-t border-gray-100 pt-4">
                  <p className="flex items-center gap-2 text-xs text-gray-500">
                    <CalendarDays size={15} />
                    {formatDate(exam.examDate)}
                  </p>

                  {(exam.startTime || exam.endTime) && (
                    <p className="flex items-center gap-2 text-xs text-gray-500">
                      <Clock size={15} />
                      {exam.startTime || "--"} - {exam.endTime || "--"}
                    </p>
                  )}

                  {exam.location && (
                    <p className="flex items-center gap-2 text-xs text-gray-500">
                      <MapPin size={15} />
                      {exam.location}
                    </p>
                  )}

                  {exam.description && (
                    <p className="pt-2 text-xs leading-5 text-gray-500">
                      {exam.description}
                    </p>
                  )}
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-4">
                  <select
                    value={exam.status || "upcoming"}
                    onChange={(e) => updateStatus(exam, e.target.value)}
                    className="rounded-lg border border-gray-200 px-3 py-2 text-xs outline-none focus:border-[#087e78]"
                  >
                    <option value="upcoming">Upcoming</option>
                    <option value="completed">Completed</option>
                  </select>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => openEditModal(exam)}
                      className="rounded-lg p-2 text-gray-500 hover:bg-blue-50 hover:text-blue-600"
                      title="Edit exam"
                    >
                      <Pencil size={16} />
                    </button>

                    <button
                      onClick={() => setDeleteExam(exam)}
                      className="rounded-lg p-2 text-gray-500 hover:bg-red-50 hover:text-red-600"
                      title="Delete exam"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-gray-950/40 p-4 backdrop-blur-sm">
          <div className="my-auto w-full max-w-xl rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-gray-900">
                  {editingExam ? "Edit Exam" : "Add New Exam"}
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  Enter your examination details.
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
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    Exam Title *
                  </label>
                  <input
                    required
                    maxLength={120}
                    value={form.title}
                    onChange={(e) =>
                      setForm({ ...form, title: e.target.value })
                    }
                    placeholder="e.g. First Terminal Exam"
                    className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#087e78]"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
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
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Exam Date *
                </label>
                <input
                  required
                  type="date"
                  value={form.examDate}
                  onChange={(e) =>
                    setForm({ ...form, examDate: e.target.value })
                  }
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#087e78]"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    Start Time
                  </label>
                  <input
                    type="time"
                    value={form.startTime}
                    onChange={(e) =>
                      setForm({ ...form, startTime: e.target.value })
                    }
                    className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#087e78]"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    End Time
                  </label>
                  <input
                    type="time"
                    value={form.endTime}
                    onChange={(e) =>
                      setForm({ ...form, endTime: e.target.value })
                    }
                    className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#087e78]"
                  />
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Location
                </label>
                <input
                  maxLength={150}
                  value={form.location}
                  onChange={(e) =>
                    setForm({ ...form, location: e.target.value })
                  }
                  placeholder="e.g. Room 201"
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
                  placeholder="Additional exam information..."
                  className="w-full resize-none rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#087e78]"
                />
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
                    : editingExam
                    ? "Save Changes"
                    : "Create Exam"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteExam && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-gray-950/50 p-4 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget && !deleting) {
              setDeleteExam(null);
            }
          }}
        >
          <div className="w-full max-w-md rounded-2xl border border-gray-100 bg-white p-6 shadow-2xl">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-500">
              <AlertTriangle size={27} />
            </div>

            <div className="mt-5 text-center">
              <h2 className="text-xl font-bold text-gray-900">
                Delete this exam?
              </h2>
              <p className="mt-2 text-sm leading-6 text-gray-500">
                Are you sure you want to delete{" "}
                <span className="font-semibold text-gray-800">
                  "{deleteExam.title}"
                </span>
                ? This action cannot be undone.
              </p>
            </div>

            <div className="mt-7 flex gap-3">
              <button
                disabled={deleting}
                onClick={() => setDeleteExam(null)}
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

export default Exams;
