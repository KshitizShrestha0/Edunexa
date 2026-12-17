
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
  low: "bg-blue-50 text-blue-700",
  medium: "bg-amber-50 text-amber-700",
  high: "bg-red-50 text-red-700",
};

const statusStyles = {
  pending: "bg-amber-50 text-amber-700",
  submitted: "bg-blue-50 text-blue-700",
  late: "bg-red-50 text-red-700",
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
      const matchesSearch =
        assignment.title?.toLowerCase().includes(search.toLowerCase()) ||
        assignment.subject?.toLowerCase().includes(search.toLowerCase());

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

    if (!form.title.trim() || !form.subject.trim() || !form.dueDate) {
      return;
    }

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

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-gray-200 border-t-[#087e78]" />
      </div>
    );
  }

  return (
    <div className="space-y-7 pb-10">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Assignments</h1>
          <p className="mt-2 text-sm text-gray-500">
            Manage assignments, submissions and feedback.
          </p>
        </div>

        <button
          onClick={openCreateForm}
          className="flex items-center justify-center gap-2 rounded-xl bg-[#087e78] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#06635f]"
        >
          <Plus size={18} />
          New Assignment
        </button>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          {
            label: "Total Assignments",
            value: stats.total,
            icon: FileText,
            color: "text-[#087e78]",
            bg: "bg-[#e6f4f2]",
          },
          {
            label: "Pending",
            value: stats.pending,
            icon: Clock,
            color: "text-amber-600",
            bg: "bg-amber-50",
          },
          {
            label: "Submitted",
            value: stats.submitted,
            icon: CheckCircle2,
            color: "text-blue-600",
            bg: "bg-blue-50",
          },
          {
            label: "Late",
            value: stats.late,
            icon: AlertCircle,
            color: "text-red-600",
            bg: "bg-red-50",
          },
        ].map((item) => {
          const Icon = item.icon;

          return (
            <div
              key={item.label}
              className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <div className={`rounded-xl p-3 ${item.bg}`}>
                  <Icon size={21} className={item.color} />
                </div>
                <span className="text-2xl font-bold text-gray-900">
                  {item.value}
                </span>
              </div>

              <p className="mt-4 text-sm font-medium text-gray-500">
                {item.label}
              </p>
            </div>
          );
        })}
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-gray-100 bg-white p-4 shadow-sm sm:flex-row">
        <div className="relative flex-1">
          <Search
            size={18}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
          />

          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search assignments..."
            className="w-full rounded-xl border border-gray-200 py-3 pl-11 pr-4 text-sm outline-none focus:border-[#087e78]"
          />
        </div>

        <select
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
          className="rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-[#087e78]"
        >
          <option value="all">All assignments</option>
          <option value="pending">Pending</option>
          <option value="submitted">Submitted</option>
          <option value="late">Late</option>
        </select>

        <button
          onClick={loadAssignments}
          className="flex items-center justify-center gap-2 rounded-xl border border-gray-200 px-4 py-3 text-sm text-gray-600 hover:bg-gray-50"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="flex items-center justify-between rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-700">
          {error}
          <button
            onClick={() => setError("")}
            className="font-semibold"
          >
            ✕
          </button>
        </div>
      )}

      {filteredAssignments.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-300 bg-white px-6 py-16 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#e6f4f2]">
            <FileText size={25} className="text-[#087e78]" />
          </div>

          <h3 className="mt-4 text-lg font-bold text-gray-900">
            No assignments found
          </h3>

          <p className="mt-2 text-sm text-gray-500">
            Create your first assignment or change your search filter.
          </p>

          <button
            onClick={openCreateForm}
            className="mt-5 rounded-xl bg-[#087e78] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#06635f]"
          >
            Create Assignment
          </button>
        </div>
      ) : (
        <div className="grid gap-4 xl:grid-cols-2">
          {filteredAssignments.map((assignment) => {
            const submission = submissions[assignment._id];

            const teacher =
              typeof assignment.assignedTeacher === "object"
                ? assignment.assignedTeacher?.name
                : "";

            // Submission exists भने View Submission देखाउने।
            // Late status भए पनि submission छ भने Submit फेरि देखाउनु हुँदैन।
            const hasSubmission =
              Boolean(submission) || assignment.status === "submitted";

            return (
              <div
                key={assignment._id}
                className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm transition hover:shadow-md"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3">
                    <div className="rounded-xl bg-[#e6f4f2] p-3">
                      <FileText size={21} className="text-[#087e78]" />
                    </div>

                    <div className="min-w-0">
                      <h3 className="break-words text-lg font-bold text-gray-900">
                        {assignment.title}
                      </h3>
                      <p className="mt-1 text-sm text-gray-500">
                        {assignment.subject}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 gap-1">
                    <button
                      onClick={() => openEditForm(assignment)}
                      className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-[#087e78]"
                    >
                      <Pencil size={17} />
                    </button>

                    <button
                      onClick={() => setDeleteId(assignment._id)}
                      className="rounded-lg p-2 text-gray-400 hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                </div>

                {assignment.description && (
                  <p className="mt-4 line-clamp-2 text-sm leading-6 text-gray-600">
                    {assignment.description}
                  </p>
                )}

                <div className="mt-4 flex flex-wrap gap-2">
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                      statusStyles[assignment.status] ||
                      "bg-gray-100 text-gray-600"
                    }`}
                  >
                    {assignment.status}
                  </span>

                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                      priorityStyles[assignment.priority] ||
                      "bg-gray-100 text-gray-600"
                    }`}
                  >
                    {assignment.priority} priority
                  </span>
                </div>

                <div className="mt-5 space-y-3 border-t border-gray-100 pt-4">
                  <div className="flex items-center gap-2 text-sm text-gray-500">
                    <CalendarDays size={16} />
                    <span>Due: {formatDate(assignment.dueDate)}</span>
                  </div>

                  <div className="flex items-center gap-2 text-sm text-gray-500">
                    <GraduationCap size={16} />
                    <span>{teacher || "No teacher assigned"}</span>
                  </div>
                </div>

                {submission && (
                  <div className="mt-4 rounded-xl bg-gray-50 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-gray-600">
                        Submission
                      </span>

                      <span className="text-xs font-semibold capitalize text-blue-700">
                        {submission.status || "submitted"}
                      </span>
                    </div>

                    {submission.grade !== null &&
                      submission.grade !== undefined && (
                        <p className="mt-2 text-sm font-bold text-[#087e78]">
                          Grade: {submission.grade}/100
                        </p>
                      )}

                    {submission.feedback && (
                      <p className="mt-2 line-clamp-2 text-sm text-gray-600">
                        {submission.feedback}
                      </p>
                    )}

                    <button
                      onClick={() => openFeedback(assignment)}
                      className="mt-2 text-xs font-semibold text-[#087e78] hover:underline"
                    >
                      View submission and feedback
                    </button>
                  </div>
                )}

                <div className="mt-5 flex flex-wrap gap-2">
                  {hasSubmission ? (
                    <button
                      onClick={() => openFeedback(assignment)}
                      className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-[#087e78] px-4 py-2.5 text-sm font-semibold text-[#087e78] hover:bg-[#e6f4f2]"
                    >
                      <MessageSquare size={16} />
                      View Submission
                    </button>
                  ) : (
                    <button
                      onClick={() => openSubmitModal(assignment)}
                      className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#087e78] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#06635f]"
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
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/40 p-4">
          <form
            onSubmit={handleFormSubmit}
            className="my-8 w-full max-w-xl rounded-2xl bg-white p-6 shadow-xl"
          >
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-gray-900">
                  {editingId ? "Edit Assignment" : "Create Assignment"}
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  Enter your assignment details.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-lg p-2 text-gray-400 hover:bg-gray-100"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-gray-700">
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
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#087e78]"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-gray-700">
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
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#087e78]"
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
                    setForm({ ...form, description: event.target.value })
                  }
                  placeholder="Assignment instructions..."
                  className="w-full resize-none rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#087e78]"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-gray-700">
                  Assigned teacher
                </label>

                <select
                  value={form.assignedTeacher}
                  onChange={(event) =>
                    setForm({ ...form, assignedTeacher: event.target.value })
                  }
                  className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-[#087e78]"
                >
                  <option value="">Select a teacher</option>

                  {teachers.map((teacher) => (
                    <option key={teacher._id} value={teacher._id}>
                      {teacher.name} ({teacher.email})
                    </option>
                  ))}
                </select>

                {teachers.length === 0 && (
                  <p className="mt-1.5 text-xs text-amber-600">
                    No active teacher accounts found. You can create the
                    assignment, but submission requires an assigned teacher.
                  </p>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-gray-700">
                    Due date *
                  </label>

                  <input
                    required
                    type="date"
                    value={form.dueDate}
                    onChange={(event) =>
                      setForm({ ...form, dueDate: event.target.value })
                    }
                    className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#087e78]"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-gray-700">
                    Priority
                  </label>

                  <select
                    value={form.priority}
                    onChange={(event) =>
                      setForm({ ...form, priority: event.target.value })
                    }
                    className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-[#087e78]"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="mt-7 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-xl border border-gray-200 px-5 py-2.5 text-sm font-semibold text-gray-600 hover:bg-gray-50"
              >
                Cancel
              </button>

              <button
                disabled={saving}
                type="submit"
                className="rounded-xl bg-[#087e78] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#06635f] disabled:opacity-60"
              >
                {saving
                  ? "Saving..."
                  : editingId
                    ? "Update"
                    : "Create"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Submission modal */}
      {submitAssignment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/40 p-4">
          <form
            onSubmit={handleSubmission}
            className="my-8 w-full max-w-xl rounded-2xl bg-white p-6 shadow-xl"
          >
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-gray-900">
                  Submit Assignment
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  {submitAssignment.title}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSubmitAssignment(null)}
                className="rounded-lg p-2 text-gray-400 hover:bg-gray-100"
              >
                <X size={20} />
              </button>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-semibold text-gray-700">
                Your answer
              </label>

              <textarea
                rows={5}
                maxLength={10000}
                value={answer}
                onChange={(event) => setAnswer(event.target.value)}
                placeholder="Write your answer here..."
                className="w-full resize-none rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#087e78]"
              />

              <p className="mt-1 text-right text-xs text-gray-400">
                {answer.length}/10000
              </p>
            </div>

            <div className="mt-5">
              <label className="mb-2 block text-sm font-semibold text-gray-700">
                Attach files
              </label>

              <label className="flex cursor-pointer flex-col items-center rounded-xl border-2 border-dashed border-gray-200 p-6 text-center transition hover:border-[#087e78] hover:bg-[#e6f4f2]/40">
                <Upload size={24} className="text-[#087e78]" />

                <span className="mt-2 text-sm font-semibold text-gray-700">
                  Click to upload files
                </span>

                <span className="mt-1 text-xs text-gray-400">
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
                      className="flex items-center justify-between rounded-lg bg-gray-50 px-3 py-2 text-sm"
                    >
                      <span className="truncate text-gray-700">
                        {file.name}
                      </span>

                      <button
                        type="button"
                        onClick={() =>
                          setSelectedFiles((previous) =>
                            previous.filter((_, i) => i !== index)
                          )
                        }
                        className="ml-3 text-red-500 hover:text-red-700"
                      >
                        <X size={16} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-7 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setSubmitAssignment(null)}
                className="rounded-xl border border-gray-200 px-5 py-2.5 text-sm font-semibold text-gray-600 hover:bg-gray-50"
              >
                Cancel
              </button>

              <button
                disabled={submitting}
                type="submit"
                className="rounded-xl bg-[#087e78] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#06635f] disabled:opacity-60"
              >
                {submitting ? "Submitting..." : "Submit Assignment"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Submission details / feedback modal */}
      {feedbackAssignment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/40 p-4">
          <div className="my-8 w-full max-w-xl rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-gray-900">
                  Submission Details
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                  {feedbackAssignment.title}
                </p>
              </div>

              <button
                onClick={() => setFeedbackAssignment(null)}
                className="rounded-lg p-2 text-gray-400 hover:bg-gray-100"
              >
                <X size={20} />
              </button>
            </div>

            {feedbackLoading ? (
              <div className="py-10 text-center text-sm text-gray-500">
                Loading submission...
              </div>
            ) : (
              (() => {
                const submission = submissions[feedbackAssignment._id];

                if (!submission) {
                  return (
                    <p className="rounded-xl bg-gray-50 p-5 text-sm text-gray-500">
                      No submission found for this assignment.
                    </p>
                  );
                }

                return (
                  <div className="space-y-4">
                    <div className="rounded-xl bg-gray-50 p-4">
                      <p className="text-xs font-semibold uppercase text-gray-400">
                        Submission status
                      </p>

                      <p className="mt-1 font-semibold capitalize text-gray-800">
                        {submission.status || "submitted"}
                      </p>

                      <p className="mt-2 text-xs text-gray-500">
                        Submitted: {formatDate(submission.submittedAt)}
                      </p>
                    </div>

                    {submission.answer && (
                      <div>
                        <h3 className="mb-2 text-sm font-semibold text-gray-700">
                          Your answer
                        </h3>

                        <p className="whitespace-pre-wrap rounded-xl border border-gray-100 p-4 text-sm leading-6 text-gray-600">
                          {submission.answer}
                        </p>
                      </div>
                    )}

                    {submission.attachments?.length > 0 && (
                      <div>
                        <h3 className="mb-2 text-sm font-semibold text-gray-700">
                          Submitted files
                        </h3>

                        <div className="space-y-2">
                          {submission.attachments.map((file, index) => (
                            <button
                              key={`${file.publicId}-${index}`}
                              onClick={() =>
                                downloadAttachment(
                                  feedbackAssignment._id,
                                  index
                                )
                              }
                              className="flex w-full items-center justify-between rounded-xl border border-gray-100 p-3 text-left hover:bg-gray-50"
                            >
                              <span className="flex min-w-0 items-center gap-2 text-sm text-gray-700">
                                <FileText
                                  size={17}
                                  className="shrink-0 text-[#087e78]"
                                />
                                <span className="truncate">{file.name}</span>
                              </span>

                              <Download
                                size={17}
                                className="shrink-0 text-gray-400"
                              />
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="rounded-xl border border-[#d5ebe8] bg-[#e6f4f2] p-4">
                      <h3 className="text-sm font-semibold text-[#06635f]">
                        Teacher feedback
                      </h3>

                      {submission.grade !== null &&
                      submission.grade !== undefined ? (
                        <p className="mt-2 text-lg font-bold text-[#087e78]">
                          Grade: {submission.grade}/100
                        </p>
                      ) : (
                        <p className="mt-2 text-sm text-gray-500">
                          Grade not available yet.
                        </p>
                      )}

                      <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-gray-700">
                        {submission.feedback || "No feedback received yet."}
                      </p>
                    </div>

                    {submission.attempts?.length > 0 && (
                      <p className="text-xs text-gray-500">
                        Previous attempts: {submission.attempts.length}
                      </p>
                    )}
                  </div>
                );
              })()
            )}

            <div className="mt-6 flex justify-end">
              <button
                onClick={() => setFeedbackAssignment(null)}
                className="rounded-xl bg-[#087e78] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#06635f]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete confirmation */}
      {deleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50">
              <Trash2 size={22} className="text-red-600" />
            </div>

            <h2 className="mt-4 text-center text-lg font-bold text-gray-900">
              Delete Assignment?
            </h2>

            <p className="mt-2 text-center text-sm text-gray-500">
              This will permanently delete the assignment and its submission.
            </p>

            <div className="mt-6 flex gap-3">
              <button
                onClick={() => setDeleteId(null)}
                className="flex-1 rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-600 hover:bg-gray-50"
              >
                Cancel
              </button>

              <button
                disabled={deleting}
                onClick={handleDelete}
                className="flex-1 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
              >
                {deleting ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Center success popup */}
      {successMessage && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-7 text-center shadow-2xl">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-100">
              <CheckCircle2 size={34} className="text-green-600" />
            </div>

            <h2 className="mt-5 text-xl font-bold text-gray-900">
              Success!
            </h2>

            <p className="mt-2 text-sm text-gray-500">
              {successMessage}
            </p>

            <button
              onClick={() => setSuccessMessage("")}
              className="mt-6 w-full rounded-xl bg-[#087e78] px-5 py-3 text-sm font-semibold text-white hover:bg-[#06635f]"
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
