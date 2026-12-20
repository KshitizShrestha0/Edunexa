
import { useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  FileText,
  Users,
  Search,
  RefreshCw,
  CheckCircle2,
  Clock,
  Eye,
  X,
  Download,
  MessageSquare,
  GraduationCap,
  AlertCircle,
  Trophy,
} from "lucide-react";
import api from "../lib/api";

function formatDate(date) {
  if (!date) return "Not available";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "Not available";

  return parsedDate.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function getBubbleSize(count, maxCount) {
  if (!count || count <= 0) return 28;

  const ratio = Math.min(1, count / Math.max(maxCount, 1));

  return Math.round(30 + ratio * 24);
}

function TeacherDashboard() {
  const [dashboard, setDashboard] = useState({
    totalTasks: 0,
    totalExams: 0,
    totalAssignments: 0,
  });

  const [assignments, setAssignments] = useState([]);
  const [submissions, setSubmissions] = useState([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");

  const [selectedSubmission, setSelectedSubmission] = useState(null);
  const [feedback, setFeedback] = useState("");
  const [grade, setGrade] = useState("");
  const [reviewing, setReviewing] = useState(false);

  const [downloading, setDownloading] = useState("");

  const loadDashboard = async () => {
    try {
      setError("");

      const [
        dashboardResponse,
        assignmentResponse,
        submissionResponse,
      ] = await Promise.all([
        api.get("/teacher/dashboard"),
        api.get("/teacher/assignments"),
        api.get("/teacher/submissions"),
      ]);

      setDashboard(
        dashboardResponse.data.dashboard || {
          totalTasks: 0,
          totalExams: 0,
          totalAssignments: 0,
        }
      );

      setAssignments(assignmentResponse.data.assignments || []);
      setSubmissions(submissionResponse.data.submissions || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Could not load teacher dashboard."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const pendingSubmissions = useMemo(
    () => submissions.filter((item) => item.status !== "reviewed"),
    [submissions]
  );

  const reviewedSubmissions = useMemo(
    () => submissions.filter((item) => item.status === "reviewed"),
    [submissions]
  );

  const averageGrade = useMemo(() => {
    const graded = submissions.filter(
      (submission) =>
        submission.grade !== null &&
        submission.grade !== undefined &&
        submission.grade !== "" &&
        Number.isFinite(Number(submission.grade))
    );

    if (graded.length === 0) return 0;

    const sum = graded.reduce(
      (total, submission) => total + Number(submission.grade),
      0
    );

    return Math.round(sum / graded.length);
  }, [submissions]);

  const submissionRate = useMemo(() => {
    if (submissions.length === 0) return 0;

    return Math.round(
      (reviewedSubmissions.length / submissions.length) * 100
    );
  }, [submissions.length, reviewedSubmissions.length]);

  const filteredSubmissions = useMemo(() => {
    const query = search.toLowerCase().trim();

    return submissions.filter((submission) => {
      const studentName = submission.student?.name || "";
      const assignmentTitle = submission.assignment?.title || "";

      const matchesSearch =
        studentName.toLowerCase().includes(query) ||
        assignmentTitle.toLowerCase().includes(query);

      const matchesFilter =
        filter === "all" || submission.status === filter;

      return matchesSearch && matchesFilter;
    });
  }, [submissions, search, filter]);

  const studentRows = useMemo(() => {
    const map = new Map();

    filteredSubmissions.forEach((submission) => {
      const key =
        submission.student?._id ||
        submission.student?.email ||
        submission.student?.name ||
        submission._id;

      if (!map.has(key)) {
        map.set(key, {
          key,
          studentName: submission.student?.name || "Student",
          studentEmail: submission.student?.email || "",
          submissions: [],
          totalCount: 0,
          reviewedCount: 0,
          pendingCount: 0,
          grades: [],
        });
      }

      const entry = map.get(key);

      entry.submissions.push(submission);
      entry.totalCount += 1;

      if (submission.status === "reviewed") {
        entry.reviewedCount += 1;
      } else {
        entry.pendingCount += 1;
      }

      if (
        submission.grade !== null &&
        submission.grade !== undefined &&
        submission.grade !== "" &&
        Number.isFinite(Number(submission.grade))
      ) {
        entry.grades.push(Number(submission.grade));
      }
    });

    return Array.from(map.values()).map((row) => {
      const avg =
        row.grades.length > 0
          ? Math.round(
              row.grades.reduce((a, b) => a + b, 0) /
                row.grades.length
            )
          : null;

      const needsAttention = row.submissions.filter(
        (submission) =>
          submission.status !== "reviewed" ||
          (Number.isFinite(Number(submission.grade)) &&
            submission.grade !== null &&
            submission.grade !== undefined &&
            Number(submission.grade) < 50)
      ).length;

      const workingTowards = row.submissions.filter((submission) => {
        const score = Number(submission.grade);

        return (
          submission.grade !== null &&
          submission.grade !== undefined &&
          submission.grade !== "" &&
          Number.isFinite(score) &&
          score >= 50 &&
          score < 75
        );
      }).length;

      const mastered = row.submissions.filter((submission) => {
        const score = Number(submission.grade);

        return (
          submission.grade !== null &&
          submission.grade !== undefined &&
          submission.grade !== "" &&
          Number.isFinite(score) &&
          score >= 75
        );
      }).length;

      return {
        ...row,
        avg,
        needsAttention,
        workingTowards,
        mastered,
      };
    });
  }, [filteredSubmissions]);

  const maxBubbleMetric = useMemo(() => {
    let maxVal = 1;

    studentRows.forEach((row) => {
      maxVal = Math.max(
        maxVal,
        row.needsAttention,
        row.workingTowards,
        row.mastered
      );
    });

    return maxVal;
  }, [studentRows]);

  const openReview = (submission) => {
    if (!submission) return;

    setSelectedSubmission(submission);
    setFeedback(submission.feedback || "");

    setGrade(
      submission.grade !== null && submission.grade !== undefined
        ? String(submission.grade)
        : ""
    );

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
          feedback: feedback.trim(),
          grade: numericGrade,
        }
      );

      setSelectedSubmission(null);
      setSuccess("Submission reviewed successfully!");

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

      if (response.data.url) {
        window.open(
          response.data.url,
          "_blank",
          "noopener,noreferrer"
        );
      } else {
        setError("Download URL was not returned.");
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Could not download attachment."
      );
    } finally {
      setDownloading("");
    }
  };

  const handleRefresh = () => {
    setRefreshing(true);
    loadDashboard();
  };

  const totalSubmissions = submissions.length || 1;

  const pendingPct = Math.round(
    (pendingSubmissions.length / totalSubmissions) * 100
  );

  const reviewedPct = Math.round(
    (reviewedSubmissions.length / totalSubmissions) * 100
  );

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-[#E6F4F2] border-t-[#087E78]" />
      </div>
    );
  }

  return (
    <div className="min-h-screen space-y-7 bg-[#F8FAFC] pb-10">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[#087E78]" />
            <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[#087E78]">
              Teacher workspace
            </span>
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Dashboard
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Manage assignments and monitor student progress.
          </p>
        </div>

        <button
          onClick={handleRefresh}
          disabled={refreshing}
          className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-[#087E78]/30 hover:bg-[#E6F4F2] disabled:cursor-not-allowed disabled:opacity-60"
        >
          <RefreshCw
            size={16}
            className={refreshing ? "animate-spin" : ""}
          />
          {refreshing ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {/* Error */}
      {error && (
        <div className="flex items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <span className="flex items-center gap-2">
            <AlertCircle size={17} className="shrink-0" />
            {error}
          </span>

          <button
            type="button"
            onClick={() => setError("")}
            className="shrink-0 rounded-lg p-1 hover:bg-red-100"
          >
            <X size={17} />
          </button>
        </div>
      )}

      {/* Summary and Statistics */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Summary Card */}
        <div className="grid grid-cols-1 gap-6 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm sm:grid-cols-2 xl:col-span-6">
          <div className="flex flex-col justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">
                Overall Class Score
              </p>

              <p className="mt-2 text-4xl font-bold tracking-tight text-slate-900">
                {averageGrade}%
              </p>

              <p className="mt-1 text-xs text-slate-400">
                Average of graded submissions
              </p>
            </div>

            <div className="my-5 flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#E6F4F2] text-[#087E78]">
                <Trophy size={24} />
              </div>

              <div className="text-xs text-slate-500">
                <p className="font-semibold text-slate-800">
                  {dashboard.totalExams} Exams
                </p>
                <p className="mt-1">
                  {dashboard.totalTasks} Tasks tracked
                </p>
              </div>
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between text-xs">
                <span className="text-slate-500">
                  Review completion
                </span>
                <span className="font-semibold text-[#087E78]">
                  {submissionRate}%
                </span>
              </div>

              <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-[#087E78] transition-all"
                  style={{ width: `${submissionRate}%` }}
                />
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-between border-t border-slate-100 pt-5 sm:border-l sm:border-t-0 sm:pl-6 sm:pt-0">
            <div>
              <p className="text-sm font-medium text-slate-500">
                Work Assigned
              </p>

              <p className="mt-2 text-4xl font-bold tracking-tight text-slate-900">
                {dashboard.totalAssignments}
              </p>
            </div>

            <div className="my-5 rounded-xl bg-[#E6F4F2] p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-slate-500">
                    Total submissions
                  </p>
                  <p className="mt-1 text-2xl font-bold text-[#075E59]">
                    {submissions.length}
                  </p>
                </div>

                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-[#087E78]">
                  <FileText size={22} />
                </div>
              </div>
            </div>

            <p className="text-xs text-slate-400">
              Assignments managed by your account
            </p>
          </div>
        </div>

        {/* Statistic Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 xl:col-span-6">
          {/* Reviewed */}
          <div className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition hover:border-[#087E78]/30">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Reviewed
              </span>

              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E6F4F2] text-[#087E78]">
                <CheckCircle2 size={19} />
              </span>
            </div>

            <div className="my-5">
              <p className="text-4xl font-bold text-slate-900">
                {reviewedSubmissions.length}
              </p>

              <p className="mt-1 text-xs font-medium text-[#087E78]">
                {reviewedPct}% of submissions
              </p>
            </div>

            <p className="text-xs text-slate-500">
              Graded and feedback sent
            </p>
          </div>

          {/* Awaiting */}
          <div className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition hover:border-[#087E78]/30">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Awaiting
              </span>

              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                <Clock size={19} />
              </span>
            </div>

            <div className="my-5">
              <p className="text-4xl font-bold text-slate-900">
                {pendingSubmissions.length}
              </p>

              <p className="mt-1 text-xs font-medium text-amber-600">
                {pendingPct}% of submissions
              </p>
            </div>

            <p className="text-xs text-slate-500">
              Needs teacher review
            </p>
          </div>

          {/* Exams */}
          <div className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition hover:border-[#087E78]/30">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Exams
              </span>

              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E6F4F2] text-[#087E78]">
                <BookOpen size={19} />
              </span>
            </div>

            <div className="my-5">
              <p className="text-4xl font-bold text-slate-900">
                {dashboard.totalExams}
              </p>

              <p className="mt-1 text-xs font-medium text-[#087E78]">
                {dashboard.totalTasks} tasks active
              </p>
            </div>

            <p className="text-xs text-slate-500">
              Coursework overview
            </p>
          </div>
        </div>
      </div>

      {/* Assigned Assignments */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Assigned Assignments
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Assignments assigned to your teacher account.
            </p>
          </div>

          <span className="rounded-lg bg-[#E6F4F2] px-3 py-1.5 text-xs font-semibold text-[#075E59]">
            {assignments.length} total
          </span>
        </div>

        {assignments.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#E6F4F2] text-[#087E78]">
              <FileText size={24} />
            </div>

            <p className="mt-3 font-semibold text-slate-800">
              No assignments assigned yet
            </p>

            <p className="mt-1 text-sm text-slate-500">
              New assignments will appear here.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {assignments.map((assignment) => (
              <div
                key={assignment._id}
                className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition hover:border-[#087E78]/30 hover:shadow-md"
              >
                <div className="flex items-start gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#E6F4F2] text-[#087E78]">
                    <FileText size={21} />
                  </div>

                  <div className="min-w-0">
                    <h3 className="font-semibold text-slate-900">
                      {assignment.title}
                    </h3>

                    <p className="mt-1 text-sm text-slate-500">
                      {assignment.subject}
                    </p>
                  </div>
                </div>

                {assignment.description && (
                  <p className="mt-3 line-clamp-2 text-sm leading-6 text-slate-600">
                    {assignment.description}
                  </p>
                )}

                <div className="mt-4 flex flex-wrap gap-2">
                  <span className="flex items-center gap-1.5 rounded-lg bg-slate-50 px-3 py-2 text-xs font-medium text-slate-600">
                    <GraduationCap size={14} className="text-[#087E78]" />
                    {assignment.user?.name || "Student"}
                  </span>

                  <span className="flex items-center gap-1.5 rounded-lg bg-[#E6F4F2] px-3 py-2 text-xs font-medium text-[#075E59]">
                    <Clock size={14} />
                    Due: {formatDate(assignment.dueDate)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Student Proficiency and Submissions */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Students Proficiency &amp; Submissions
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Monitor progress, review answers and provide grades.
            </p>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row">
            <div className="relative flex-1">
              <Search
                size={17}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search student or assignment..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-[#087E78] focus:bg-white focus:ring-2 focus:ring-[#087E78]/10 sm:w-64"
              />
            </div>

            <select
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-700 outline-none transition focus:border-[#087E78] focus:ring-2 focus:ring-[#087E78]/10"
            >
              <option value="all">All submissions</option>
              <option value="submitted">Pending review</option>
              <option value="reviewed">Reviewed</option>
            </select>
          </div>
        </div>

        {studentRows.length === 0 ? (
          <div className="mt-6 rounded-xl border border-dashed border-slate-200 bg-slate-50 p-10 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#E6F4F2] text-[#087E78]">
              <Users size={24} />
            </div>

            <p className="mt-3 font-semibold text-slate-800">
              No submissions found
            </p>

            <p className="mt-1 text-sm text-slate-500">
              Student submissions will appear here.
            </p>
          </div>
        ) : (
          <div className="mt-6 overflow-x-auto">
            <div className="min-w-[760px] space-y-3">
              {/* Table Headers */}
              <div className="grid grid-cols-12 items-center px-4 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                <div className="col-span-3">Full Name</div>
                <div className="col-span-2 text-center">Work Reviewed</div>
                <div className="col-span-2 text-center">Average Score</div>
                <div className="col-span-1 text-center">Pending</div>
                <div className="col-span-2 text-center">Working</div>
                <div className="col-span-2 text-center">Mastered</div>
              </div>

              {studentRows.map((row) => {
                const score = row.avg ?? 0;

                const rowBg =
                  score >= 75
                    ? "bg-[#E6F4F2]"
                    : score >= 50
                      ? "bg-slate-50"
                      : "bg-[#F8FAFC]";

                const barColor =
                  score >= 75
                    ? "bg-[#087E78]"
                    : score >= 50
                      ? "bg-teal-500"
                      : "bg-slate-400";

                const pendingSize = getBubbleSize(
                  row.needsAttention,
                  maxBubbleMetric
                );

                const workingSize = getBubbleSize(
                  row.workingTowards,
                  maxBubbleMetric
                );

                const masteredSize = getBubbleSize(
                  row.mastered,
                  maxBubbleMetric
                );

                const primarySubmission = row.submissions[0];

                return (
                  <div
                    key={row.key}
                    className={`grid grid-cols-12 items-center gap-3 rounded-xl border border-slate-200/70 px-4 py-3.5 ${rowBg}`}
                  >
                    {/* Student */}
                    <div className="col-span-3 flex min-w-0 items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-sm font-bold text-[#087E78] shadow-sm">
                        {row.studentName.charAt(0).toUpperCase()}
                      </div>

                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900">
                          {row.studentName}
                        </p>

                        <p className="truncate text-[11px] text-slate-500">
                          {primarySubmission?.assignment?.title || "Submission"}
                        </p>
                      </div>
                    </div>

                    {/* Reviewed */}
                    <div className="col-span-2 text-center text-sm font-semibold text-slate-700">
                      {row.reviewedCount} / {row.totalCount}
                    </div>

                    {/* Average Score */}
                    <div className="col-span-2">
                      <div className="relative h-9 w-full overflow-hidden rounded-lg bg-white shadow-inner">
                        {row.avg !== null && (
                          <div
                            className={`h-full rounded-lg ${barColor} transition-all duration-500`}
                            style={{
                              width: `${Math.min(100, Math.max(0, score))}%`,
                            }}
                          />
                        )}

                        <span className="absolute inset-0 flex items-center justify-center text-sm font-bold text-slate-800">
                          {row.avg !== null ? `${row.avg}%` : "—"}
                        </span>
                      </div>
                    </div>

                    {/* Pending */}
                    <div className="col-span-1 flex justify-center">
                      <div
                        style={{
                          width: pendingSize,
                          height: pendingSize,
                        }}
                        className="flex items-center justify-center rounded-full bg-slate-200 text-xs font-bold text-slate-700"
                        title="Pending or needs attention"
                      >
                        {row.needsAttention}
                      </div>
                    </div>

                    {/* Working */}
                    <div className="col-span-2 flex justify-center">
                      <div
                        style={{
                          width: workingSize,
                          height: workingSize,
                        }}
                        className="flex items-center justify-center rounded-full bg-teal-100 text-xs font-bold text-[#075E59]"
                        title="Working towards mastery"
                      >
                        {row.workingTowards}
                      </div>
                    </div>

                    {/* Mastered and Review */}
                    <div className="col-span-2 flex items-center justify-center gap-2">
                      <div
                        style={{
                          width: masteredSize,
                          height: masteredSize,
                        }}
                        className="flex shrink-0 items-center justify-center rounded-full bg-[#087E78] text-xs font-bold text-white"
                        title="Mastered"
                      >
                        {row.mastered}
                      </div>

                      <button
                        onClick={() => openReview(primarySubmission)}
                        className="flex items-center gap-1.5 rounded-lg bg-[#087E78] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#075E59]"
                        title="Review submission"
                      >
                        <Eye size={14} />
                        Review
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 border-t border-slate-100 pt-4">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
            Needs attention
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span className="h-2.5 w-2.5 rounded-full bg-teal-200" />
            Working towards
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span className="h-2.5 w-2.5 rounded-full bg-[#087E78]" />
            Mastered
          </div>
        </div>
      </section>

      {/* Review Modal */}
      {selectedSubmission && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleReview}
            className="my-8 max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-100 bg-white p-5 shadow-2xl sm:p-6"
          >
            <div className="mb-6 flex items-start justify-between gap-3">
              <div>
                <div className="mb-2 inline-flex items-center gap-2 rounded-lg bg-[#E6F4F2] px-2.5 py-1 text-xs font-semibold text-[#075E59]">
                  <FileText size={14} />
                  Submission review
                </div>

                <h2 className="text-xl font-bold text-slate-900">
                  Review Submission
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  {selectedSubmission.assignment?.title || "Assignment"}
                </p>

                <p className="mt-1 text-xs text-slate-400">
                  Student: {selectedSubmission.student?.name || "Student"} ·
                  Submitted: {formatDate(selectedSubmission.submittedAt)}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedSubmission(null)}
                className="rounded-xl p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={20} />
              </button>
            </div>

            {selectedSubmission.answer && (
              <div className="mb-5">
                <h3 className="mb-2 text-sm font-semibold text-slate-700">
                  Student Answer
                </h3>

                <div className="max-h-48 overflow-y-auto whitespace-pre-wrap rounded-xl border border-slate-100 bg-slate-50 p-4 text-sm leading-6 text-slate-700">
                  {selectedSubmission.answer}
                </div>
              </div>
            )}

            {selectedSubmission.attachments?.length > 0 && (
              <div className="mb-5">
                <h3 className="mb-2 text-sm font-semibold text-slate-700">
                  Attached Files
                </h3>

                <div className="space-y-2">
                  {selectedSubmission.attachments.map((file, index) => {
                    const key = `${selectedSubmission._id}-${index}`;

                    return (
                      <button
                        key={`${file.publicId || file.name}-${index}`}
                        type="button"
                        disabled={downloading === key}
                        onClick={() =>
                          downloadAttachment(selectedSubmission, index)
                        }
                        className="flex w-full items-center justify-between gap-3 rounded-xl border border-slate-200 p-3 text-left text-sm transition hover:border-[#087E78]/30 hover:bg-[#E6F4F2]/50 disabled:opacity-50"
                      >
                        <span className="flex min-w-0 items-center gap-2">
                          <FileText
                            size={17}
                            className="shrink-0 text-[#087E78]"
                          />

                          <span className="truncate font-medium text-slate-700">
                            {file.name || `Attachment ${index + 1}`}
                          </span>
                        </span>

                        {downloading === key ? (
                          <span className="shrink-0 text-xs text-slate-400">
                            Loading...
                          </span>
                        ) : (
                          <Download
                            size={17}
                            className="shrink-0 text-[#087E78]"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Grade (0–100) *
                </label>

                <input
                  required
                  type="number"
                  min="0"
                  max="100"
                  step="0.01"
                  value={grade}
                  onChange={(event) => setGrade(event.target.value)}
                  placeholder="Enter grade"
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-[#087E78] focus:ring-2 focus:ring-[#087E78]/10"
                />
              </div>

              <div>
                <label className="mb-1.5 flex items-center gap-2 text-sm font-semibold text-slate-700">
                  <MessageSquare size={16} className="text-[#087E78]" />
                  Feedback
                </label>

                <textarea
                  rows={4}
                  maxLength={2000}
                  value={feedback}
                  onChange={(event) => setFeedback(event.target.value)}
                  placeholder="Write feedback for the student..."
                  className="w-full resize-none rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-[#087E78] focus:ring-2 focus:ring-[#087E78]/10"
                />

                <p className="mt-1 text-right text-xs text-slate-400">
                  {feedback.length}/2000
                </p>
              </div>
            </div>

            <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setSelectedSubmission(null)}
                className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
              >
                Cancel
              </button>

              <button
                disabled={reviewing}
                type="submit"
                className="flex items-center justify-center gap-2 rounded-xl bg-[#087E78] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#075E59] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {reviewing && (
                  <RefreshCw size={15} className="animate-spin" />
                )}
                {reviewing ? "Saving..." : "Save Review"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Success Modal */}
      {success && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl border border-slate-100 bg-white p-7 text-center shadow-2xl">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#E6F4F2]">
              <CheckCircle2 size={34} className="text-[#087E78]" />
            </div>

            <h2 className="mt-5 text-xl font-bold text-slate-900">
              Successfully Saved
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              {success}
            </p>

            <button
              onClick={() => setSuccess("")}
              className="mt-6 w-full rounded-xl bg-[#087E78] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#075E59]"
            >
              Okay
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default TeacherDashboard;
