import { useEffect, useMemo, useState } from "react";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  FileText,
  Upload,
  CalendarDays,
  Clock,
  CheckCircle2,
  AlertCircle,
  MessageSquare,
  Download,
  RefreshCw,
  GraduationCap,
} from "lucide-react";
import api from "../lib/api";

const initialForm = {
  title: "",
  subject: "",
  description: "",
  assignedTeacher: "",
  dueDate: "",
  priority: "medium",
};

const statusTabs = [
  { key: "all", label: "All" },
  { key: "pending", label: "To Do" },
  { key: "late", label: "In Progress" },
  { key: "submitted", label: "Submit" },
];

function formatDate(date) {
  if (!date) return "Not available";
  return new Date(date).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function getProgressForStatus(status, hasSubmission) {
  if (hasSubmission || status === "submitted") return 100;
  if (status === "late") return 65;
  return 25;
}

function Assignments() {
  const [assignments, setAssignments] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [submissions, setSubmissions] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(initialForm);
  const [saving, setSaving] = useState(false);

  const [deleteId, setDeleteId] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [submitAssignment, setSubmitAssignment] = useState(null);
  const [answer, setAnswer] = useState("");
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  const [feedbackAssignment, setFeedbackAssignment] = useState(null);
  const [feedbackLoading, setFeedbackLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");

  const loadAssignments = async () => {
    try {
      setError("");

      const [assignmentResponse, teacherResponse] = await Promise.all([
        api.get("/assignments"),
        api.get("/users/teachers"),
      ]);

      const assignmentList = assignmentResponse.data.data || [];

      setAssignments(assignmentList);
      setTeachers(teacherResponse.data.data || []);

      const submissionResults = await Promise.all(
        assignmentList.map(async (assignment) => {
          try {
            const response = await api.get(
              `/assignments/${assignment._id}/submission`
            );
            return [assignment._id, response.data.data];
          } catch {
            return [assignment._id, null];
          }
        })
      );

      setSubmissions(Object.fromEntries(submissionResults));
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Could not load assignments. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAssignments();
  }, []);

  useEffect(() => {
    if (!successMessage) return;
    const timeout = setTimeout(() => setSuccessMessage(""), 3500);
    return () => clearTimeout(timeout);
  }, [successMessage]);

  const filteredAssignments = useMemo(() => {
    return assignments.filter((assignment) => {
      const query = search.toLowerCase();

      const matchesSearch =
        assignment.title?.toLowerCase().includes(query) ||
        assignment.subject?.toLowerCase().includes(query);

      const matchesFilter =
        filter === "all" || assignment.status === filter;

      return matchesSearch && matchesFilter;
    });
  }, [assignments, search, filter]);

  const stats = {
    total: assignments.length,
    pending: assignments.filter((item) => item.status === "pending").length,
    submitted: assignments.filter((item) => item.status === "submitted").length,
    late: assignments.filter((item) => item.status === "late").length,
  };

  const openCreateForm = () => {
    setEditingId(null);
    setForm(initialForm);
    setShowForm(true);
  };

  const openEditForm = (assignment) => {
    setEditingId(assignment._id);
    setForm({
      title: assignment.title || "",
      subject: assignment.subject || "",
      description: assignment.description || "",
      assignedTeacher: assignment.assignedTeacher?._id || "",
      dueDate: assignment.dueDate
        ? new Date(assignment.dueDate).toISOString().slice(0, 10)
        : "",
      priority: assignment.priority || "medium",
    });
    setShowForm(true);
  };

  const handleFormSubmit = async (event) => {
    event.preventDefault();

    if (!form.title.trim() || !form.subject.trim() || !form.dueDate) return;

    try {
      setSaving(true);

      const payload = {
        ...form,
        title: form.title.trim(),
        subject: form.subject.trim(),
        description: form.description.trim(),
        assignedTeacher: form.assignedTeacher || null,
      };

      const wasEditing = Boolean(editingId);

      if (editingId) {
        await api.patch(`/assignments/${editingId}`, payload);
      } else {
        await api.post("/assignments", payload);
      }

      setShowForm(false);
      setForm(initialForm);
      setEditingId(null);

      await loadAssignments();

      setSuccessMessage(
        wasEditing
          ? "Assignment updated successfully!"
          : "Assignment created successfully!"
      );
    } catch (err) {
      setError(err.response?.data?.message || "Could not save assignment.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;

    try {
      setDeleting(true);
      await api.delete(`/assignments/${deleteId}`);
      setDeleteId(null);
      await loadAssignments();
      setSuccessMessage("Assignment deleted successfully!");
    } catch (err) {
      setError(err.response?.data?.message || "Could not delete assignment.");
    } finally {
      setDeleting(false);
    }
  };

  const openSubmitModal = (assignment) => {
    setSubmitAssignment(assignment);
    setAnswer("");
    setSelectedFiles([]);
  };

  const handleFileChange = (event) => {
    const files = Array.from(event.target.files || []);

    const allowedTypes = [
      "application/pdf",
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (files.length > 5) {
      setError("You can upload a maximum of 5 files.");
      event.target.value = "";
      return;
    }

    const invalidFile = files.find(
      (file) =>
        !allowedTypes.includes(file.type) ||
        file.size > 10 * 1024 * 1024 ||
        file.size === 0
    );

    if (invalidFile) {
      setError("Only PDF, JPG, PNG and WEBP files up to 10 MB are allowed.");
      event.target.value = "";
      return;
    }

    setSelectedFiles(files);
  };

  const handleSubmission = async (event) => {
    event.preventDefault();

    if (!answer.trim() && selectedFiles.length === 0) {
      setError("Write an answer or attach at least one file.");
      return;
    }

    if (!submitAssignment.assignedTeacher) {
      setError(
        "This assignment has no assigned teacher. Edit it and select a teacher first."
      );
      return;
    }

    try {
      setSubmitting(true);
      setError("");

      let attachments = [];

      if (selectedFiles.length > 0) {
        const formData = new FormData();

        selectedFiles.forEach((file) => {
          formData.append("files", file);
        });

        const uploadResponse = await api.post(
          "/assignments/upload",
          formData,
          {
            headers: {
              "Content-Type": "multipart/form-data",
            },
          }
        );

        attachments = uploadResponse.data.files || [];
      }

      await api.post(`/assignments/${submitAssignment._id}/submit`, {
        answer: answer.trim(),
        attachments,
      });

      setSubmitAssignment(null);
      setAnswer("");
      setSelectedFiles([]);

      await loadAssignments();
      setSuccessMessage("Assignment submitted successfully!");
    } catch (err) {
      setError(
        err.response?.data?.message || "Could not submit assignment."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const openFeedback = async (assignment) => {
    setFeedbackAssignment(assignment);
    setFeedbackLoading(true);

    try {
      const response = await api.get(
        `/assignments/${assignment._id}/submission`
      );

      setSubmissions((previous) => ({
        ...previous,
        [assignment._id]: response.data.data,
      }));
    } catch (err) {
      setError(err.response?.data?.message || "Could not load submission.");
    } finally {
      setFeedbackLoading(false);
    }
  };

  const downloadAttachment = async (assignmentId, index) => {
    try {
      const response = await api.get(
        `/assignments/${assignmentId}/submission/attachments/${index}/download`
      );

      if (response.data.downloadUrl) {
        window.open(
          response.data.downloadUrl,
          "_blank",
          "noopener,noreferrer"
        );
      }
    } catch (err) {
      setError(err.response?.data?.message || "Could not download attachment.");
    }
  };

  const inputClass =
    "w-full min-w-0 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15";

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-[#2563EB]" />
      </div>
    );
  }

  const activeFeedbackSubmission = feedbackAssignment
    ? submissions[feedbackAssignment._id]
    : null;

  return (
    <div className="w-full min-w-0 space-y-5 pb-10 sm:space-y-6">
      {/* Top Section Header (matches Scholliy bar + badge) */}
      <div className="flex min-w-0 flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div className="flex items-center gap-3">
          <span className="h-7 w-1.5 rounded-full bg-[#2563EB]" />
          <div>
            <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
              Assignment
            </h1>
            <p className="text-xs text-slate-500">
              Manage assignments, submissions and feedback.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700">
            <FileText size={15} className="text-slate-500" />
            <span>Total Assignments</span>
            <span className="rounded-md bg-[#2563EB] px-2 py-0.5 text-white">
              {stats.total}
            </span>
          </div>

          <button
            onClick={openCreateForm}
            className="flex items-center justify-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#1D4ED8] sm:text-sm"
          >
            <Plus size={16} />
            New Assignment
          </button>
        </div>
      </div>

      {/* Segmented Status Tabs (matches To Do / In Progress / Submit) */}
      <div className="grid grid-cols-2 gap-2.5 rounded-2xl border border-slate-200/80 bg-white p-2 shadow-xs sm:grid-cols-4">
        {statusTabs.map((tab) => {
          const active = filter === tab.key;
          const count =
            tab.key === "all"
              ? stats.total
              : tab.key === "pending"
              ? stats.pending
              : tab.key === "late"
              ? stats.late
              : stats.submitted;

          return (
            <button
              key={tab.key}
              onClick={() => setFilter(tab.key)}
              className={`flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition sm:text-sm ${
                active
                  ? "bg-slate-200/90 text-slate-900 shadow-2xs"
                  : "bg-slate-50/70 text-slate-600 hover:bg-slate-100"
              }`}
            >
              <span>{tab.label}</span>
              <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-bold text-slate-600">
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Compact Search & Refresh Row */}
      <div className="flex min-w-0 flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs sm:flex-row sm:items-center sm:p-4">
        <div className="relative min-w-0 flex-1">
          <Search
            size={17}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search here..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 pl-10 pr-4 text-sm text-slate-900 outline-none transition focus:border-[#2563EB] focus:bg-white"
          />
        </div>

        <button
          onClick={loadAssignments}
          className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50 hover:text-[#2563EB]"
        >
          <RefreshCw size={15} />
          Refresh
        </button>
      </div>

      {/* Error / Success Messages */}
      {error && (
        <div className="flex min-w-0 items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <span className="break-words">{error}</span>
          <button
            onClick={() => setError("")}
            className="shrink-0 font-semibold"
          >
            <X size={17} />
          </button>
        </div>
      )}

      {successMessage && (
        <div className="flex min-w-0 items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-semibold text-emerald-700">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={17} />
            <span>{successMessage}</span>
          </div>
          <button onClick={() => setSuccessMessage("")}>
            <X size={17} />
          </button>
        </div>
      )}

      {/* Assignment Grid (matches 3-column Scholliy cards) */}
      {filteredAssignments.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-14 text-center sm:px-6 sm:py-16">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50">
            <FileText size={25} className="text-[#2563EB]" />
          </div>
          <h3 className="mt-4 text-lg font-bold text-slate-900">
            No assignments found
          </h3>
          <p className="mt-2 text-sm text-slate-500">
            Create your first assignment or change your search filter.
          </p>
          <button
            onClick={openCreateForm}
            className="mt-5 w-full rounded-xl bg-[#2563EB] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#1D4ED8] sm:w-auto"
          >
            Create Assignment
          </button>
        </div>
      ) : (
        <div className="grid min-w-0 grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filteredAssignments.map((assignment) => {
            const submission = submissions[assignment._id];
            const teacher =
              typeof assignment.assignedTeacher === "object"
                ? assignment.assignedTeacher?.name
                : "";
            const hasSubmission =
              Boolean(submission) || assignment.status === "submitted";
            const progress = getProgressForStatus(
              assignment.status,
              hasSubmission
            );

            return (
              <article
                key={assignment._id}
                className="flex min-w-0 flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_6px_24px_-12px_rgba(15,23,42,0.12)] transition hover:border-blue-200 hover:shadow-[0_12px_28px_-12px_rgba(37,99,235,0.18)]"
              >
                <div>
                  {/* Card Header: Title + Assigned Date + Edit/Delete */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="truncate text-base font-bold text-slate-900">
                        {assignment.title}
                      </h3>
                      <p className="mt-0.5 text-[11px] text-slate-400">
                        {assignment.subject}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <span className="mr-1 hidden items-center gap-1 text-[11px] text-slate-400 sm:inline-flex">
                        <CalendarDays size={12} />
                        {formatDate(assignment.createdAt || assignment.dueDate)}
                      </span>
                      <button
                        onClick={() => openEditForm(assignment)}
                        className="rounded-lg p-1.5 text-slate-400 transition hover:bg-blue-50 hover:text-[#2563EB]"
                        title="Edit assignment"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        onClick={() => setDeleteId(assignment._id)}
                        className="rounded-lg p-1.5 text-slate-400 transition hover:bg-red-50 hover:text-red-600"
                        title="Delete assignment"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>

                  {/* Description */}
                  <p className="mt-3 line-clamp-2 text-xs leading-5 text-slate-500">
                    {assignment.description ||
                      "Complete and submit this assignment before the due date."}
                  </p>

                  {/* Pill Badges (matches mint Marks/Priority + amber Deadline / lavender Submitted) */}
                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-md bg-emerald-100/90 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 capitalize">
                      <Clock size={12} />
                      {assignment.priority || "medium"} Priority
                    </span>

                    {hasSubmission ? (
                      <span className="inline-flex items-center gap-1 rounded-md bg-violet-100 px-2.5 py-1 text-[11px] font-semibold text-violet-700">
                        <CheckCircle2 size={12} />
                        Submitted · {formatDate(submission?.submittedAt || assignment.dueDate)}
                      </span>
                    ) : (
                      <span
                        className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold ${
                          assignment.status === "late"
                            ? "bg-red-100 text-red-700"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        <CalendarDays size={12} />
                        Deadline {formatDate(assignment.dueDate)}
                      </span>
                    )}
                  </div>

                  {/* Progress Bar */}
                  <div className="mt-4">
                    <div className="mb-1.5 flex items-center justify-between text-[11px] font-medium text-slate-500">
                      <span>Assignment Progress</span>
                      <span className="font-semibold text-emerald-600">
                        {progress}%
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full transition-all ${
                          hasSubmission
                            ? "bg-emerald-500"
                            : assignment.status === "late"
                            ? "bg-amber-500"
                            : "bg-[#2563EB]"
                        }`}
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                  </div>

                  {/* Optional Grade/Feedback Preview */}
                  {submission &&
                    (submission.grade !== null &&
                      submission.grade !== undefined) && (
                      <div className="mt-3 flex items-center justify-between rounded-lg bg-slate-50 px-3 py-1.5 text-xs">
                        <span className="font-medium text-slate-500">
                          Grade
                        </span>
                        <span className="font-bold text-[#2563EB]">
                          {submission.grade}/100
                        </span>
                      </div>
                    )}
                </div>

                {/* Card Footer: Teacher + Action Pill */}
                <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3.5">
                  <div className="flex min-w-0 items-center gap-1.5 text-xs text-slate-500">
                    <GraduationCap size={14} className="shrink-0 text-slate-400" />
                    <span className="truncate">
                      {teacher || "No teacher assigned"}
                    </span>
                  </div>

                  {hasSubmission ? (
                    <button
                      onClick={() => openFeedback(assignment)}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-emerald-100 px-3 py-1.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-200"
                    >
                      <MessageSquare size={13} />
                      Completed
                    </button>
                  ) : (
                    <button
                      onClick={() => openSubmitModal(assignment)}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-[#2563EB] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#1D4ED8]"
                    >
                      <Upload size={13} />
                      Submit
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Create / Edit Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-3 backdrop-blur-xs sm:p-5">
          <form
            onSubmit={handleFormSubmit}
            className="my-auto max-h-[94dvh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl sm:p-6"
          >
            <div className="mb-5 flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900 sm:text-xl">
                  {editingId ? "Edit Assignment" : "Create Assignment"}
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Enter your assignment details.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="shrink-0 rounded-lg p-2 text-slate-400 hover:bg-slate-100"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-900">
                  Assignment title *
                </label>
                <input
                  required
                  maxLength={120}
                  value={form.title}
                  onChange={(event) =>
                    setForm({ ...form, title: event.target.value })
                  }
                  placeholder="e.g. Mathematics Assignment"
                  className={inputClass}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-900">
                  Subject *
                </label>
                <input
                  required
                  maxLength={100}
                  value={form.subject}
                  onChange={(event) =>
                    setForm({ ...form, subject: event.target.value })
                  }
                  placeholder="e.g. Mathematics"
                  className={inputClass}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-900">
                  Description
                </label>
                <textarea
                  rows={3}
                  maxLength={2000}
                  value={form.description}
                  onChange={(event) =>
                    setForm({ ...form, description: event.target.value })
                  }
                  placeholder="Assignment instructions..."
                  className={`${inputClass} resize-none`}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-900">
                  Assigned teacher
                </label>
                <select
                  value={form.assignedTeacher}
                  onChange={(event) =>
                    setForm({ ...form, assignedTeacher: event.target.value })
                  }
                  className={inputClass}
                >
                  <option value="">Select a teacher</option>
                  {teachers.map((teacher) => (
                    <option key={teacher._id} value={teacher._id}>
                      {teacher.name} ({teacher.email})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-slate-900">
                    Due date *
                  </label>
                  <input
                    required
                    type="date"
                    value={form.dueDate}
                    onChange={(event) =>
                      setForm({ ...form, dueDate: event.target.value })
                    }
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-slate-900">
                    Priority
                  </label>
                  <select
                    value={form.priority}
                    onChange={(event) =>
                      setForm({ ...form, priority: event.target.value })
                    }
                    className={inputClass}
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-col-reverse gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="w-full rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50 sm:w-auto"
              >
                Cancel
              </button>
              <button
                disabled={saving}
                type="submit"
                className="w-full rounded-xl bg-[#2563EB] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#1D4ED8] disabled:opacity-60 sm:w-auto"
              >
                {saving ? "Saving..." : editingId ? "Update" : "Create"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Submission Modal */}
      {submitAssignment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-3 backdrop-blur-xs sm:p-5">
          <form
            onSubmit={handleSubmission}
            className="my-auto max-h-[94dvh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl sm:p-6"
          >
            <div className="mb-5 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-lg font-bold text-slate-900 sm:text-xl">
                  Submit Assignment
                </h2>
                <p className="mt-1 break-words text-sm text-slate-500">
                  {submitAssignment.title}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSubmitAssignment(null)}
                className="shrink-0 rounded-lg p-2 text-slate-400 hover:bg-slate-100"
              >
                <X size={20} />
              </button>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-900">
                Your answer
              </label>
              <textarea
                rows={5}
                maxLength={10000}
                value={answer}
                onChange={(event) => setAnswer(event.target.value)}
                placeholder="Write your answer here..."
                className={`${inputClass} resize-none`}
              />
            </div>

            <div className="mt-5">
              <label className="mb-2 block text-sm font-semibold text-slate-900">
                Attach files
              </label>
              <label className="flex cursor-pointer flex-col items-center rounded-xl border-2 border-dashed border-slate-200 p-5 text-center transition hover:border-[#2563EB] hover:bg-blue-50/40 sm:p-6">
                <Upload size={24} className="text-[#2563EB]" />
                <span className="mt-2 text-sm font-semibold text-slate-900">
                  Click to upload files
                </span>
                <span className="mt-1 text-xs text-slate-500">
                  PDF, JPG, PNG, WEBP · Maximum 5 files · 10 MB each
                </span>
                <input
                  type="file"
                  multiple
                  accept=".pdf,.jpg,.jpeg,.png,.webp"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>

              {selectedFiles.length > 0 && (
                <div className="mt-3 space-y-2">
                  {selectedFiles.map((file, index) => (
                    <div
                      key={`${file.name}-${index}`}
                      className="flex min-w-0 items-center justify-between gap-3 rounded-lg bg-slate-50 px-3 py-2 text-sm"
                    >
                      <span className="min-w-0 truncate text-slate-900">
                        {file.name}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedFiles((previous) =>
                            previous.filter((_, i) => i !== index)
                          )
                        }
                        className="shrink-0 text-red-600 hover:text-red-700"
                      >
                        <X size={16} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-6 flex flex-col-reverse gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setSubmitAssignment(null)}
                className="w-full rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50 sm:w-auto"
              >
                Cancel
              </button>
              <button
                disabled={submitting}
                type="submit"
                className="w-full rounded-xl bg-[#2563EB] px-5 py-3 text-sm font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-60 sm:w-auto"
              >
                {submitting ? "Submitting..." : "Submit Assignment"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Submission Details / Feedback Modal */}
      {feedbackAssignment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-3 backdrop-blur-xs sm:p-5">
          <div className="my-auto max-h-[92dvh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-6">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Submission &amp; Feedback
                </h2>
                <p className="mt-0.5 text-sm text-slate-500">
                  {feedbackAssignment.title}
                </p>
              </div>
              <button
                onClick={() => setFeedbackAssignment(null)}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
              >
                <X size={20} />
              </button>
            </div>

            {feedbackLoading ? (
              <div className="flex justify-center py-10">
                <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-[#2563EB]" />
              </div>
            ) : !activeFeedbackSubmission ? (
              <p className="py-8 text-center text-sm text-slate-500">
                No submission record found yet.
              </p>
            ) : (
              <div className="mt-4 space-y-4 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 p-3.5">
                  <span className="font-medium text-slate-600">
                    Status:{" "}
                    <strong className="capitalize text-slate-900">
                      {activeFeedbackSubmission.status || "submitted"}
                    </strong>
                  </span>
                  {activeFeedbackSubmission.grade !== null &&
                    activeFeedbackSubmission.grade !== undefined && (
                      <span className="rounded-lg bg-emerald-100 px-3 py-1 font-bold text-emerald-700">
                        Grade: {activeFeedbackSubmission.grade}/100
                      </span>
                    )}
                </div>

                {activeFeedbackSubmission.answer && (
                  <div>
                    <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-slate-400">
                      Submitted Answer
                    </p>
                    <div className="whitespace-pre-wrap rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-slate-700">
                      {activeFeedbackSubmission.answer}
                    </div>
                  </div>
                )}

                {activeFeedbackSubmission.attachments?.length > 0 && (
                  <div>
                    <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-slate-400">
                      Attachments
                    </p>
                    <div className="space-y-2">
                      {activeFeedbackSubmission.attachments.map((file, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() =>
                            downloadAttachment(feedbackAssignment._id, idx)
                          }
                          className="flex w-full items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2.5 text-left text-xs font-semibold text-[#2563EB] hover:bg-blue-50"
                        >
                          <span className="truncate">
                            {file.originalName || file.name || `Attachment ${idx + 1}`}
                          </span>
                          <Download size={15} className="shrink-0" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {activeFeedbackSubmission.feedback && (
                  <div>
                    <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-slate-400">
                      Teacher Feedback
                    </p>
                    <div className="rounded-xl border border-blue-100 bg-blue-50/60 p-3.5 text-slate-800">
                      {activeFeedbackSubmission.feedback}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3 backdrop-blur-xs sm:p-4">
          <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-5 text-center shadow-2xl sm:p-6">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-100 text-red-600">
              <Trash2 size={22} />
            </div>
            <h3 className="mt-4 text-lg font-bold text-slate-900">
              Delete Assignment?
            </h3>
            <p className="mt-2 text-sm text-slate-500">
              This action cannot be undone.
            </p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <button
                onClick={() => setDeleteId(null)}
                className="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                disabled={deleting}
                onClick={handleDelete}
                className="flex-1 rounded-xl bg-red-600 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
              >
                {deleting ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Assignments;