
import { useEffect, useMemo, useState } from "react";
import {
  Plus,
  Search,
  RefreshCw,
  ClipboardList,
  Users,
  CalendarDays,
  X,
  CheckCircle2,
  Clock,
  AlertCircle,
  Eye,
  MessageSquare,
  LoaderCircle,
  GraduationCap,
} from "lucide-react";
import api from "../lib/api";

const initialForm = {
  title: "",
  subject: "",
  description: "",
  dueDate: "",
  priority: "medium",
  audience: "all",
  studentIds: [],
};

function getArray(data, key) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.[key])) return data[key];
  if (Array.isArray(data?.data?.[key])) return data.data[key];
  if (Array.isArray(data?.data)) return data.data;
  return [];
}

function formatDate(date) {
  if (!date) return "No due date";
  return new Date(date).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export default function TeacherAssignments() {
  const [assignments, setAssignments] = useState([]);
  const [students, setStudents] = useState([]);
  const [submissions, setSubmissions] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [selectedAssignment, setSelectedAssignment] = useState(null);
  const [showSubmissions, setShowSubmissions] = useState(false);

  const [form, setForm] = useState(initialForm);
  const [reviewing, setReviewing] = useState(null);
  const [reviewForm, setReviewForm] = useState({
    grade: "",
    feedback: "",
  });

  const [studentSearch, setStudentSearch] = useState("");

  const loadData = async () => {
    try {
      setLoading(true);
      setError("");

      const [assignmentRes, studentRes, submissionRes] =
        await Promise.all([
          api.get("/teacher/assignments"),
          api.get("/teacher/students", {
            params: { page: 1, limit: 100 },
          }),
          api.get("/teacher/submissions"),
        ]);

      setAssignments(getArray(assignmentRes.data, "assignments"));
      setStudents(getArray(studentRes.data, "students"));
      setSubmissions(getArray(submissionRes.data, "submissions"));
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Could not load assignment data. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredAssignments = useMemo(() => {
    const query = search.toLowerCase();

    return assignments.filter((item) =>
      `${item.title || ""} ${item.subject || ""}`
        .toLowerCase()
        .includes(query)
    );
  }, [assignments, search]);

  const filteredStudents = useMemo(() => {
    const query = studentSearch.toLowerCase();

    return students.filter((student) =>
      `${student.name || ""} ${student.email || ""}`
        .toLowerCase()
        .includes(query)
    );
  }, [students, studentSearch]);

  const assignmentSubmissions = useMemo(() => {
    if (!selectedAssignment) return [];

    return submissions.filter((item) => {
      const assignmentId =
        item.assignment?._id ||
        item.assignment?.id ||
        item.assignment;

      return String(assignmentId) === String(selectedAssignment._id);
    });
  }, [submissions, selectedAssignment]);

  const updateForm = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const toggleStudent = (studentId) => {
    setForm((prev) => ({
      ...prev,
      studentIds: prev.studentIds.includes(studentId)
        ? prev.studentIds.filter((id) => id !== studentId)
        : [...prev.studentIds, studentId],
    }));
  };

  const createAssignment = async (e) => {
    e.preventDefault();

    if (!form.title.trim() || !form.subject.trim() || !form.dueDate) {
      setError("Title, subject and due date are required.");
      return;
    }

    if (
      form.audience === "selected" &&
      form.studentIds.length === 0
    ) {
      setError("Please select at least one student.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const payload = {
        title: form.title.trim(),
        subject: form.subject.trim(),
        description: form.description.trim(),
        dueDate: form.dueDate,
        priority: form.priority,
        ...(form.audience === "selected"
          ? { studentIds: form.studentIds }
          : {}),
      };

      await api.post("/teacher/assignments", payload);

      setSuccess("Assignment created successfully.");
      setForm(initialForm);
      setShowCreate(false);
      await loadData();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Failed to create assignment."
      );
    } finally {
      setSaving(false);
    }
  };

  const openSubmissions = (assignment) => {
    setSelectedAssignment(assignment);
    setShowSubmissions(true);
    setReviewing(null);
  };

  const submitReview = async (e) => {
    e.preventDefault();

    if (
      reviewForm.grade === "" ||
      Number(reviewForm.grade) < 0 ||
      Number(reviewForm.grade) > 100
    ) {
      setError("Grade must be between 0 and 100.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      await api.patch(
        `/teacher/submissions/${reviewing._id}/review`,
        {
          grade: Number(reviewForm.grade),
          feedback: reviewForm.feedback,
        }
      );

      setSuccess("Result and feedback sent to student.");
      setReviewing(null);
      setReviewForm({ grade: "", feedback: "" });
      await loadData();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Failed to submit review."
      );
    } finally {
      setSaving(false);
    }
  };

  const downloadAttachment = async (submission, index) => {
    try {
      const response = await api.get(
        `/teacher/submissions/${submission._id}/attachments/${index}/download`
      );

      const url =
        response.data?.url ||
        response.data?.data?.url ||
        response.data?.downloadUrl;

      if (!url) {
        setError("Download URL not found.");
        return;
      }

      window.open(url, "_blank", "noopener,noreferrer");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Could not download attachment."
      );
    }
  };

  const stats = [
    {
      label: "Total assignments",
      value: assignments.length,
      icon: ClipboardList,
    },
    {
      label: "Total students",
      value: students.length,
      icon: Users,
    },
    {
      label: "Submissions",
      value: submissions.length,
      icon: CheckCircle2,
    },
    {
      label: "Pending review",
      value: submissions.filter(
        (item) => item.status !== "reviewed"
      ).length,
      icon: Clock,
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-teal-700">
              TEACHER PANEL
            </p>
            <h1 className="mt-1 text-2xl font-bold text-slate-900">
              Assignment Management
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Create assignments, manage students and review submissions.
            </p>
          </div>

          <div className="flex gap-2">
            <button
              onClick={loadData}
              className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100"
            >
              <RefreshCw size={16} />
              Refresh
            </button>

            <button
              onClick={() => {
                setError("");
                setShowCreate(true);
              }}
              className="flex items-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-teal-800"
            >
              <Plus size={18} />
              Create assignment
            </button>
          </div>
        </div>

        {/* Messages */}
        {error && (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <span className="flex items-center gap-2">
              <AlertCircle size={17} />
              {error}
            </span>
            <button onClick={() => setError("")}>
              <X size={17} />
            </button>
          </div>
        )}

        {success && (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
            <span className="flex items-center gap-2">
              <CheckCircle2 size={17} />
              {success}
            </span>
            <button onClick={() => setSuccess("")}>
              <X size={17} />
            </button>
          </div>
        )}

        {/* Statistics */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {stats.map((stat) => {
            const Icon = stat.icon;

            return (
              <div
                key={stat.label}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <div className="rounded-xl bg-teal-50 p-3 text-teal-700">
                    <Icon size={21} />
                  </div>
                  <span className="text-2xl font-bold text-slate-900">
                    {stat.value}
                  </span>
                </div>
                <p className="mt-4 text-sm font-medium text-slate-500">
                  {stat.label}
                </p>
              </div>
            );
          })}
        </div>

        {/* Assignments */}
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-bold text-slate-900">
                Your assignments
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Manage and review assignments given to students.
              </p>
            </div>

            <div className="relative">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search assignments..."
                className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-teal-600 sm:w-64"
              />
            </div>
          </div>

          {loading ? (
            <div className="flex justify-center py-16">
              <LoaderCircle
                className="animate-spin text-teal-700"
                size={30}
              />
            </div>
          ) : filteredAssignments.length === 0 ? (
            <div className="px-5 py-16 text-center">
              <ClipboardList
                size={40}
                className="mx-auto text-slate-300"
              />
              <h3 className="mt-3 font-semibold text-slate-800">
                No assignments found
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                Create your first assignment to get started.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {filteredAssignments.map((assignment) => {
                const count = submissions.filter((item) => {
                  const id =
                    item.assignment?._id ||
                    item.assignment?.id ||
                    item.assignment;

                  return String(id) === String(assignment._id);
                }).length;

                return (
                  <div
                    key={assignment._id}
                    className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-bold text-slate-900">
                          {assignment.title}
                        </h3>

                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                            assignment.priority === "high"
                              ? "bg-red-50 text-red-700"
                              : assignment.priority === "low"
                              ? "bg-slate-100 text-slate-600"
                              : "bg-amber-50 text-amber-700"
                          }`}
                        >
                          {assignment.priority || "medium"} priority
                        </span>
                      </div>

                      <p className="mt-1 text-sm text-teal-700">
                        {assignment.subject}
                      </p>

                      <p className="mt-2 line-clamp-2 text-sm text-slate-500">
                        {assignment.description || "No description provided."}
                      </p>

                      <div className="mt-3 flex flex-wrap gap-4 text-xs text-slate-500">
                        <span className="flex items-center gap-1.5">
                          <CalendarDays size={14} />
                          Due: {formatDate(assignment.dueDate)}
                        </span>

                        <span className="flex items-center gap-1.5">
                          <Users size={14} />
                          {count} submissions
                        </span>
                      </div>
                    </div>

                    <button
                      onClick={() => openSubmissions(assignment)}
                      className="flex shrink-0 items-center justify-center gap-2 rounded-xl border border-teal-200 bg-teal-50 px-4 py-2.5 text-sm font-semibold text-teal-800 hover:bg-teal-100"
                    >
                      <Eye size={16} />
                      View submissions
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Create Assignment Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4">
          <div className="my-auto w-full max-w-2xl rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 p-5">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Create assignment
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Add assignment details and select students.
                </p>
              </div>

              <button
                onClick={() => setShowCreate(false)}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={createAssignment} className="space-y-4 p-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                    Assignment title *
                  </label>
                  <input
                    required
                    value={form.title}
                    onChange={(e) =>
                      updateForm("title", e.target.value)
                    }
                    placeholder="e.g. Mathematics Assignment"
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-teal-600"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                    Subject *
                  </label>
                  <input
                    required
                    value={form.subject}
                    onChange={(e) =>
                      updateForm("subject", e.target.value)
                    }
                    placeholder="e.g. Mathematics"
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-teal-600"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                    Due date *
                  </label>
                  <input
                    required
                    type="date"
                    min={new Date().toISOString().split("T")[0]}
                    value={form.dueDate}
                    onChange={(e) =>
                      updateForm("dueDate", e.target.value)
                    }
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-teal-600"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                    Priority
                  </label>
                  <select
                    value={form.priority}
                    onChange={(e) =>
                      updateForm("priority", e.target.value)
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-teal-600"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                    Assign to
                  </label>
                  <select
                    value={form.audience}
                    onChange={(e) =>
                      updateForm("audience", e.target.value)
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-teal-600"
                  >
                    <option value="all">All students</option>
                    <option value="selected">Selected students</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                    Description
                  </label>
                  <textarea
                    rows={3}
                    value={form.description}
                    onChange={(e) =>
                      updateForm("description", e.target.value)
                    }
                    placeholder="Write assignment instructions..."
                    className="w-full resize-none rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-teal-600"
                  />
                </div>
              </div>

              {form.audience === "selected" && (
                <div className="rounded-xl border border-slate-200 p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <p className="text-sm font-semibold text-slate-800">
                      Select students
                    </p>
                    <span className="text-xs font-semibold text-teal-700">
                      {form.studentIds.length} selected
                    </span>
                  </div>

                  <input
                    value={studentSearch}
                    onChange={(e) => setStudentSearch(e.target.value)}
                    placeholder="Search students..."
                    className="mb-3 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-600"
                  />

                  <div className="max-h-48 space-y-2 overflow-y-auto">
                    {filteredStudents.map((student) => (
                      <label
                        key={student._id}
                        className="flex cursor-pointer items-center gap-3 rounded-lg p-2 hover:bg-slate-50"
                      >
                        <input
                          type="checkbox"
                          checked={form.studentIds.includes(student._id)}
                          onChange={() => toggleStudent(student._id)}
                          className="h-4 w-4 accent-teal-700"
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-slate-800">
                            {student.name}
                          </p>
                          <p className="text-xs text-slate-500">
                            {student.email}
                          </p>
                        </div>
                      </label>
                    ))}

                    {filteredStudents.length === 0 && (
                      <p className="py-4 text-center text-sm text-slate-500">
                        No students found.
                      </p>
                    )}
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60"
                >
                  {saving && (
                    <LoaderCircle size={16} className="animate-spin" />
                  )}
                  Create assignment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Submissions Modal */}
      {showSubmissions && selectedAssignment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4">
          <div className="my-auto w-full max-w-3xl rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 p-5">
              <div>
                <h2 className="font-bold text-slate-900">
                  Submissions
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  {selectedAssignment.title}
                </p>
              </div>

              <button
                onClick={() => {
                  setShowSubmissions(false);
                  setReviewing(null);
                }}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
              >
                <X size={20} />
              </button>
            </div>

            <div className="max-h-[65vh] space-y-3 overflow-y-auto p-5">
              {assignmentSubmissions.length === 0 ? (
                <div className="py-12 text-center">
                  <GraduationCap
                    size={40}
                    className="mx-auto text-slate-300"
                  />
                  <p className="mt-3 font-semibold text-slate-800">
                    No submissions yet
                  </p>
                  <p className="mt-1 text-sm text-slate-500">
                    Student submissions will appear here.
                  </p>
                </div>
              ) : (
                assignmentSubmissions.map((submission) => (
                  <div
                    key={submission._id}
                    className="rounded-xl border border-slate-200 p-4"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <p className="font-semibold text-slate-900">
                          {submission.student?.name || "Student"}
                        </p>
                        <p className="text-sm text-slate-500">
                          {submission.student?.email || ""}
                        </p>
                        <p className="mt-2 text-xs text-slate-400">
                          Submitted: {formatDate(submission.submittedAt)}
                        </p>
                      </div>

                      <span
                        className={`w-fit rounded-full px-3 py-1 text-xs font-semibold ${
                          submission.status === "reviewed"
                            ? "bg-green-50 text-green-700"
                            : "bg-amber-50 text-amber-700"
                        }`}
                      >
                        {submission.status === "reviewed"
                          ? "Reviewed"
                          : "Pending review"}
                      </span>
                    </div>

                    {submission.answer && (
                      <div className="mt-3 rounded-lg bg-slate-50 p-3">
                        <p className="mb-1 text-xs font-semibold uppercase text-slate-500">
                          Student answer
                        </p>
                        <p className="whitespace-pre-wrap text-sm text-slate-700">
                          {submission.answer}
                        </p>
                      </div>
                    )}

                    {submission.attachments?.length > 0 && (
                      <div className="mt-3">
                        <p className="mb-2 text-xs font-semibold text-slate-600">
                          Attachments
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {submission.attachments.map((file, index) => (
                            <button
                              key={index}
                              onClick={() =>
                                downloadAttachment(submission, index)
                              }
                              className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-teal-700 hover:bg-teal-50"
                            >
                              {file.originalName ||
                                file.name ||
                                `Attachment ${index + 1}`}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {submission.status === "reviewed" && (
                      <div className="mt-3 rounded-lg bg-green-50 p-3 text-sm">
                        <p className="font-semibold text-green-800">
                          Grade: {submission.grade ?? "Not graded"}
                        </p>
                        {submission.feedback && (
                          <p className="mt-1 text-green-700">
                            {submission.feedback}
                          </p>
                        )}
                      </div>
                    )}

                    <div className="mt-4 flex justify-end">
                      <button
                        onClick={() => {
                          setReviewing(submission);
                          setReviewForm({
                            grade: submission.grade ?? "",
                            feedback: submission.feedback || "",
                          });
                        }}
                        className="flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800"
                      >
                        <MessageSquare size={15} />
                        {submission.status === "reviewed"
                          ? "Edit review"
                          : "Review submission"}
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Review Form */}
            {reviewing && (
              <form
                onSubmit={submitReview}
                className="border-t border-slate-100 bg-slate-50 p-5"
              >
                <h3 className="mb-3 font-bold text-slate-900">
                  Review: {reviewing.student?.name || "Student"}
                </h3>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-sm font-semibold text-slate-700">
                      Grade (0–100)
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      required
                      value={reviewForm.grade}
                      onChange={(e) =>
                        setReviewForm((prev) => ({
                          ...prev,
                          grade: e.target.value,
                        }))
                      }
                      placeholder="Enter grade"
                      className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-teal-600"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-sm font-semibold text-slate-700">
                      Feedback
                    </label>
                    <input
                      value={reviewForm.feedback}
                      onChange={(e) =>
                        setReviewForm((prev) => ({
                          ...prev,
                          feedback: e.target.value,
                        }))
                      }
                      placeholder="Write feedback..."
                      className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-teal-600"
                    />
                  </div>
                </div>

                <div className="mt-4 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setReviewing(null)}
                    className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={saving}
                    className="flex items-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60"
                  >
                    {saving && (
                      <LoaderCircle size={16} className="animate-spin" />
                    )}
                    Send result
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
