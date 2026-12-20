
import { useEffect, useMemo, useState } from "react";
import {
  Plus, Search, Pencil, Trash2, X, FileText, Upload,
  CalendarDays, Clock, CheckCircle2, AlertCircle,
  MessageSquare, Download, RefreshCw, GraduationCap,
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

const priorityStyles = {
  low: "bg-info-light text-info",
  medium: "bg-warning-light text-warning",
  high: "bg-danger-light text-danger",
};

const statusStyles = {
  pending: "bg-warning-light text-warning",
  submitted: "bg-info-light text-info",
  late: "bg-danger-light text-danger",
};

function formatDate(date) {
  if (!date) return "Not available";
  return new Date(date).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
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

      await api.post(
        `/assignments/${submitAssignment._id}/submit`,
        {
          answer: answer.trim(),
          attachments,
        }
      );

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
    "w-full min-w-0 rounded-xl border border-border bg-surface px-4 py-3 text-sm text-text-primary outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/10";

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-border border-t-primary" />
      </div>
    );
  }

  return (
    <div className="w-full min-w-0 space-y-5 pb-10 sm:space-y-6">
      {/* Header */}
      <div className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold text-text-primary sm:text-3xl">
            Assignments
          </h1>
          <p className="mt-1.5 text-sm text-text-secondary">
            Manage assignments, submissions and feedback.
          </p>
        </div>

        <button
          onClick={openCreateForm}
          className="flex w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white transition hover:bg-primary-hover sm:w-auto"
        >
          <Plus size={18} />
          New Assignment
        </button>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        {[
          {
            label: "Total Assignments",
            value: stats.total,
            icon: FileText,
            style: "bg-primary-light text-primary",
          },
          {
            label: "Pending",
            value: stats.pending,
            icon: Clock,
            style: "bg-warning-light text-warning",
          },
          {
            label: "Submitted",
            value: stats.submitted,
            icon: CheckCircle2,
            style: "bg-info-light text-info",
          },
          {
            label: "Late",
            value: stats.late,
            icon: AlertCircle,
            style: "bg-danger-light text-danger",
          },
        ].map((item) => (
          <div
            key={item.label}
            className="min-w-0 rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5"
          >
            <div className="flex items-center justify-between gap-2">
              <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl sm:h-11 sm:w-11 ${item.style}`}>
                <item.icon size={20} />
              </div>
              <span className="text-2xl font-bold text-text-primary">
                {item.value}
              </span>
            </div>
            <p className="mt-3 text-xs font-medium text-text-secondary sm:mt-4 sm:text-sm">
              {item.label}
            </p>
          </div>
        ))}
      </div>

      {/* Search and filters */}
      <div className="flex min-w-0 flex-col gap-3 rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5 lg:flex-row">
        <div className="relative min-w-0 flex-1">
          <Search
            size={18}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-text-secondary"
          />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search assignments..."
            className={`${inputClass} pl-11`}
          />
        </div>

        <div className="grid grid-cols-2 gap-2 sm:flex">
          <select
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
            className={`${inputClass} sm:min-w-[170px]`}
          >
            <option value="all">All assignments</option>
            <option value="pending">Pending</option>
            <option value="submitted">Submitted</option>
            <option value="late">Late</option>
          </select>

          <button
            onClick={loadAssignments}
            className="flex items-center justify-center gap-2 rounded-xl border border-border px-4 py-3 text-sm font-medium text-text-secondary transition hover:bg-page hover:text-primary"
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>
      </div>

      {/* Error message */}
      {error && (
        <div className="flex min-w-0 items-start justify-between gap-3 rounded-xl border border-danger/20 bg-danger-light p-4 text-sm text-danger">
          <span className="break-words">{error}</span>
          <button
            onClick={() => setError("")}
            className="shrink-0 font-semibold"
          >
            <X size={17} />
          </button>
        </div>
      )}

      {/* Assignment list */}
      {filteredAssignments.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-surface px-5 py-14 text-center sm:px-6 sm:py-16">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-light">
            <FileText size={25} className="text-primary" />
          </div>
          <h3 className="mt-4 text-lg font-bold text-text-primary">
            No assignments found
          </h3>
          <p className="mt-2 text-sm text-text-secondary">
            Create your first assignment or change your search filter.
          </p>
          <button
            onClick={openCreateForm}
            className="mt-5 w-full rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white transition hover:bg-primary-hover sm:w-auto"
          >
            Create Assignment
          </button>
        </div>
      ) : (
        <div className="grid min-w-0 grid-cols-1 gap-4 xl:grid-cols-2">
          {filteredAssignments.map((assignment) => {
            const submission = submissions[assignment._id];

            const teacher =
              typeof assignment.assignedTeacher === "object"
                ? assignment.assignedTeacher?.name
                : "";

            const hasSubmission =
              Boolean(submission) || assignment.status === "submitted";

            return (
              <div
                key={assignment._id}
                className="min-w-0 rounded-2xl border border-border bg-surface p-4 shadow-sm transition hover:shadow-md sm:p-5"
              >
                <div className="flex min-w-0 items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-light sm:h-12 sm:w-12">
                      <FileText size={21} className="text-primary" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="break-words font-bold text-text-primary sm:text-lg">
                        {assignment.title}
                      </h3>
                      <p className="mt-1 break-words text-sm text-text-secondary">
                        {assignment.subject}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 gap-1">
                    <button
                      onClick={() => openEditForm(assignment)}
                      className="rounded-lg p-2 text-text-secondary transition hover:bg-info-light hover:text-info"
                      title="Edit assignment"
                    >
                      <Pencil size={17} />
                    </button>
                    <button
                      onClick={() => setDeleteId(assignment._id)}
                      className="rounded-lg p-2 text-text-secondary transition hover:bg-danger-light hover:text-danger"
                      title="Delete assignment"
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                </div>

                {assignment.description && (
                  <p className="mt-4 line-clamp-2 break-words text-sm leading-6 text-text-secondary">
                    {assignment.description}
                  </p>
                )}

                <div className="mt-4 flex flex-wrap gap-2">
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                      statusStyles[assignment.status] ||
                      "bg-page text-text-secondary"
                    }`}
                  >
                    {assignment.status}
                  </span>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                      priorityStyles[assignment.priority] ||
                      "bg-page text-text-secondary"
                    }`}
                  >
                    {assignment.priority} priority
                  </span>
                </div>

                <div className="mt-5 min-w-0 space-y-3 border-t border-border pt-4">
                  <div className="flex min-w-0 items-start gap-2 text-sm text-text-secondary">
                    <CalendarDays size={16} className="mt-0.5 shrink-0" />
                    <span className="break-words">
                      Due: {formatDate(assignment.dueDate)}
                    </span>
                  </div>
                  <div className="flex min-w-0 items-start gap-2 text-sm text-text-secondary">
                    <GraduationCap size={16} className="mt-0.5 shrink-0" />
                    <span className="break-words">
                      {teacher || "No teacher assigned"}
                    </span>
                  </div>
                </div>

                {submission && (
                  <div className="mt-4 rounded-xl bg-page p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-text-secondary">
                        Submission
                      </span>
                      <span className="text-xs font-semibold capitalize text-info">
                        {submission.status || "submitted"}
                      </span>
                    </div>

                    {submission.grade !== null &&
                      submission.grade !== undefined && (
                        <p className="mt-2 text-sm font-bold text-primary">
                          Grade: {submission.grade}/100
                        </p>
                      )}

                    {submission.feedback && (
                      <p className="mt-2 line-clamp-2 break-words text-sm text-text-secondary">
                        {submission.feedback}
                      </p>
                    )}

                    <button
                      onClick={() => openFeedback(assignment)}
                      className="mt-2 text-xs font-semibold text-primary hover:underline"
                    >
                      View submission and feedback
                    </button>
                  </div>
                )}

                <div className="mt-5 border-t border-border pt-4">
                  {hasSubmission ? (
                    <button
                      onClick={() => openFeedback(assignment)}
                      className="flex w-full items-center justify-center gap-2 rounded-xl border border-primary px-4 py-3 text-sm font-semibold text-primary transition hover:bg-primary-light"
                    >
                      <MessageSquare size={16} />
                      View Submission
                    </button>
                  ) : (
                    <button
                      onClick={() => openSubmitModal(assignment)}
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-white transition hover:bg-primary-hover"
                    >
                      <Upload size={16} />
                      Submit Assignment
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-3 backdrop-blur-sm sm:p-5">
          <form
            onSubmit={handleFormSubmit}
            className="my-auto max-h-[94dvh] w-full max-w-xl overflow-y-auto rounded-2xl border border-border bg-surface p-4 shadow-2xl sm:p-6"
          >
            <div className="mb-5 flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-text-primary sm:text-xl">
                  {editingId ? "Edit Assignment" : "Create Assignment"}
                </h2>
                <p className="mt-1 text-sm text-text-secondary">
                  Enter your assignment details.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="shrink-0 rounded-lg p-2 text-text-secondary hover:bg-page"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-text-primary">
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
                <label className="mb-1.5 block text-sm font-semibold text-text-primary">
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
                <label className="mb-1.5 block text-sm font-semibold text-text-primary">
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
                <label className="mb-1.5 block text-sm font-semibold text-text-primary">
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

                {teachers.length === 0 && (
                  <p className="mt-1.5 text-xs text-warning">
                    No active teacher accounts found. You can create the
                    assignment, but submission requires an assigned teacher.
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-text-primary">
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
                  <label className="mb-1.5 block text-sm font-semibold text-text-primary">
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

            <div className="mt-6 flex flex-col-reverse gap-3 border-t border-border pt-4 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="w-full rounded-xl border border-border px-5 py-3 text-sm font-semibold text-text-secondary hover:bg-page sm:w-auto"
              >
                Cancel
              </button>
              <button
                disabled={saving}
                type="submit"
                className="w-full rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white transition hover:bg-primary-hover disabled:opacity-60 sm:w-auto"
              >
                {saving ? "Saving..." : editingId ? "Update" : "Create"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Submission modal */}
      {submitAssignment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-3 backdrop-blur-sm sm:p-5">
          <form
            onSubmit={handleSubmission}
            className="my-auto max-h-[94dvh] w-full max-w-xl overflow-y-auto rounded-2xl border border-border bg-surface p-4 shadow-2xl sm:p-6"
          >
            <div className="mb-5 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-lg font-bold text-text-primary sm:text-xl">
                  Submit Assignment
                </h2>
                <p className="mt-1 break-words text-sm text-text-secondary">
                  {submitAssignment.title}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSubmitAssignment(null)}
                className="shrink-0 rounded-lg p-2 text-text-secondary hover:bg-page"
              >
                <X size={20} />
              </button>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-semibold text-text-primary">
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
              <p className="mt-1 text-right text-xs text-text-secondary">
                {answer.length}/10000
              </p>
            </div>

            <div className="mt-5">
              <label className="mb-2 block text-sm font-semibold text-text-primary">
                Attach files
              </label>
              <label className="flex cursor-pointer flex-col items-center rounded-xl border-2 border-dashed border-border p-5 text-center transition hover:border-primary hover:bg-primary-light/30 sm:p-6">
                <Upload size={24} className="text-primary" />
                <span className="mt-2 text-sm font-semibold text-text-primary">
                  Click to upload files
                </span>
                <span className="mt-1 text-xs text-text-secondary">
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
                      className="flex min-w-0 items-center justify-between gap-3 rounded-lg bg-page px-3 py-2 text-sm"
                    >
                      <span className="min-w-0 truncate text-text-primary">
                        {file.name}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedFiles((previous) =>
                            previous.filter((_, i) => i !== index)
                          )
                        }
                        className="shrink-0 text-danger hover:text-red-700"
                      >
                        <X size={16} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-6 flex flex-col-reverse gap-3 border-t border-border pt-4 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setSubmitAssignment(null)}
                className="w-full rounded-xl border border-border px-5 py-3 text-sm font-semibold text-text-secondary hover:bg-page sm:w-auto"
              >
                Cancel
              </button>
              <button
                disabled={submitting}
                type="submit"
                className="w-full rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60 sm:w-auto"
              >
                {submitting ? "Submitting..." : "Submit Assignment"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Submission details / feedback modal */}
      {feedbackAssignment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-3 backdrop-blur-sm sm:p-5">
          <div className="my-auto max-h-[94dvh] w-full max-w-xl overflow-y-auto rounded-2xl border border-border bg-surface p-4 shadow-2xl sm:p-6">
            <div className="mb-5 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-lg font-bold text-text-primary sm:text-xl">
                  Submission Details
                </h2>
                <p className="mt-1 break-words text-sm text-text-secondary">
                  {feedbackAssignment.title}
                </p>
              </div>
              <button
                onClick={() => setFeedbackAssignment(null)}
                className="shrink-0 rounded-lg p-2 text-text-secondary hover:bg-page"
              >
                <X size={20} />
              </button>
            </div>

            {feedbackLoading ? (
              <div className="py-10 text-center text-sm text-text-secondary">
                Loading submission...
              </div>
            ) : (() => {
              const submission = submissions[feedbackAssignment._id];

              if (!submission) {
                return (
                  <p className="rounded-xl bg-page p-5 text-sm text-text-secondary">
                    No submission found for this assignment.
                  </p>
                );
              }

              return (
                <div className="space-y-4">
                  <div className="rounded-xl bg-page p-4">
                    <p className="text-xs font-semibold uppercase text-text-secondary">
                      Submission status
                    </p>
                    <p className="mt-1 font-semibold capitalize text-text-primary">
                      {submission.status || "submitted"}
                    </p>
                    <p className="mt-2 text-xs text-text-secondary">
                      Submitted: {formatDate(submission.submittedAt)}
                    </p>
                  </div>

                  {submission.answer && (
                    <div>
                      <h3 className="mb-2 text-sm font-semibold text-text-primary">
                        Your answer
                      </h3>
                      <p className="whitespace-pre-wrap break-words rounded-xl border border-border p-4 text-sm leading-6 text-text-secondary">
                        {submission.answer}
                      </p>
                    </div>
                  )}

                  {submission.attachments?.length > 0 && (
                    <div>
                      <h3 className="mb-2 text-sm font-semibold text-text-primary">
                        Submitted files
                      </h3>
                      <div className="space-y-2">
                        {submission.attachments.map((file, index) => (
                          <button
                            key={`${file.publicId}-${index}`}
                            onClick={() =>
                              downloadAttachment(feedbackAssignment._id, index)
                            }
                            className="flex w-full min-w-0 items-center justify-between gap-3 rounded-xl border border-border p-3 text-left transition hover:bg-page"
                          >
                            <span className="flex min-w-0 items-center gap-2 text-sm text-text-primary">
                              <FileText size={17} className="shrink-0 text-primary" />
                              <span className="truncate">{file.name}</span>
                            </span>
                            <Download size={17} className="shrink-0 text-text-secondary" />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="rounded-xl border border-primary/20 bg-primary-light p-4">
                    <h3 className="text-sm font-semibold text-primary">
                      Teacher feedback
                    </h3>
                    {submission.grade !== null &&
                    submission.grade !== undefined ? (
                      <p className="mt-2 text-lg font-bold text-primary">
                        Grade: {submission.grade}/100
                      </p>
                    ) : (
                      <p className="mt-2 text-sm text-text-secondary">
                        Grade not available yet.
                      </p>
                    )}
                    <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-text-primary">
                      {submission.feedback || "No feedback received yet."}
                    </p>
                  </div>

                  {submission.attempts?.length > 0 && (
                    <p className="text-xs text-text-secondary">
                      Previous attempts: {submission.attempts.length}
                    </p>
                  )}
                </div>
              );
            })()}

            <div className="mt-6 flex justify-end">
              <button
                onClick={() => setFeedbackAssignment(null)}
                className="w-full rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white hover:bg-primary-hover sm:w-auto"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete confirmation */}
      {deleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl border border-border bg-surface p-5 shadow-2xl sm:p-6">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-danger-light">
              <Trash2 size={22} className="text-danger" />
            </div>
            <h2 className="mt-4 text-center text-lg font-bold text-text-primary">
              Delete Assignment?
            </h2>
            <p className="mt-2 text-center text-sm text-text-secondary">
              This will permanently delete the assignment and its submission.
            </p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <button
                onClick={() => setDeleteId(null)}
                className="flex-1 rounded-xl border border-border px-4 py-3 text-sm font-semibold text-text-secondary hover:bg-page"
              >
                Cancel
              </button>
              <button
                disabled={deleting}
                onClick={handleDelete}
                className="flex-1 rounded-xl bg-danger px-4 py-3 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
              >
                {deleting ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Success popup */}
      {successMessage && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl border border-border bg-surface p-6 text-center shadow-2xl sm:p-7">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-success-light">
              <CheckCircle2 size={34} className="text-success" />
            </div>
            <h2 className="mt-5 text-xl font-bold text-text-primary">
              Success!
            </h2>
            <p className="mt-2 text-sm text-text-secondary">
              {successMessage}
            </p>
            <button
              onClick={() => setSuccessMessage("")}
              className="mt-6 w-full rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white hover:bg-primary-hover"
            >
              Okay
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default Assignments;
