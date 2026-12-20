
import { useEffect, useMemo, useState } from "react";
import {
  Plus, Search, RefreshCw, ClipboardList, Users,
  CalendarDays, X, CheckCircle2, Clock, AlertCircle,
  Eye, MessageSquare, LoaderCircle, GraduationCap,
  BookOpen, Filter, FileText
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

  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return "No due date";

  return parsed.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function getAssignmentStatus(item) {
  const status = String(item.status || "active").toLowerCase();

  if (status === "draft") return "draft";
  if (status === "closed" || status === "completed") return "closed";

  if (item.dueDate && new Date(item.dueDate) < new Date()) {
    return "closed";
  }

  return "active";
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
  const [courseFilter, setCourseFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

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

      const results = await Promise.allSettled([
        api.get("/teacher/assignments"),
        api.get("/teacher/submissions"),
        api.get("/teacher/students", {
          params: { page: 1, limit: 100 },
        }),
      ]);

      if (results[0].status === "rejected") {
        throw results[0].reason;
      }

      setAssignments(
        getArray(results[0].value.data, "assignments")
      );

      setSubmissions(
        results[1].status === "fulfilled"
          ? getArray(results[1].value.data, "submissions")
          : []
      );

      setStudents(
        results[2].status === "fulfilled"
          ? getArray(results[2].value.data, "students")
          : []
      );

      if (results[1].status === "rejected") {
        setError("Assignments loaded, but submissions could not be loaded.");
      }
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
    loadData();
  }, []);

  const subjects = useMemo(() => {
    return [...new Set(
      assignments
        .map((item) => item.subject)
        .filter(Boolean)
    )];
  }, [assignments]);

  const filteredAssignments = useMemo(() => {
    const query = search.trim().toLowerCase();

    return assignments.filter((item) => {
      const matchesSearch =
        !query ||
        `${item.title || ""} ${item.subject || ""} ${item.description || ""}`
          .toLowerCase()
          .includes(query);

      const matchesCourse =
        courseFilter === "all" ||
        item.subject === courseFilter;

      const matchesStatus =
        statusFilter === "all" ||
        getAssignmentStatus(item) === statusFilter;

      return matchesSearch && matchesCourse && matchesStatus;
    });
  }, [assignments, search, courseFilter, statusFilter]);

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
      setStudentSearch("");
      setShowCreate(false);

      await loadData();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Failed to create assignment. Check whether the backend route exists."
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
      label: "Active assignments",
      value: assignments.filter(
        (item) => getAssignmentStatus(item) === "active"
      ).length,
      icon: BookOpen,
    },
    {
      label: "Total submissions",
      value: submissions.length,
      icon: CheckCircle2,
    },
    {
      label: "Pending reviews",
      value: submissions.filter(
        (item) => item.status !== "reviewed"
      ).length,
      icon: Clock,
    },
  ];

  const statusStyle = (status) => {
    if (status === "active") {
      return "bg-green-50 text-green-700";
    }

    if (status === "draft") {
      return "bg-amber-50 text-amber-700";
    }

    return "bg-slate-100 text-slate-600";
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-6">

        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-bold tracking-wide text-teal-700">
              TEACHER PANEL
            </p>

            <h1 className="mt-1 text-2xl font-bold text-slate-900">
              Assignments
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              Create, manage and track class assignments.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={loadData}
              disabled={loading}
              className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
            >
              <RefreshCw
                size={16}
                className={loading ? "animate-spin" : ""}
              />
              Refresh
            </button>

            <button
              onClick={() => {
                setError("");
                setSuccess("");
                setShowCreate(true);
              }}
              className="flex items-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-teal-800"
            >
              <Plus size={18} />
              Create Assignment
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

        {/* Filters */}
        <section className="space-y-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap gap-2">
              {["all", "active", "draft", "closed"].map((status) => (
                <button
                  key={status}
                  onClick={() => setStatusFilter(status)}
                  className={`rounded-xl px-4 py-2.5 text-sm font-semibold capitalize transition ${
                    statusFilter === status
                      ? "bg-teal-700 text-white shadow-sm"
                      : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  {status === "all" ? "All" : status === "draft" ? "Drafts" : status}
                </button>
              ))}
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              <div className="relative">
                <Filter
                  size={16}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <select
                  value={courseFilter}
                  onChange={(e) => setCourseFilter(e.target.value)}
                  className="w-full appearance-none rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-8 text-sm text-slate-700 outline-none focus:border-teal-600 sm:w-52"
                >
                  <option value="all">All Courses</option>

                  {subjects.map((subject) => (
                    <option key={subject} value={subject}>
                      {subject}
                    </option>
                  ))}
                </select>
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
                  className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm outline-none focus:border-teal-600 sm:w-64"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Assignment Grid */}
        {loading ? (
          <div className="flex justify-center rounded-2xl border border-slate-200 bg-white py-20">
            <LoaderCircle
              className="animate-spin text-teal-700"
              size={32}
            />
          </div>
        ) : filteredAssignments.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-16 text-center">
            <ClipboardList
              size={42}
              className="mx-auto text-slate-300"
            />

            <h3 className="mt-3 font-semibold text-slate-800">
              No assignments found
            </h3>

            <p className="mt-1 text-sm text-slate-500">
              Try changing your filters or create a new assignment.
            </p>

            <button
              onClick={() => {
                setSearch("");
                setCourseFilter("all");
                setStatusFilter("all");
              }}
              className="mt-4 text-sm font-semibold text-teal-700 hover:underline"
            >
              Clear filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
            {filteredAssignments.map((assignment) => {
              const count = submissions.filter((item) => {
                const id =
                  item.assignment?._id ||
                  item.assignment?.id ||
                  item.assignment;

                return String(id) === String(assignment._id);
              }).length;

              const status = getAssignmentStatus(assignment);

              return (
                <article
                  key={assignment._id}
                  className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-teal-200 hover:shadow-md"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-teal-700">
                      {assignment.subject || "General"}
                    </span>

                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${statusStyle(status)}`}
                    >
                      {status}
                    </span>
                  </div>

                  <div>
                    <h2 className="text-base font-bold text-slate-900">
                      {assignment.title}
                    </h2>

                    <p className="mt-2 line-clamp-2 text-sm leading-6 text-slate-500">
                      {assignment.description ||
                        "No description provided."}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                    <span className="flex items-center gap-1.5">
                      <CalendarDays size={14} />
                      Due: {formatDate(assignment.dueDate)}
                    </span>

                    <span
                      className={`rounded-full px-2.5 py-1 font-semibold ${
                        assignment.priority === "high"
                          ? "bg-red-50 text-red-700"
                          : assignment.priority === "low"
                          ? "bg-slate-100 text-slate-600"
                          : "bg-amber-50 text-amber-700"
                      }`}
                    >
                      {assignment.priority || "medium"}
                    </span>
                  </div>

                  <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-sm">
                    <span className="flex items-center gap-2 text-slate-500">
                      <Users size={16} />
                      Submissions
                    </span>

                    <span className="font-bold text-slate-800">
                      {count}
                    </span>
                  </div>

                  <div className="mt-auto border-t border-slate-100 pt-3">
                    <button
                      onClick={() => openSubmissions(assignment)}
                      className="flex w-full items-center justify-center gap-2 rounded-xl border border-teal-200 bg-teal-50 px-4 py-2.5 text-sm font-semibold text-teal-800 transition hover:bg-teal-100"
                    >
                      <Eye size={16} />
                      View Submissions
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Create Assignment Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4">
          <div className="my-auto w-full max-w-2xl rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 p-5">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Create New Assignment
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
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Assignment Title *
                </label>

                <input
                  required
                  value={form.title}
                  onChange={(e) => updateForm("title", e.target.value)}
                  placeholder="e.g. Mathematics Assignment"
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-teal-600"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                    Subject *
                  </label>

                  <input
                    required
                    value={form.subject}
                    onChange={(e) => updateForm("subject", e.target.value)}
                    placeholder="e.g. Mathematics"
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-teal-600"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                    Due Date *
                  </label>

                  <input
                    required
                    type="date"
                    min={new Date().toISOString().split("T")[0]}
                    value={form.dueDate}
                    onChange={(e) => updateForm("dueDate", e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-teal-600"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                    Priority
                  </label>

                  <select
                    value={form.priority}
                    onChange={(e) => updateForm("priority", e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-teal-600"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                    Assign To
                  </label>

                  <select
                    value={form.audience}
                    onChange={(e) => updateForm("audience", e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-teal-600"
                  >
                    <option value="all">All Students</option>
                    <option value="selected">Selected Students</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Instructions / Description
                </label>

                <textarea
                  rows={4}
                  value={form.description}
                  onChange={(e) => updateForm("description", e.target.value)}
                  placeholder="Write assignment instructions..."
                  className="w-full resize-none rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-teal-600"
                />
              </div>

              {form.audience === "selected" && (
                <div className="rounded-xl border border-slate-200 p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <p className="text-sm font-semibold text-slate-800">
                      Select Students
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
                            {student.name || "Student"}
                          </p>

                          <p className="text-xs text-slate-500">
                            {student.email || ""}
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
                  Create Assignment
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
                  Student Submissions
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
                          : "Pending Review"}
                      </span>
                    </div>

                    {submission.answer && (
                      <div className="mt-3 rounded-lg bg-slate-50 p-3">
                        <p className="mb-1 text-xs font-semibold uppercase text-slate-500">
                          Student Answer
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
                              onClick={() => downloadAttachment(submission, index)}
                              className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-teal-700 hover:bg-teal-50"
                            >
                              <FileText size={13} className="mr-1 inline" />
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
                          ? "Edit Review"
                          : "Review Submission"}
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
                    Send Result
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
