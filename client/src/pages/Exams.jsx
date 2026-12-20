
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

    if (!form.title.trim() || !form.subject.trim() || !form.examDate) {
      return;
    }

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
    const query = search.toLowerCase();

    const matchesSearch =
      exam.title?.toLowerCase().includes(query) ||
      exam.subject?.toLowerCase().includes(query);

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

  const stats = [
    {
      label: "Total Exams",
      value: exams.length,
      icon: BookOpen,
      iconStyle: "bg-info-light text-info",
    },
    {
      label: "Upcoming Exams",
      value: upcomingCount,
      icon: CalendarDays,
      iconStyle: "bg-ai-light text-ai",
    },
    {
      label: "Completed Exams",
      value: completedCount,
      icon: Check,
      iconStyle: "bg-success-light text-success",
    },
  ];

  const inputClass =
    "w-full min-w-0 rounded-xl border border-border bg-surface px-4 py-3 text-sm text-text-primary outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/10";

  return (
    <div className="w-full min-w-0 space-y-5 sm:space-y-6">
      {/* Header */}
      <div className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold text-text-primary sm:text-3xl">
            Exams
          </h1>
          <p className="mt-1.5 text-sm text-text-secondary">
            Track your upcoming exams and stay prepared.
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="flex w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:w-auto"
        >
          <Plus size={18} />
          Add Exam
        </button>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
        {stats.map((item) => (
          <div
            key={item.label}
            className="min-w-0 rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="min-w-0 text-xs font-medium text-text-secondary sm:text-sm">
                {item.label}
              </p>
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl sm:h-11 sm:w-11 ${item.iconStyle}`}
              >
                <item.icon size={19} />
              </div>
            </div>

            <p className="mt-3 text-2xl font-bold text-text-primary sm:mt-4 sm:text-3xl">
              {item.value}
            </p>
          </div>
        ))}
      </div>

      {/* Search and Filter */}
      <div className="flex min-w-0 flex-col gap-3 rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5 md:flex-row md:items-center md:justify-between">
        <div className="relative w-full min-w-0 md:max-w-sm">
          <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary"
          />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search exam or subject..."
            className={`${inputClass} pl-10`}
          />
        </div>

        <div className="grid grid-cols-3 gap-2 sm:flex sm:flex-wrap">
          {["all", "upcoming", "completed"].map((item) => (
            <button
              key={item}
              onClick={() => setFilter(item)}
              className={`rounded-xl px-3 py-2.5 text-xs font-semibold capitalize transition sm:px-4 ${
                filter === item
                  ? "bg-primary text-white"
                  : "border border-border bg-page text-text-secondary hover:bg-primary-light hover:text-primary"
              }`}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      {/* Exam List */}
      <section className="min-w-0 rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5">
        <div className="mb-5 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-bold text-text-primary">
              Exam Schedule
            </h2>
            <p className="mt-1 text-xs text-text-secondary">
              {filteredExams.length} exam
              {filteredExams.length !== 1 ? "s" : ""} found
            </p>
          </div>

          <button
            onClick={loadExams}
            disabled={loading}
            className="shrink-0 rounded-xl border border-border p-2.5 text-text-secondary transition hover:bg-page hover:text-primary disabled:opacity-50"
            title="Refresh exams"
          >
            <RefreshCw
              size={17}
              className={loading ? "animate-spin" : ""}
            />
          </button>
        </div>

        {loading ? (
          <div className="flex justify-center py-14">
            <div className="h-9 w-9 animate-spin rounded-full border-4 border-border border-t-primary" />
          </div>
        ) : error ? (
          <div className="py-10 text-center">
            <AlertCircle
              className="mx-auto text-danger"
              size={32}
            />
            <p className="mt-3 break-words text-sm text-danger">
              {error}
            </p>
            <button
              onClick={loadExams}
              className="mt-3 text-sm font-semibold text-primary hover:underline"
            >
              Try again
            </button>
          </div>
        ) : filteredExams.length === 0 ? (
          <div className="py-12 text-center sm:py-14">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-light text-primary">
              <CalendarDays size={27} />
            </div>

            <h3 className="mt-4 font-semibold text-text-primary">
              {search || filter !== "all"
                ? "No matching exams"
                : "No exams scheduled"}
            </h3>

            <p className="mt-2 text-sm text-text-secondary">
              Add your exam schedule to stay organized.
            </p>

            {!search && filter === "all" && (
              <button
                onClick={openCreateModal}
                className="mt-5 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-hover"
              >
                Add Your First Exam
              </button>
            )}
          </div>
        ) : (
          <div className="grid min-w-0 grid-cols-1 gap-4 xl:grid-cols-2">
            {filteredExams.map((exam) => (
              <div
                key={exam._id}
                className="min-w-0 rounded-xl border border-border p-4 transition hover:border-primary/40 sm:p-5"
              >
                {/* Exam heading */}
                <div className="flex min-w-0 items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3">
                    <div className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl bg-primary-light text-primary">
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
                      <h3 className="break-words font-bold text-text-primary">
                        {exam.title}
                      </h3>
                      <p className="mt-1 break-words text-sm font-medium text-primary">
                        {exam.subject}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-semibold capitalize sm:px-3 sm:text-xs ${
                      exam.status === "completed"
                        ? "bg-success-light text-success"
                        : "bg-info-light text-info"
                    }`}
                  >
                    {exam.status || "upcoming"}
                  </span>
                </div>

                {/* Exam details */}
                <div className="mt-5 min-w-0 space-y-3 border-t border-border pt-4">
                  <p className="flex min-w-0 items-start gap-2 text-xs text-text-secondary sm:text-sm">
                    <CalendarDays
                      size={15}
                      className="mt-0.5 shrink-0"
                    />
                    <span className="break-words">
                      {formatDate(exam.examDate)}
                    </span>
                  </p>

                  {(exam.startTime || exam.endTime) && (
                    <p className="flex min-w-0 items-start gap-2 text-xs text-text-secondary sm:text-sm">
                      <Clock
                        size={15}
                        className="mt-0.5 shrink-0"
                      />
                      <span className="break-words">
                        {exam.startTime || "--"} - {exam.endTime || "--"}
                      </span>
                    </p>
                  )}

                  {exam.location && (
                    <p className="flex min-w-0 items-start gap-2 text-xs text-text-secondary sm:text-sm">
                      <MapPin
                        size={15}
                        className="mt-0.5 shrink-0"
                      />
                      <span className="break-words">
                        {exam.location}
                      </span>
                    </p>
                  )}

                  {exam.description && (
                    <p className="break-words pt-1 text-xs leading-5 text-text-secondary sm:text-sm">
                      {exam.description}
                    </p>
                  )}
                </div>

                {/* Actions */}
                <div className="mt-5 flex min-w-0 flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
                  <select
                    value={exam.status || "upcoming"}
                    onChange={(e) =>
                      updateStatus(exam, e.target.value)
                    }
                    className="w-full rounded-xl border border-border bg-surface px-3 py-2.5 text-xs text-text-primary outline-none transition focus:border-primary sm:w-auto"
                  >
                    <option value="upcoming">Upcoming</option>
                    <option value="completed">Completed</option>
                  </select>

                  <div className="flex items-center gap-2 self-end sm:self-auto">
                    <button
                      onClick={() => openEditModal(exam)}
                      className="rounded-xl border border-border p-2.5 text-text-secondary transition hover:bg-info-light hover:text-info"
                      title="Edit exam"
                    >
                      <Pencil size={16} />
                    </button>

                    <button
                      onClick={() => setDeleteExam(exam)}
                      className="rounded-xl border border-border p-2.5 text-text-secondary transition hover:bg-danger-light hover:text-danger"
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
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-3 backdrop-blur-sm sm:p-5">
          <div className="my-auto max-h-[94dvh] w-full max-w-xl overflow-y-auto rounded-2xl border border-border bg-surface p-4 shadow-2xl sm:p-6">
            <div className="mb-5 flex items-start justify-between gap-3 sm:mb-6">
              <div className="min-w-0">
                <h2 className="text-lg font-bold text-text-primary sm:text-xl">
                  {editingExam ? "Edit Exam" : "Add New Exam"}
                </h2>
                <p className="mt-1 text-xs text-text-secondary sm:text-sm">
                  Enter your examination details.
                </p>
              </div>

              <button
                onClick={() => setModalOpen(false)}
                className="shrink-0 rounded-xl p-2 text-text-secondary transition hover:bg-page"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="min-w-0">
                  <label className="mb-2 block text-sm font-medium text-text-primary">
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
                    className={inputClass}
                  />
                </div>

                <div className="min-w-0">
                  <label className="mb-2 block text-sm font-medium text-text-primary">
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
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-text-primary">
                  Exam Date *
                </label>
                <input
                  required
                  type="date"
                  value={form.examDate}
                  onChange={(e) =>
                    setForm({ ...form, examDate: e.target.value })
                  }
                  className={inputClass}
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-medium text-text-primary">
                    Start Time
                  </label>
                  <input
                    type="time"
                    value={form.startTime}
                    onChange={(e) =>
                      setForm({ ...form, startTime: e.target.value })
                    }
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-text-primary">
                    End Time
                  </label>
                  <input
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
                <label className="mb-2 block text-sm font-medium text-text-primary">
                  Location
                </label>
                <input
                  maxLength={150}
                  value={form.location}
                  onChange={(e) =>
                    setForm({ ...form, location: e.target.value })
                  }
                  placeholder="e.g. Room 201"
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
                  placeholder="Additional exam information..."
                  className={`${inputClass} resize-none`}
                />
              </div>

              <div className="flex flex-col-reverse gap-3 border-t border-border pt-4 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="w-full rounded-xl border border-border px-5 py-3 text-sm font-semibold text-text-secondary transition hover:bg-page sm:w-auto"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="w-full rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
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
          className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-slate-950/50 p-3 backdrop-blur-sm sm:p-5"
          onClick={(e) => {
            if (e.target === e.currentTarget && !deleting) {
              setDeleteExam(null);
            }
          }}
        >
          <div className="my-auto w-full max-w-md rounded-2xl border border-border bg-surface p-5 shadow-2xl sm:p-6">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-danger-light text-danger">
              <AlertTriangle size={27} />
            </div>

            <div className="mt-5 text-center">
              <h2 className="text-xl font-bold text-text-primary">
                Delete this exam?
              </h2>
              <p className="mt-2 break-words text-sm leading-6 text-text-secondary">
                Are you sure you want to delete{" "}
                <span className="font-semibold text-text-primary">
                  "{deleteExam.title}"
                </span>
                ? This action cannot be undone.
              </p>
            </div>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <button
                disabled={deleting}
                onClick={() => setDeleteExam(null)}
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

export default Exams;
