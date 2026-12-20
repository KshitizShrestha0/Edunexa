
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock3,
  Download,
  FileText,
  Filter,
  GraduationCap,
  MessageSquare,
  RefreshCw,
  Search,
  Send,
  Sparkles,
  Trophy,
  Users,
  X,
  Eye,
  AlertCircle,
  ClipboardCheck,
  Plus,
  CalendarDays,
  UserCheck,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import api from "../lib/api";

const initialDashboard = {
  totalTasks: 0,
  totalExams: 0,
  totalAssignments: 0,
  totalStudents: 0,
  totalSubmissions: 0,
  pendingReviews: 0,
};

function formatDate(date) {
  if (!date) return "Not available";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "Not available";

  return parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function StatCard({ title, value, subtitle, icon: Icon, color }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <p className="mt-3 text-3xl font-bold tracking-tight text-slate-900">
            {value}
          </p>
          <p className="mt-1 text-xs text-slate-400">{subtitle}</p>
        </div>
        <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${color}`}>
          <Icon size={23} />
        </div>
      </div>
    </div>
  );
}

function TeacherDashboard() {
  const [dashboard, setDashboard] = useState(initialDashboard);
  const [assignments, setAssignments] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [students, setStudents] = useState([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [studentsLoading, setStudentsLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [activeTab, setActiveTab] = useState("overview");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [selectedAssignment, setSelectedAssignment] = useState(null);

  // Student list
  const [studentSearch, setStudentSearch] = useState("");
  const [studentPage, setStudentPage] = useState(1);
  const [studentTotal, setStudentTotal] = useState(0);
  const [studentTotalPages, setStudentTotalPages] = useState(1);

  // Create assignment
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const [assignmentForm, setAssignmentForm] = useState({
    title: "",
    subject: "",
    description: "",
    dueDate: "",
    priority: "medium",
  });
  const [assignmentAudience, setAssignmentAudience] = useState("all");
  const [selectedStudentIds, setSelectedStudentIds] = useState([]);

  // Review
  const [selectedSubmission, setSelectedSubmission] = useState(null);
  const [grade, setGrade] = useState("");
  const [feedback, setFeedback] = useState("");
  const [reviewing, setReviewing] = useState(false);
  const [downloading, setDownloading] = useState("");

  const loadDashboard = useCallback(async (showLoader = false) => {
    try {
      setError("");
      if (showLoader) setRefreshing(true);

      const [dashboardRes, assignmentRes, submissionRes] =
        await Promise.all([
          api.get("/teacher/dashboard"),
          api.get("/teacher/assignments"),
          api.get("/teacher/submissions"),
        ]);

      setDashboard({
        ...initialDashboard,
        ...(dashboardRes.data.dashboard || {}),
      });

      setAssignments(assignmentRes.data.assignments || []);
      setSubmissions(submissionRes.data.submissions || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Could not load teacher dashboard."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  const loadStudents = useCallback(async (page = 1, query = "") => {
    try {
      setStudentsLoading(true);

      const response = await api.get("/teacher/students", {
        params: {
          page,
          limit: 20,
          search: query.trim(),
        },
      });

      setStudents(response.data.students || []);
      setStudentTotal(response.data.total || 0);
      setStudentTotalPages(response.data.totalPages || 1);
      setStudentPage(response.data.page || page);
    } catch (err) {
      setError(
        err.response?.data?.message || "Could not load students."
      );
    } finally {
      setStudentsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    if (activeTab === "students" || showCreateModal) {
      loadStudents(studentPage, studentSearch);
    }
  }, [
    activeTab,
    showCreateModal,
    studentPage,
    studentSearch,
    loadStudents,
  ]);

  const pending = useMemo(
    () => submissions.filter((item) => item.status !== "reviewed"),
    [submissions]
  );

  const reviewed = useMemo(
    () => submissions.filter((item) => item.status === "reviewed"),
    [submissions]
  );

  const averageGrade = useMemo(() => {
    const graded = submissions.filter(
      (item) =>
        item.grade !== null &&
        item.grade !== undefined &&
        item.grade !== "" &&
        Number.isFinite(Number(item.grade))
    );

    if (!graded.length) return 0;

    return Math.round(
      graded.reduce((sum, item) => sum + Number(item.grade), 0) /
        graded.length
    );
  }, [submissions]);

  const completion = submissions.length
    ? Math.round((reviewed.length / submissions.length) * 100)
    : 0;

  const visibleSubmissions = useMemo(() => {
    const query = search.trim().toLowerCase();

    return submissions.filter((item) => {
      const student = item.student?.name || "";
      const assignment = item.assignment?.title || "";

      const matchesSearch =
        student.toLowerCase().includes(query) ||
        assignment.toLowerCase().includes(query);

      const assignmentId =
        item.assignment?._id || item.assignment;

      const matchesAssignment =
        !selectedAssignment ||
        String(assignmentId) === String(selectedAssignment._id);

      const matchesFilter =
        filter === "all" || item.status === filter;

      return matchesSearch && matchesAssignment && matchesFilter;
    });
  }, [submissions, search, filter, selectedAssignment]);

  const selectAssignment = (assignment) => {
    setSelectedAssignment(assignment);
    setActiveTab("submissions");
    setSearch("");
    setFilter("all");
  };

  const openReview = (submission) => {
    setSelectedSubmission(submission);
    setGrade(
      submission.grade !== null && submission.grade !== undefined
        ? String(submission.grade)
        : ""
    );
    setFeedback(submission.feedback || "");
    setError("");
  };

  const handleReview = async (event) => {
    event.preventDefault();

    const numericGrade = Number(grade);

    if (
      grade.trim() === "" ||
      !Number.isFinite(numericGrade) ||
      numericGrade < 0 ||
      numericGrade > 100
    ) {
      setError("Grade must be between 0 and 100.");
      return;
    }

    try {
      setReviewing(true);
      setError("");

      await api.patch(
        `/teacher/submissions/${selectedSubmission._id}/review`,
        {
          grade: numericGrade,
          feedback: feedback.trim(),
        }
      );

      setSelectedSubmission(null);
      setSuccess("Result saved and student notified successfully.");
      await loadDashboard();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Could not review this submission."
      );
    } finally {
      setReviewing(false);
    }
  };

  const downloadAttachment = async (submission, index) => {
    const key = `${submission._id}-${index}`;

    try {
      setDownloading(key);
      setError("");

      const response = await api.get(
        `/teacher/submissions/${submission._id}/attachments/${index}/download`
      );

      if (!response.data.url) {
        throw new Error("Download URL was not returned.");
      }

      window.open(
        response.data.url,
        "_blank",
        "noopener,noreferrer"
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Could not download attachment."
      );
    } finally {
      setDownloading("");
    }
  };

  const getAssignmentSubmissionCount = (assignmentId) =>
    submissions.filter((item) => {
      const id = item.assignment?._id || item.assignment;
      return String(id) === String(assignmentId);
    }).length;

  const toggleStudent = (studentId) => {
    setSelectedStudentIds((previous) =>
      previous.includes(studentId)
        ? previous.filter((id) => id !== studentId)
        : [...previous, studentId]
    );
  };

  const handleCreateAssignment = async (event) => {
    event.preventDefault();

    if (
      assignmentAudience === "selected" &&
      selectedStudentIds.length === 0
    ) {
      setError("Please select at least one student.");
      return;
    }

    const dueDate = new Date(assignmentForm.dueDate);

    if (
      !assignmentForm.dueDate ||
      Number.isNaN(dueDate.getTime()) ||
      dueDate <= new Date()
    ) {
      setError("Please choose a future due date.");
      return;
    }

    try {
      setCreating(true);
      setError("");

      const payload = {
        ...assignmentForm,
        dueDate: dueDate.toISOString(),
      };

      if (assignmentAudience === "selected") {
        payload.studentIds = selectedStudentIds;
      }

      const response = await api.post(
        "/teacher/assignments",
        payload
      );

      setShowCreateModal(false);
      setAssignmentForm({
        title: "",
        subject: "",
        description: "",
        dueDate: "",
        priority: "medium",
      });
      setAssignmentAudience("all");
      setSelectedStudentIds([]);

      setSuccess(
        `Assignment created for ${response.data.totalAssigned} student(s).`
      );

      await loadDashboard();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Could not create assignment."
      );
    } finally {
      setCreating(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[65vh] items-center justify-center">
        <div className="h-11 w-11 animate-spin rounded-full border-4 border-teal-100 border-t-[#087E78]" />
      </div>
    );
  }

  return (
    <div className="min-h-screen space-y-7 bg-[#F8FAFC] pb-10">

      {/* Header */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#075E59] via-[#087E78] to-[#0D9488] p-6 text-white shadow-lg sm:p-8">
        <div className="relative z-10 flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1.5 text-xs font-semibold text-teal-50">
              <Sparkles size={14} />
              Teacher Workspace
            </div>

            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Manage your classroom.
            </h1>

            <p className="mt-2 max-w-lg text-sm leading-6 text-teal-50/85">
              Give assignments, manage students, review submissions
              and publish results from one place.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setError("");
                setShowCreateModal(true);
              }}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-[#087E78] transition hover:bg-teal-50"
            >
              <Plus size={18} />
              Create assignment
            </button>

            <button
              type="button"
              onClick={() => loadDashboard(true)}
              disabled={refreshing}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/15 px-4 py-3 text-sm font-semibold text-white transition hover:bg-white/25 disabled:opacity-60"
            >
              <RefreshCw
                size={17}
                className={refreshing ? "animate-spin" : ""}
              />
              Refresh
            </button>
          </div>
        </div>

        <div className="pointer-events-none absolute -right-10 -top-20 h-64 w-64 rounded-full border-[35px] border-white/5" />
        <div className="pointer-events-none absolute -bottom-28 right-40 h-64 w-64 rounded-full bg-white/5" />
      </section>

      {/* Error */}
      {error && (
        <div className="flex items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <div className="flex items-center gap-2">
            <AlertCircle size={18} className="shrink-0" />
            {error}
          </div>
          <button
            type="button"
            onClick={() => setError("")}
            className="rounded-lg p-1 hover:bg-red-100"
          >
            <X size={17} />
          </button>
        </div>
      )}

      {/* Statistics */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Assignments"
          value={dashboard.totalAssignments}
          subtitle="Assigned to students"
          icon={BookOpen}
          color="bg-teal-50 text-[#087E78]"
        />
        <StatCard
          title="Total submissions"
          value={submissions.length}
          subtitle="Received from students"
          icon={FileText}
          color="bg-blue-50 text-blue-600"
        />
        <StatCard
          title="Awaiting review"
          value={pending.length}
          subtitle="Need your attention"
          icon={Clock3}
          color="bg-amber-50 text-amber-600"
        />
        <StatCard
          title="Average grade"
          value={`${averageGrade}%`}
          subtitle="Average of graded work"
          icon={Trophy}
          color="bg-purple-50 text-purple-600"
        />
      </section>

      {/* Performance */}
      <section className="grid gap-5 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-bold text-slate-900">
                Submission performance
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Overview of your students' submitted work.
              </p>
            </div>
            <span className="rounded-full bg-teal-50 px-3 py-1.5 text-xs font-bold text-[#087E78]">
              {completion}% reviewed
            </span>
          </div>

          <div className="mt-7">
            <div className="mb-2 flex justify-between text-sm">
              <span className="font-medium text-slate-600">
                Review completion
              </span>
              <span className="font-bold text-[#087E78]">
                {reviewed.length}/{submissions.length}
              </span>
            </div>

            <div className="h-3 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#087E78] to-teal-400 transition-all duration-700"
                style={{ width: `${completion}%` }}
              />
            </div>
          </div>

          <div className="mt-7 grid grid-cols-2 gap-4">
            <div className="rounded-xl bg-teal-50 p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#087E78]">
                <CheckCircle2 size={17} />
                Reviewed
              </div>
              <p className="mt-2 text-2xl font-bold text-slate-900">
                {reviewed.length}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Graded submissions
              </p>
            </div>

            <div className="rounded-xl bg-amber-50 p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-amber-700">
                <Clock3 size={17} />
                Pending
              </div>
              <p className="mt-2 text-2xl font-bold text-slate-900">
                {pending.length}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Waiting for review
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-[#087E78]">
              <Activity size={21} />
            </div>
            <div>
              <h2 className="font-bold text-slate-900">
                Academic overview
              </h2>
              <p className="text-xs text-slate-500">
                Your workspace activity
              </p>
            </div>
          </div>

          <div className="mt-6 space-y-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <BookOpen size={18} className="text-teal-600" />
                <span className="text-sm text-slate-600">Assignments</span>
              </div>
              <span className="font-bold text-slate-900">
                {dashboard.totalAssignments}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <ClipboardCheck size={18} className="text-blue-600" />
                <span className="text-sm text-slate-600">Exams</span>
              </div>
              <span className="font-bold text-slate-900">
                {dashboard.totalExams}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <CheckCircle2 size={18} className="text-purple-600" />
                <span className="text-sm text-slate-600">Tasks</span>
              </div>
              <span className="font-bold text-slate-900">
                {dashboard.totalTasks}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Users size={18} className="text-orange-500" />
                <span className="text-sm text-slate-600">Students</span>
              </div>
              <span className="font-bold text-slate-900">
                {dashboard.totalStudents}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Main management */}
      <section>
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              Classroom management
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Manage assignments, students and submitted work.
            </p>
          </div>

          <div className="flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
            {[
              { id: "overview", label: "Assignments", icon: BookOpen },
              { id: "students", label: "Students", icon: Users },
              { id: "submissions", label: "Submissions", icon: ClipboardCheck },
            ].map((tab) => {
              const Icon = tab.icon;

              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.id);
                    if (tab.id !== "submissions") {
                      setSelectedAssignment(null);
                    }
                  }}
                  className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition sm:px-4 ${
                    activeTab === tab.id
                      ? "bg-[#087E78] text-white shadow-sm"
                      : "text-slate-500 hover:bg-slate-50"
                  }`}
                >
                  <Icon size={15} />
                  {tab.label}
                  {tab.id === "submissions" && pending.length > 0 && (
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] text-amber-700">
                      {pending.length}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Assignments */}
        {activeTab === "overview" && (
          <div className="mt-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-slate-500">
                {assignments.length} assignment records
              </p>
              <button
                type="button"
                onClick={() => setShowCreateModal(true)}
                className="inline-flex items-center gap-2 rounded-xl bg-[#087E78] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#075E59]"
              >
                <Plus size={17} />
                New assignment
              </button>
            </div>

            {assignments.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-14 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50 text-[#087E78]">
                  <BookOpen size={27} />
                </div>
                <h3 className="mt-4 font-bold text-slate-900">
                  No assignments yet
                </h3>
                <p className="mt-2 text-sm text-slate-500">
                  Create your first assignment for your students.
                </p>
                <button
                  type="button"
                  onClick={() => setShowCreateModal(true)}
                  className="mt-5 rounded-xl bg-[#087E78] px-5 py-3 text-sm font-semibold text-white hover:bg-[#075E59]"
                >
                  Create assignment
                </button>
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {assignments.map((assignment) => {
                  const count = getAssignmentSubmissionCount(
                    assignment._id
                  );

                  const selected =
                    String(selectedAssignment?._id) ===
                    String(assignment._id);

                  return (
                    <div
                      key={assignment._id}
                      className={`rounded-2xl border bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md ${
                        selected
                          ? "border-[#087E78] ring-2 ring-teal-100"
                          : "border-slate-200"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-[#087E78]">
                          <FileText size={22} />
                        </div>
                        <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
                          {count} submissions
                        </span>
                      </div>

                      <h3 className="mt-4 line-clamp-1 font-bold text-slate-900">
                        {assignment.title || "Untitled assignment"}
                      </h3>

                      <p className="mt-1 text-sm text-slate-500">
                        {assignment.subject || "General subject"}
                      </p>

                      {assignment.description && (
                        <p className="mt-3 line-clamp-2 text-sm leading-6 text-slate-500">
                          {assignment.description}
                        </p>
                      )}

                      <div className="mt-5 space-y-2 border-t border-slate-100 pt-4">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-slate-400">Assigned to</span>
                          <span className="font-medium text-slate-700">
                            {assignment.user?.name || "Student"}
                          </span>
                        </div>

                        <div className="flex items-center justify-between text-xs">
                          <span className="text-slate-400">Due date</span>
                          <span className="font-medium text-slate-700">
                            {formatDate(assignment.dueDate)}
                          </span>
                        </div>

                        <div className="flex items-center justify-between text-xs">
                          <span className="text-slate-400">Priority</span>
                          <span className={`rounded-full px-2 py-1 font-semibold capitalize ${
                            assignment.priority === "high"
                              ? "bg-red-50 text-red-600"
                              : assignment.priority === "low"
                              ? "bg-slate-100 text-slate-600"
                              : "bg-amber-50 text-amber-700"
                          }`}>
                            {assignment.priority || "medium"}
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => selectAssignment(assignment)}
                        className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#087E78] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#075E59]"
                      >
                        View submissions
                        <ArrowRight size={16} />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Students */}
        {activeTab === "students" && (
          <div className="mt-5 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-col justify-between gap-4 border-b border-slate-100 p-5 sm:flex-row sm:items-center">
              <div>
                <h3 className="font-bold text-slate-900">
                  Student directory
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  {studentTotal} active and approved students
                </p>
              </div>

              <div className="relative">
                <Search
                  size={17}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  value={studentSearch}
                  onChange={(event) => {
                    setStudentSearch(event.target.value);
                    setStudentPage(1);
                  }}
                  placeholder="Search name or email..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-[#087E78] focus:bg-white sm:w-64"
                />
              </div>
            </div>

            {studentsLoading ? (
              <div className="flex justify-center py-14">
                <RefreshCw size={25} className="animate-spin text-[#087E78]" />
              </div>
            ) : students.length === 0 ? (
              <div className="px-5 py-14 text-center">
                <Users size={34} className="mx-auto text-slate-300" />
                <h3 className="mt-3 font-semibold text-slate-800">
                  No students found
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  Try another search.
                </p>
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[550px] text-left">
                    <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-400">
                      <tr>
                        <th className="px-5 py-4 font-semibold">Student</th>
                        <th className="px-5 py-4 font-semibold">Email</th>
                        <th className="px-5 py-4 font-semibold">Joined</th>
                        <th className="px-5 py-4 text-right font-semibold">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {students.map((student) => (
                        <tr key={student._id} className="hover:bg-slate-50">
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-3">
                              {student.avatar ? (
                                <img
                                  src={student.avatar}
                                  alt=""
                                  className="h-10 w-10 rounded-full object-cover"
                                />
                              ) : (
                                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-teal-50 font-bold text-[#087E78]">
                                  {(student.name || "S").charAt(0).toUpperCase()}
                                </div>
                              )}
                              <span className="text-sm font-semibold text-slate-800">
                                {student.name}
                              </span>
                            </div>
                          </td>
                          <td className="px-5 py-4 text-sm text-slate-500">
                            {student.email}
                          </td>
                          <td className="px-5 py-4 text-sm text-slate-500">
                            {formatDate(student.createdAt)}
                          </td>
                          <td className="px-5 py-4 text-right">
                            <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-700">
                              <CheckCircle2 size={13} />
                              Active
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-4">
                  <p className="text-xs text-slate-500">
                    Page {studentPage} of {studentTotalPages}
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={studentPage <= 1}
                      onClick={() => setStudentPage((page) => page - 1)}
                      className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                    >
                      <ChevronLeft size={17} />
                    </button>
                    <button
                      type="button"
                      disabled={studentPage >= studentTotalPages}
                      onClick={() => setStudentPage((page) => page + 1)}
                      className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                    >
                      <ChevronRight size={17} />
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* Submissions */}
        {activeTab === "submissions" && (
          <div className="mt-5 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 p-5">
              <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                <div>
                  <h3 className="font-bold text-slate-900">
                    Student submissions
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Search, filter and review student work.
                  </p>
                </div>

                <div className="flex flex-col gap-2 sm:flex-row">
                  {selectedAssignment && (
                    <button
                      type="button"
                      onClick={() => setSelectedAssignment(null)}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-50 px-3 py-2.5 text-xs font-semibold text-[#087E78] hover:bg-teal-100"
                    >
                      <Filter size={15} />
                      {selectedAssignment.title}
                      <X size={14} />
                    </button>
                  )}

                  <div className="relative">
                    <Search
                      size={17}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                      placeholder="Search students..."
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-sm outline-none transition focus:border-[#087E78] focus:bg-white sm:w-52"
                    />
                  </div>

                  <select
                    value={filter}
                    onChange={(event) => setFilter(event.target.value)}
                    className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-[#087E78]"
                  >
                    <option value="all">All submissions</option>
                    <option value="submitted">Pending review</option>
                    <option value="reviewed">Reviewed</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 px-5 py-4">
              <span className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600">
                {visibleSubmissions.length} results
              </span>
              <span className="rounded-lg bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-700">
                {visibleSubmissions.filter((item) => item.status !== "reviewed").length} pending
              </span>
              <span className="rounded-lg bg-teal-50 px-3 py-1.5 text-xs font-semibold text-[#087E78]">
                {visibleSubmissions.filter((item) => item.status === "reviewed").length} reviewed
              </span>
            </div>

            {visibleSubmissions.length === 0 ? (
              <div className="px-5 py-14 text-center">
                <Users size={32} className="mx-auto text-slate-300" />
                <h3 className="mt-3 font-semibold text-slate-800">
                  No submissions found
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  Try changing your search or filter.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[750px] text-left">
                  <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-400">
                    <tr>
                      <th className="px-5 py-4 font-semibold">Student</th>
                      <th className="px-5 py-4 font-semibold">Assignment</th>
                      <th className="px-5 py-4 font-semibold">Submitted</th>
                      <th className="px-5 py-4 font-semibold">Grade</th>
                      <th className="px-5 py-4 font-semibold">Status</th>
                      <th className="px-5 py-4 text-right font-semibold">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {visibleSubmissions.map((submission) => (
                      <tr
                        key={submission._id}
                        className="transition hover:bg-slate-50/80"
                      >
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-teal-50 text-sm font-bold text-[#087E78]">
                              {(submission.student?.name || "S")
                                .charAt(0)
                                .toUpperCase()}
                            </div>
                            <div>
                              <p className="text-sm font-semibold text-slate-800">
                                {submission.student?.name || "Student"}
                              </p>
                              <p className="text-xs text-slate-400">
                                {submission.student?.email || ""}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-5 py-4">
                          <p className="max-w-[180px] truncate text-sm font-medium text-slate-700">
                            {submission.assignment?.title || "Assignment"}
                          </p>
                        </td>

                        <td className="px-5 py-4 text-sm text-slate-500">
                          {formatDate(submission.submittedAt)}
                        </td>

                        <td className="px-5 py-4">
                          <span className="text-sm font-bold text-slate-800">
                            {submission.grade !== null &&
                            submission.grade !== undefined
                              ? `${submission.grade}%`
                              : "Not graded"}
                          </span>
                        </td>

                        <td className="px-5 py-4">
                          <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
                            submission.status === "reviewed"
                              ? "bg-teal-50 text-teal-700"
                              : "bg-amber-50 text-amber-700"
                          }`}>
                            {submission.status === "reviewed" ? (
                              <CheckCircle2 size={13} />
                            ) : (
                              <Clock3 size={13} />
                            )}
                            {submission.status === "reviewed"
                              ? "Reviewed"
                              : "Pending"}
                          </span>
                        </td>

                        <td className="px-5 py-4 text-right">
                          <button
                            type="button"
                            onClick={() => openReview(submission)}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-teal-50 px-3 py-2 text-xs font-semibold text-[#087E78] transition hover:bg-[#087E78] hover:text-white"
                          >
                            <Eye size={14} />
                            Review
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Create assignment modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-slate-950/60 p-3 backdrop-blur-sm sm:p-5">
          <form
            onSubmit={handleCreateAssignment}
            className="my-5 w-full max-w-2xl rounded-2xl bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 p-5 sm:p-6">
              <div>
                <span className="inline-flex items-center gap-2 rounded-lg bg-teal-50 px-3 py-1.5 text-xs font-semibold text-[#087E78]">
                  <Plus size={14} />
                  New assignment
                </span>
                <h2 className="mt-3 text-xl font-bold text-slate-900">
                  Create assignment
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Give a new task to your students.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="rounded-xl p-2 text-slate-400 hover:bg-slate-100"
              >
                <X size={20} />
              </button>
            </div>

            <div className="max-h-[65vh] space-y-5 overflow-y-auto p-5 sm:p-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Assignment title *
                  </label>
                  <input
                    required
                    maxLength={120}
                    value={assignmentForm.title}
                    onChange={(event) =>
                      setAssignmentForm({
                        ...assignmentForm,
                        title: event.target.value,
                      })
                    }
                    placeholder="e.g. Mathematics Assignment 1"
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-[#087E78] focus:ring-2 focus:ring-teal-100"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Subject *
                  </label>
                  <input
                    required
                    maxLength={100}
                    value={assignmentForm.subject}
                    onChange={(event) =>
                      setAssignmentForm({
                        ...assignmentForm,
                        subject: event.target.value,
                      })
                    }
                    placeholder="e.g. Mathematics"
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-[#087E78] focus:ring-2 focus:ring-teal-100"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Due date *
                  </label>
                  <input
                    required
                    type="datetime-local"
                    min={new Date(Date.now() + 60000).toISOString().slice(0, 16)}
                    value={assignmentForm.dueDate}
                    onChange={(event) =>
                      setAssignmentForm({
                        ...assignmentForm,
                        dueDate: event.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-[#087E78] focus:ring-2 focus:ring-teal-100"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Priority
                  </label>
                  <select
                    value={assignmentForm.priority}
                    onChange={(event) =>
                      setAssignmentForm({
                        ...assignmentForm,
                        priority: event.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-[#087E78]"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Description
                  </label>
                  <textarea
                    rows={3}
                    maxLength={2000}
                    value={assignmentForm.description}
                    onChange={(event) =>
                      setAssignmentForm({
                        ...assignmentForm,
                        description: event.target.value,
                      })
                    }
                    placeholder="Write assignment instructions..."
                    className="w-full resize-none rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-[#087E78] focus:ring-2 focus:ring-teal-100"
                  />
                </div>
              </div>

              <div className="border-t border-slate-100 pt-5">
                <h3 className="text-sm font-bold text-slate-800">
                  Assign to students
                </h3>

                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => {
                      setAssignmentAudience("all");
                      setSelectedStudentIds([]);
                    }}
                    className={`rounded-xl border p-4 text-left transition ${
                      assignmentAudience === "all"
                        ? "border-[#087E78] bg-teal-50 ring-1 ring-teal-100"
                        : "border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <Users size={19} className="text-[#087E78]" />
                      <span className="text-sm font-bold text-slate-800">
                        All students
                      </span>
                    </div>
                    <p className="mt-2 text-xs text-slate-500">
                      Assign to all active, approved students.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setAssignmentAudience("selected")}
                    className={`rounded-xl border p-4 text-left transition ${
                      assignmentAudience === "selected"
                        ? "border-[#087E78] bg-teal-50 ring-1 ring-teal-100"
                        : "border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <UserCheck size={19} className="text-[#087E78]" />
                      <span className="text-sm font-bold text-slate-800">
                        Selected students
                      </span>
                    </div>
                    <p className="mt-2 text-xs text-slate-500">
                      Choose specific students.
                    </p>
                  </button>
                </div>

                {assignmentAudience === "selected" && (
                  <div className="mt-4 overflow-hidden rounded-xl border border-slate-200">
                    <div className="flex flex-col justify-between gap-3 bg-slate-50 p-3 sm:flex-row sm:items-center">
                      <div>
                        <p className="text-sm font-bold text-slate-800">
                          Select students
                        </p>
                        <p className="text-xs text-slate-500">
                          {selectedStudentIds.length} selected
                        </p>
                      </div>
                      <div className="relative">
                        <Search
                          size={15}
                          className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                        />
                        <input
                          value={studentSearch}
                          onChange={(event) => {
                            setStudentSearch(event.target.value);
                            setStudentPage(1);
                          }}
                          placeholder="Search students..."
                          className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs outline-none focus:border-[#087E78] sm:w-52"
                        />
                      </div>
                    </div>

                    {studentsLoading ? (
                      <div className="flex justify-center py-8">
                        <RefreshCw
                          size={22}
                          className="animate-spin text-[#087E78]"
                        />
                      </div>
                    ) : students.length === 0 ? (
                      <p className="p-6 text-center text-sm text-slate-500">
                        No students found.
                      </p>
                    ) : (
                      <div className="max-h-52 divide-y divide-slate-100 overflow-y-auto">
                        {students.map((student) => (
                          <label
                            key={student._id}
                            className="flex cursor-pointer items-center gap-3 px-4 py-3 hover:bg-slate-50"
                          >
                            <input
                              type="checkbox"
                              checked={selectedStudentIds.includes(student._id)}
                              onChange={() => toggleStudent(student._id)}
                              className="h-4 w-4 accent-[#087E78]"
                            />
                            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-teal-50 text-sm font-bold text-[#087E78]">
                              {(student.name || "S").charAt(0).toUpperCase()}
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-semibold text-slate-800">
                                {student.name}
                              </p>
                              <p className="truncate text-xs text-slate-500">
                                {student.email}
                              </p>
                            </div>
                            {selectedStudentIds.includes(student._id) && (
                              <CheckCircle2 size={17} className="text-[#087E78]" />
                            )}
                          </label>
                        ))}
                      </div>
                    )}

                    <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50 px-4 py-3">
                      <p className="text-xs text-slate-500">
                        Page {studentPage} of {studentTotalPages}
                      </p>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          disabled={studentPage <= 1 || studentsLoading}
                          onClick={() => setStudentPage((page) => page - 1)}
                          className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 disabled:opacity-40"
                        >
                          <ChevronLeft size={16} />
                        </button>
                        <button
                          type="button"
                          disabled={studentPage >= studentTotalPages || studentsLoading}
                          onClick={() => setStudentPage((page) => page + 1)}
                          className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 disabled:opacity-40"
                        >
                          <ChevronRight size={16} />
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-col-reverse gap-3 border-t border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
              <p className="text-xs text-slate-400">
                {assignmentAudience === "all"
                  ? `${dashboard.totalStudents} active students will receive this assignment.`
                  : `${selectedStudentIds.length} students selected.`}
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={
                    creating ||
                    (assignmentAudience === "selected" &&
                      selectedStudentIds.length === 0)
                  }
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#087E78] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#075E59] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {creating ? (
                    <RefreshCw size={16} className="animate-spin" />
                  ) : (
                    <Send size={16} />
                  )}
                  {creating ? "Assigning..." : "Give assignment"}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Review modal */}
      {selectedSubmission && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleReview}
            className="my-6 w-full max-w-xl rounded-2xl bg-white p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-teal-50 px-2.5 py-1.5 text-xs font-semibold text-[#087E78]">
                  <ClipboardCheck size={14} />
                  Submission review
                </span>
                <h2 className="mt-3 text-xl font-bold text-slate-900">
                  Review student work
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  {selectedSubmission.assignment?.title || "Assignment"}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedSubmission(null)}
                className="rounded-xl p-2 text-slate-400 hover:bg-slate-100"
              >
                <X size={20} />
              </button>
            </div>

            <div className="mt-5 rounded-xl bg-slate-50 p-4">
              <p className="text-sm font-semibold text-slate-800">
                {selectedSubmission.student?.name || "Student"}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {selectedSubmission.student?.email || ""}
              </p>
              <p className="mt-2 text-xs text-slate-400">
                Submitted: {formatDate(selectedSubmission.submittedAt)}
              </p>
            </div>

            {selectedSubmission.answer && (
              <div className="mt-5">
                <h3 className="mb-2 text-sm font-semibold text-slate-700">
                  Student answer
                </h3>
                <div className="max-h-40 overflow-y-auto whitespace-pre-wrap rounded-xl border border-slate-200 bg-white p-4 text-sm leading-6 text-slate-600">
                  {selectedSubmission.answer}
                </div>
              </div>
            )}

            {selectedSubmission.attachments?.length > 0 && (
              <div className="mt-5">
                <h3 className="mb-2 text-sm font-semibold text-slate-700">
                  Attachments
                </h3>
                <div className="space-y-2">
                  {selectedSubmission.attachments.map((file, index) => {
                    const key = `${selectedSubmission._id}-${index}`;

                    return (
                      <button
                        key={key}
                        type="button"
                        disabled={downloading === key}
                        onClick={() =>
                          downloadAttachment(selectedSubmission, index)
                        }
                        className="flex w-full items-center justify-between rounded-xl border border-slate-200 p-3 text-sm transition hover:border-teal-300 hover:bg-teal-50 disabled:opacity-50"
                      >
                        <span className="flex min-w-0 items-center gap-2">
                          <FileText size={17} className="shrink-0 text-[#087E78]" />
                          <span className="truncate text-slate-700">
                            {file.name || `Attachment ${index + 1}`}
                          </span>
                        </span>
                        {downloading === key ? (
                          <RefreshCw size={16} className="animate-spin text-[#087E78]" />
                        ) : (
                          <Download size={17} className="text-[#087E78]" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="mt-5">
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Grade (0–100)
              </label>
              <input
                type="number"
                min="0"
                max="100"
                step="0.01"
                required
                value={grade}
                onChange={(event) => setGrade(event.target.value)}
                placeholder="Enter student grade"
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-[#087E78] focus:ring-2 focus:ring-teal-100"
              />
            </div>

            <div className="mt-4">
              <label className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-700">
                <MessageSquare size={16} className="text-[#087E78]" />
                Feedback
              </label>
              <textarea
                rows={4}
                maxLength={2000}
                value={feedback}
                onChange={(event) => setFeedback(event.target.value)}
                placeholder="Write feedback for the student..."
                className="w-full resize-none rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-[#087E78] focus:ring-2 focus:ring-teal-100"
              />
              <p className="mt-1 text-right text-xs text-slate-400">
                {feedback.length}/2000
              </p>
            </div>

            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setSelectedSubmission(null)}
                className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={reviewing}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#087E78] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#075E59] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {reviewing ? (
                  <RefreshCw size={16} className="animate-spin" />
                ) : (
                  <Send size={16} />
                )}
                {reviewing ? "Saving..." : "Save and send result"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Success modal */}
      {success && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl bg-white p-7 text-center shadow-2xl">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50 text-[#087E78]">
              <CheckCircle2 size={30} />
            </div>
            <h2 className="mt-4 text-lg font-bold text-slate-900">
              Successfully saved
            </h2>
            <p className="mt-2 text-sm text-slate-500">{success}</p>
            <button
              type="button"
              onClick={() => setSuccess("")}
              className="mt-5 w-full rounded-xl bg-[#087E78] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#075E59]"
            >
              Continue
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default TeacherDashboard;
